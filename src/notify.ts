// Rappels du Pokémon mystère, programmés sur le téléphone : aucun serveur, donc rien sur le site.
import { Capacitor } from '@capacitor/core'
import { LocalNotifications } from '@capacitor/local-notifications'
import { reminderTimes } from './mystery'

export const canNotify = Capacitor.isNativePlatform() && Capacitor.isPluginAvailable('LocalNotifications')
const KEY = 'pokesearch:notif', TAP = 'pokesearch:tap'
/** null : jamais demandé. */
export const notifyChoice = () => localStorage.getItem(KEY) as 'on' | 'off' | null
const TEXTS = ['Devine son nom, tes gains sont doublés !', 'Tu te souviens de celui-là ?', 'Un Pokémon t’attend. Tu connais son nom ?', 'Ta petite quête est prête, gains doublés !']

const BACK = ['Ça fait un moment ! Tu le reconnais encore ?', 'Tes Pokémon t’attendent. Tu connais celui-là ?', 'Reviens deviner son nom, gains doublés !']
const COUNT = 16

/** Refait à chaque ouverture et à chaque sortie de l'appli : les heures partent toujours de la dernière visite. */
export async function planNotifications(mystery: string) {
  if (!canNotify || notifyChoice() !== 'on') return
  const now = Date.now()
  await LocalNotifications.createChannel({ id: 'mystere', name: 'Pokémon mystère', importance: 3 })
  // Mêmes numéros à chaque fois : les nouveaux rappels remplacent les anciens, sans moment où il n'y en a plus.
  // Alarme non exacte : l'exacte ferait ouvrir les réglages d'Android à chaque lancement. Quelques minutes de décalage possibles.
  await LocalNotifications.schedule({
    notifications: reminderTimes(now, mystery, COUNT).map((at, i) => ({ id: i + 1, isExactNotification: false, channelId: 'mystere', title: 'Pokémon mystère', body: at - now > 48 * 3600_000 ? BACK[i % BACK.length] : TEXTS[i % TEXTS.length], schedule: { at: new Date(at), allowWhileIdle: true } })),
  })
  const old = (await LocalNotifications.getPending()).notifications.filter((x) => x.id > COUNT) // la version 1.4 en programmait 30
  if (old.length) await LocalNotifications.cancel({ notifications: old.map(({ id }) => ({ id })) })
}
export async function setNotify(on: boolean, mystery: string): Promise<boolean> {
  if (!on) {
    localStorage.setItem(KEY, 'off')
    const { notifications } = await LocalNotifications.getPending()
    if (notifications.length) await LocalNotifications.cancel({ notifications: notifications.map(({ id }) => ({ id })) })
    return false
  }
  const ok = (await LocalNotifications.requestPermissions()).display === 'granted'
  localStorage.setItem(KEY, ok ? 'on' : 'off')
  if (ok) await planNotifications(mystery)
  return ok
}
export const clearDelivered = () => { if (canNotify) void LocalNotifications.removeAllDeliveredNotifications().catch(() => {}) }

/** L'appui est noté : une mise à jour peut recharger l'appli juste après. */
export function onNotifyTap(cb: () => void) {
  if (Date.now() - Number(localStorage.getItem(TAP)) < 600_000) cb()
  if (!canNotify) return () => {}
  const h = LocalNotifications.addListener('localNotificationActionPerformed', () => { localStorage.setItem(TAP, String(Date.now())); cb() })
  return () => { void h.then((x) => x.remove()) }
}
export const tapDone = () => localStorage.removeItem(TAP)
