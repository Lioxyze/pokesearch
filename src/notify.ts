// Rappels du Pokémon mystère, programmés sur le téléphone : aucun serveur, donc rien sur le site.
import { Capacitor } from '@capacitor/core'
import { LocalNotifications } from '@capacitor/local-notifications'
import { upcomingSlots } from './mystery'

export const canNotify = Capacitor.isNativePlatform() && Capacitor.isPluginAvailable('LocalNotifications')
const KEY = 'pokesearch:notif', TAP = 'pokesearch:tap'
/** null : jamais demandé. */
export const notifyChoice = () => localStorage.getItem(KEY) as 'on' | 'off' | null
const TEXTS = ['Devine son nom, tes gains sont doublés !', 'Tu te souviens de celui-là ?', 'Un Pokémon t’attend. Tu connais son nom ?', 'Ta petite quête est prête, gains doublés !']

/** Programme dix jours d'avance, refaits à chaque ouverture : un joueur parti n'est plus dérangé ensuite. */
export async function planNotifications() {
  if (!canNotify || notifyChoice() !== 'on') return
  const { notifications: old } = await LocalNotifications.getPending()
  if (old.length) await LocalNotifications.cancel({ notifications: old.map(({ id }) => ({ id })) })
  await LocalNotifications.createChannel({ id: 'mystere', name: 'Pokémon mystère', importance: 3 })
  // Alarme non exacte : l'exacte ferait ouvrir les réglages d'Android à chaque lancement. Quelques minutes de décalage possibles.
  await LocalNotifications.schedule({
    notifications: upcomingSlots(Date.now(), 30).map((at, i) => ({ id: i + 1, isExactNotification: false, channelId: 'mystere', title: 'Pokémon mystère', body: TEXTS[i % TEXTS.length], schedule: { at: new Date(at), allowWhileIdle: true } })),
  })
}
export async function setNotify(on: boolean): Promise<boolean> {
  if (!on) {
    localStorage.setItem(KEY, 'off')
    const { notifications } = await LocalNotifications.getPending()
    if (notifications.length) await LocalNotifications.cancel({ notifications: notifications.map(({ id }) => ({ id })) })
    return false
  }
  const ok = (await LocalNotifications.requestPermissions()).display === 'granted'
  localStorage.setItem(KEY, ok ? 'on' : 'off')
  if (ok) await planNotifications()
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
