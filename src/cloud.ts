// Compte Google et sauvegarde en ligne (Firebase). Sans src/firebase-config.json rempli, l'appli reste 100 % locale.
import { Capacitor } from '@capacitor/core'
import type { FirebaseOptions } from 'firebase/app'
import rawConfig from './firebase-config.json'
import { applyReset, emptyGift, emptySave, hydrate, merge, publicStats, type Gift, type PublicStats, type Save } from './save'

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
  return syncTo(fs, db, uid, local)
}
type Fs = typeof import('firebase/firestore/lite')
type Db = import('firebase/firestore/lite').Firestore
export async function syncTo(fs: Fs, db: Db, uid: string, local: Save): Promise<Save> {
  // La progression d'un autre compte n'est jamais mélangée à celle-ci.
  const mine = local.owner === null || local.owner === uid ? local : emptySave()
  const ref = fs.doc(db, 'saves', uid)
  const gift = await giftOf(fs, db, uid).catch(() => mine.gift) // illisible : ne bloque pas la sauvegarde
  if (gift.banned) return { ...mine, owner: uid, gift }
  return fs.runTransaction(db, async (tx) => {
    const snap = await tx.get(ref)
    const remote: Save | null = snap.exists() ? hydrate(JSON.parse(snap.data().json)) : null
    const merged = { ...applyReset(remote ? merge(mine, remote) : mine, gift), owner: uid, gift }
    tx.set(ref, { json: JSON.stringify(merged), updated: Date.now() })
    return merged
  })
}

export type RankKey = 'known' | 'rate' | 'badges' | 'ach'
export interface Rank extends PublicStats { uid: string }
export class NickTaken extends Error {}
/** Vitesse maximale acceptée par firestore.rules ; le reste est publié plus tard. 10 s de marge entre les horloges. */
export function humanPace(now: { known: number; badges: number }, old: { known: number; badges: number } | null, ms: number) {
  if (!old) return { known: Math.min(now.known, 150), badges: Math.min(now.badges, 2) }
  const t = Math.max(0, ms - 10_000)
  return { known: Math.min(now.known, old.known + 5 + Math.floor(t / 8000)), badges: Math.min(now.badges, old.badges + 1 + Math.floor(t / 300_000)) }
}
/** Réserve le pseudo et met à jour la ligne du joueur ; sans pseudo, la retire et libère l'ancien. */
export async function publish(uid: string, s: Save) {
  const { fs, db } = await cloud()
  await publishTo(fs, db, uid, s)
}
export async function publishTo(fs: Fs, db: Db, uid: string, s: Save) {
  const me = fs.doc(db, 'players', uid), nick = (n: string) => fs.doc(db, 'nicks', n.toLowerCase())
  await fs.runTransaction(db, async (tx) => {
    const mine = await tx.get(me), old = mine.exists() ? mine.data() : null
    const claim = s.nick ? await tx.get(nick(s.nick)) : null
    if (claim?.exists() && claim.data().uid !== uid) throw new NickTaken()
    if (old && old.name.toLowerCase() !== s.nick.toLowerCase()) tx.delete(nick(old.name))
    if (!s.nick) { if (old) tx.delete(me); return }
    if (!claim!.exists()) tx.set(nick(s.nick), { uid })
    const stats = publicStats(s), pace = humanPace(stats, old as Rank | null, old ? Date.now() - old.updated.toMillis() : 0)
    tx.set(me, { ...stats, ...pace, updated: fs.serverTimestamp() })
  })
}
export async function ranking(key: RankKey): Promise<Rank[]> {
  const { fs, db } = await cloud()
  const snap = await fs.getDocs(fs.query(fs.collection(db, 'players'), fs.orderBy(key, 'desc'), fs.limit(50)))
  return snap.docs.map((d) => ({ uid: d.id, ...(d.data() as Omit<Rank, 'uid'>) }))
}

