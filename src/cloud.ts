// Compte Google et sauvegarde en ligne (Firebase). Sans src/firebase-config.json rempli, l'appli reste 100 % locale.
import { Capacitor } from '@capacitor/core'
import type { FirebaseOptions } from 'firebase/app'
import rawConfig from './firebase-config.json'
import { emptySave, merge, publicStats, type Save } from './save'

const config = rawConfig as FirebaseOptions | null
export const cloudReady = config !== null
export interface Player { uid: string; name: string }

async function boot() {
  const [app, auth, fs] = await Promise.all([import('firebase/app'), import('firebase/auth'), import('firebase/firestore/lite')])
  const a = app.initializeApp(config!)
  const native = Capacitor.isNativePlatform()
  return {
    auth, fs, native, db: fs.getFirestore(a),
    session: auth.initializeAuth(a, {
      persistence: [auth.indexedDBLocalPersistence, auth.browserLocalPersistence],
      ...(native ? {} : { popupRedirectResolver: auth.browserPopupRedirectResolver }),
    }),
  }
}
let booted: ReturnType<typeof boot> | null = null
const cloud = () => (booted ??= boot().catch((e) => { booted = null; throw e }))

export async function watchPlayer(cb: (p: Player | null) => void): Promise<() => void> {
  if (!cloudReady) return () => {}
  const { auth, session } = await cloud()
  return auth.onAuthStateChanged(session, (u) => cb(u && { uid: u.uid, name: u.displayName ?? 'Joueur' }))
}

export async function signIn() {
  const { auth, session, native } = await cloud()
  if (!native) { await auth.signInWithPopup(session, new auth.GoogleAuthProvider()); return }
  // Google refuse la connexion dans une WebView : on passe par le sélecteur de compte d'Android.
  const { FirebaseAuthentication } = await import('@capacitor-firebase/authentication')
  const { credential } = await FirebaseAuthentication.signInWithGoogle({ skipNativeAuth: true })
  if (!credential?.idToken) throw new Error('Google n’a pas renvoyé de jeton')
  await auth.signInWithCredential(session, auth.GoogleAuthProvider.credential(credential.idToken))
}

export async function signOut() {
  const { auth, session } = await cloud()
  await auth.signOut(session)
}

/** Fusionne la sauvegarde locale avec celle du compte, puis enregistre le résultat. */
export async function sync(uid: string, local: Save): Promise<Save> {
  const { fs, db } = await cloud()
  // La progression d'un autre compte n'est jamais mélangée à celle-ci.
  const mine = local.owner === null || local.owner === uid ? local : emptySave()
  const ref = fs.doc(db, 'saves', uid)
  return fs.runTransaction(db, async (tx) => {
    const snap = await tx.get(ref)
    const remote: Save | null = snap.exists() ? { ...emptySave(), ...JSON.parse(snap.data().json) } : null
    const merged = { ...(remote ? merge(mine, remote) : mine), owner: uid }
    tx.set(ref, { json: JSON.stringify(merged), updated: Date.now() })
    return merged
  })
}

export type RankKey = 'known' | 'rate' | 'badges'
export interface Rank { uid: string; name: string; avatar: string; known: number; rate: number; badges: number }
/** Met à jour la ligne du joueur au classement, ou la retire s'il n'a plus de pseudo. */
export async function publish(uid: string, s: Save) {
  const { fs, db } = await cloud()
  const ref = fs.doc(db, 'players', uid)
  if (s.nick) await fs.setDoc(ref, publicStats(s)); else await fs.deleteDoc(ref)
}
export async function ranking(key: RankKey): Promise<Rank[]> {
  const { fs, db } = await cloud()
  const snap = await fs.getDocs(fs.query(fs.collection(db, 'players'), fs.orderBy(key, 'desc'), fs.limit(50)))
  return snap.docs.map((d) => ({ uid: d.id, ...(d.data() as Omit<Rank, 'uid'>) }))
}
