// Mises à jour de l'appli installée, au lancement ou depuis le profil.
// 1. Le jeu (presque tout) : pris sur le site et appliqué tout seul.
// 2. La partie Android (rare) : l'APK est téléchargée par l'appli, qui ouvre l'installation d'Android.
import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core'
import { App as NativeApp } from '@capacitor/app'
import { CapacitorUpdater } from '@capgo/capacitor-updater'

declare const __BUILD__: number
export const BUILD = __BUILD__
const SITE = 'https://lioxyze.github.io/pokesearch/'
export const APK_URL = 'https://github.com/Lioxyze/pokesearch/releases/latest/download/PokeSearch.apk'
export interface Apk { code: number; url: string; sha256: string }
/** `native` ne sert plus qu'aux applis 1.3 et 1.4 : il doit rester à 1, sinon elles ne reçoivent plus le jeu. */
export interface Release { build: number; native: number; file: string; sha256: string; apk?: Apk }
export type UpdateState = 'none' | 'checking' | 'downloading' | 'apk'

interface Updater { install(o: { url: string; sha256: string }): Promise<void>; addListener(e: 'progress', f: (p: { percent: number }) => void): Promise<PluginListenerHandle> }
const ApkUpdater = registerPlugin<Updater>('ApkUpdater')
/** Les APK 1.3 et 1.4 n'ont pas encore l'installateur : un lien le remplace, une dernière fois. */
export const canInstall = Capacitor.isPluginAvailable('ApkUpdater')
let latest: Apk | undefined

export const wantsWeb = (r: Release, build: number, failed: string[]) => r.build > build && !failed.includes(String(r.build))
export const wantsApk = (r: Release, installed: number) => !!r.apk && r.apk.code > installed

export async function checkUpdate(isPlaying: () => boolean, onState: (s: UpdateState) => void) {
  if (!Capacitor.isNativePlatform()) return
  onState('checking')
  await CapacitorUpdater.notifyAppReady().catch(() => {}) // sans ce signal, le téléphone revient seul à la version précédente
  try {
    const res = await fetch(`${SITE}update.json?t=${Date.now()}`, { cache: 'no-store', signal: AbortSignal.timeout(5000) })
    if (!res.ok) { onState('none'); return }
    const release: Release = await res.json()
    const installed = Number((await NativeApp.getInfo()).build)
    latest = release.apk
    const after = wantsApk(release, installed) ? 'apk' : 'none'
    const { bundles } = await CapacitorUpdater.list()
    if (!wantsWeb(release, BUILD, bundles.filter((b) => b.status === 'error').map((b) => b.version))) { onState(after); return }
    onState('downloading')
    const bundle = await CapacitorUpdater.download({ url: SITE + release.file, version: String(release.build), checksum: release.sha256 })
    if (isPlaying()) { await CapacitorUpdater.next({ id: bundle.id }); onState(after) } // appliquée à la prochaine ouverture
    else await CapacitorUpdater.set({ id: bundle.id })
  } catch { onState('none') } // hors ligne : on joue avec la version installée
}

/** Télécharge et ouvre l'installation. Rend un message en cas de souci, sinon une chaîne vide. */
export async function installApk(onPercent: (n: number) => void): Promise<string> {
  if (!latest) return 'Réessaie dans un instant.'
  const l = await ApkUpdater.addListener('progress', (p) => onPercent(p.percent))
  try { await ApkUpdater.install({ url: latest.url, sha256: latest.sha256 }); return '' }
  catch (e) { return (e as { code?: string }).code === 'permission' ? 'Autorise PokéSearch à installer ses mises à jour, puis réessaie.' : 'Mise à jour impossible pour le moment. Vérifie ta connexion et réessaie.' }
  finally { void l.remove() }
}