/** Le droit d'admin est un document créé à la main dans la console Firebase : admins/{uid}. */
export async function isAdmin(uid: string) {
  const { fs, db } = await cloud()
  return (await fs.getDoc(fs.doc(db, 'admins', uid))).exists()
}
export async function readGift(uid: string): Promise<Gift> {
  const { fs, db } = await cloud()
  return giftOf(fs, db, uid)
}
async function giftOf(fs: Fs, db: Db, uid: string): Promise<Gift> {
  const snap = await fs.getDoc(fs.doc(db, 'gifts', uid))
  return { ...emptyGift(), ...(snap.data() as Partial<Gift> | undefined) }
}
export async function writeGift(uid: string, g: Gift) {
  const { fs, db } = await cloud()
  await fs.setDoc(fs.doc(db, 'gifts', uid), { ...g })
}
export async function allPlayers(): Promise<Rank[]> {
  const { fs, db } = await cloud()
  const snap = await fs.getDocs(fs.query(fs.collection(db, 'players'), fs.orderBy('name'), fs.limit(500)))
  return snap.docs.map((d) => ({ uid: d.id, ...(d.data() as Omit<Rank, 'uid'>) }))
}
/** Bannir garde le pseudo réservé et retire le joueur du classement. */
export async function banTo(fs: Fs, db: Db, uid: string, g: Gift) {
  const w = fs.writeBatch(db)
  w.set(fs.doc(db, 'gifts', uid), { ...g })
  if (g.banned) w.delete(fs.doc(db, 'players', uid))
  await w.commit()
}
/** Efface tout ce que la base sait du joueur ; il ne reste que l'ordre de repartir de zéro sur ses appareils. */
export async function eraseTo(fs: Fs, db: Db, uid: string, name: string, resets: number) {
  const duels = await duelsOf(fs, db, uid), w = fs.writeBatch(db)
  for (const d of duels) w.delete(fs.doc(db, 'duels', d.id))
  w.delete(fs.doc(db, 'saves', uid)); w.delete(fs.doc(db, 'players', uid))
  if (name) w.delete(fs.doc(db, 'nicks', name.toLowerCase()))
  w.set(fs.doc(db, 'gifts', uid), { ...emptyGift(), resets: resets + 1, keepNick: false })
  await w.commit()
}
export async function ban(uid: string, g: Gift) { const { fs, db } = await cloud(); await banTo(fs, db, uid, g) }
export async function erase(uid: string, name: string, resets: number) { const { fs, db } = await cloud(); await eraseTo(fs, db, uid, name, resets) }
export async function bannedPlayers() {
  const { fs, db } = await cloud()
  const snap = await fs.getDocs(fs.query(fs.collection(db, 'gifts'), fs.where('banned', '==', true), fs.limit(200)))
  return snap.docs.map((d) => ({ uid: d.id, name: String(d.data().name || 'Joueur') }))
}
/** Joueurs dont le pseudo commence par le texte, sans tenir compte des majuscules. */
export async function searchPlayers(text: string): Promise<Rank[]> {
  const { fs, db } = await cloud(), k = text.toLowerCase()
  const players = fs.collection(db, 'players')
  const [near, exact] = await Promise.all([
    fs.getDocs(fs.query(players, fs.orderBy('key'), fs.startAt(k), fs.endAt(k + '\uf8ff'), fs.limit(10))),
    fs.getDoc(fs.doc(db, 'nicks', k)), // les fiches d'avant la recherche n'ont pas encore de `key`
  ])
  const found = near.docs.map((d) => ({ uid: d.id, ...(d.data() as PublicStats) }))
  const uid = exact.exists() ? String(exact.data().uid) : ''
  return !uid || found.some((r) => r.uid === uid) ? found : [...(await playersByUid([uid])), ...found]
}
export async function playersByUid(uids: string[]): Promise<Rank[]> {
  const { fs, db } = await cloud()
  const docs = await Promise.all(uids.slice(0, 50).map((u) => fs.getDoc(fs.doc(db, 'players', u))))
  return docs.filter((d) => d.exists()).map((d) => ({ uid: d.id, ...(d.data() as PublicStats) }))
}

/** Défi : la même série de 10 noms pour deux joueurs, chacun à son heure. `b` vaut -1 tant que l'autre n'a pas joué. */
export interface Duel { id: string; from: string; to: string; ids: number[]; a: number; b: number }
async function duelsOf(fs: Fs, db: Db, uid: string): Promise<Duel[]> {
  const all = await Promise.all(['from', 'to'].map((side) => fs.getDocs(fs.query(fs.collection(db, 'duels'), fs.where(side, '==', uid), fs.limit(100)))))
  return all.flatMap((s) => s.docs).sort((x, y) => (y.data().at?.toMillis() ?? 0) - (x.data().at?.toMillis() ?? 0)).map((d) => ({ id: d.id, ...(d.data() as Omit<Duel, 'id'>) }))
}
export async function myDuels(uid: string) { const { fs, db } = await cloud(); return duelsOf(fs, db, uid) }
export async function sendDuelTo(fs: Fs, db: Db, uid: string, to: string, ids: number[], a: number) {
  await fs.addDoc(fs.collection(db, 'duels'), { from: uid, to, ids, a, b: -1, at: fs.serverTimestamp() })
}
export async function sendDuel(uid: string, to: string, ids: number[], a: number) { const { fs, db } = await cloud(); await sendDuelTo(fs, db, uid, to, ids, a) }
export async function answerDuel(id: string, b: number) { const { fs, db } = await cloud(); await fs.updateDoc(fs.doc(db, 'duels', id), { b }) }
export async function dropDuel(id: string) { const { fs, db } = await cloud(); await fs.deleteDoc(fs.doc(db, 'duels', id)) }
