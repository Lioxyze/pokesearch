// Mise à jour de l'appli installée : au lancement, elle prend la dernière version publiée sur le site.
import { Capacitor } from '@capacitor/core'
import { CapacitorUpdater } from '@capgo/capacitor-updater'
import native from './native.json'

declare const __BUILD__: number
export const BUILD = __BUILD__
const SITE = 'https://lioxyze.github.io/pokesearch/'
export const APK_URL = 'https://github.com/Lioxyze/pokesearch/releases/latest/download/PokeSearch.apk'
export interface Release { build: number; native: number; file: string; sha256: string }
export type UpdateState = 'none' | 'checking' | 'downloading' | 'apk'

/** 'apk' : la nouvelle version demande des fonctions Android absentes de l'APK installée. */
export function decide(r: Release, build: number, api: number, failed: string[]): 'none' | 'apk' | 'get' {
  if (r.build <= build || failed.includes(String(r.build))) return 'none'
  return r.native > api ? 'apk' : 'get'
}

export async function checkUpdate(isPlaying: () => boolean, onState: (s: UpdateState) => void) {
  if (!Capacitor.isNativePlatform()) return
  onState('checking')
  await CapacitorUpdater.notifyAppReady().catch(() => {}) // sans ce signal, le téléphone revient seul à la version précédente
  try {
    const res = await fetch(`${SITE}update.json?t=${Date.now()}`, { cache: 'no-store', signal: AbortSignal.timeout(5000) })
    if (!res.ok) { onState('none'); return }
    const release: Release = await res.json()
    const { bundles } = await CapacitorUpdater.list()
    const what = decide(release, BUILD, native.api, bundles.filter((b) => b.status === 'error').map((b) => b.version))
    if (what === 'none') { onState('none'); return }
    if (what === 'apk') { onState('apk'); return }
    onState('downloading')
    const bundle = await CapacitorUpdater.download({ url: SITE + release.file, version: String(release.build), checksum: release.sha256 })
    if (isPlaying()) { await CapacitorUpdater.next({ id: bundle.id }); onState('none') } // appliquée à la prochaine ouverture
    else await CapacitorUpdater.set({ id: bundle.id })
  } catch { onState('none') } // hors ligne : on joue avec la version installée
}
