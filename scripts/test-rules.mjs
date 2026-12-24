// Teste firebase/firestore.rules dans l'émulateur local (jamais sur la vraie base) : npm run test:rules
import { spawn } from 'node:child_process'
import { readdirSync } from 'node:fs'
import { build } from 'vite'
import { pathToFileURL } from 'node:url'
import { initializeApp } from 'firebase/app'
import * as fs from 'firebase/firestore/lite'
const jdk = `.tools/jre25/${readdirSync('.tools/jre25').find((d) => d.startsWith('jdk-25'))}/bin/java`
const emu = spawn(jdk, ['-Duser.language=en', '-jar', '.tools/emul/fs.jar', '--host', '127.0.0.1', '--port', '8089', '--rules', 'firebase/firestore.rules'])
let log = ''; emu.stdout.on('data', (d) => (log += d)); emu.stderr.on('data', (d) => (log += d))
const as = (uid) => { const db = fs.getFirestore(initializeApp({ projectId: 'demo-pokesearch', apiKey: 'x' }, uid ?? 'anon' + Math.random())); fs.connectFirestoreEmulator(db, '127.0.0.1', 8089, uid ? { mockUserToken: uid === 'owner' ? 'owner' : { sub: uid } } : {}); return db }
let bad = 0
const t = async (label, want, fn) => { let got = 'ok', why = ''; try { await fn() } catch (e) { got = 'refus'; why = e.code ?? e.constructor.name } if (got !== want) bad++; console.log(got === want ? 'OK ' : 'ECHEC', label, got, why) }
try {
  for (let i = 0; i < 60 && !(await fetch('http://127.0.0.1:8089', { signal: AbortSignal.timeout(500) }).catch(() => null)); i++) await new Promise((r) => setTimeout(r, 300))
  // On teste le vrai code de l'appli, assemblé pour Node.
  await build({ configFile: false, logLevel: 'error', build: { ssr: true, outDir: '.tools/rules-build', emptyOutDir: true, rollupOptions: { input: { cloud: 'src/cloud.ts', save: 'src/save.ts' }, output: { entryFileNames: '[name].mjs' } } } })
  const load = (n) => import(pathToFileURL('.tools/rules-build/' + n + '.mjs').href)
  const { publishTo, syncTo, banTo, eraseTo, sendDuelTo } = await load('cloud'), { emptySave, emptyGift } = await load('save')
  const S = (nick, known = 0) => ({ ...emptySave(), nick, mastery: Object.fromEntries(Array.from({ length: known }, (_, i) => [i + 1, { l: 4, t: 1 }])) })
  const a = as('alice'), b = as('bob'), anon = as(null), admin = as('owner')
  const P = (db, uid) => fs.doc(db, 'players', uid), N = (db, n) => fs.doc(db, 'nicks', n), row = (o) => ({ name: 'Lioxys', avatar: 'p-25', known: 0, rate: 0, badges: 0, updated: fs.serverTimestamp(), ...o })
  await t('alice prend Lioxys', 'ok', () => publishTo(fs, a, 'alice', S('Lioxys', 20)))
  await t('bob veut lioxys', 'refus', () => publishTo(fs, b, 'bob', S('lioxys')))
  await t('bob force la fiche', 'refus', () => fs.setDoc(P(b, 'bob'), row()))
  await t('bob vole la réservation', 'refus', () => fs.setDoc(N(b, 'lioxys'), { uid: 'bob' }))
  await t('bob supprime la réservation', 'refus', () => fs.deleteDoc(N(b, 'lioxys')))
  await t('bob écrit chez alice', 'refus', () => fs.setDoc(P(b, 'alice'), row()))
  await t('bob réserve sans fiche', 'refus', () => fs.setDoc(N(b, 'autre'), { uid: 'bob' }))
  await t('bob prend Bob_77', 'ok', () => publishTo(fs, b, 'bob', S('Bob_77')))
  await t('alice triche : 1025 appris', 'refus', () => fs.setDoc(P(a, 'alice'), row({ known: 1025 })))
  await t('alice triche : 14 badges', 'refus', () => fs.setDoc(P(a, 'alice'), row({ known: 20, badges: 14 })))
  await t('alice ment sur la date', 'refus', () => fs.setDoc(P(a, 'alice'), row({ known: 20, updated: fs.Timestamp.fromMillis(0) })))
  await t('alice met à jour (gros bond lissé)', 'ok', () => publishTo(fs, a, 'alice', S('Lioxys', 300)))
  await t('une heure plus tard', 'ok', async () => { const d = (await fs.getDoc(P(admin, 'alice'))).data(); await fs.setDoc(P(admin, 'alice'), { ...d, updated: fs.Timestamp.fromMillis(Date.now() - 36e5) }); await publishTo(fs, a, 'alice', S('Lioxys', 300)); const k = (await fs.getDoc(P(a, 'alice'))).data().known; if (k !== 300) throw Error('known ' + k) })
  await t('alice garde deux pseudos', 'refus', async () => { const w = fs.writeBatch(a); w.set(P(a, 'alice'), row({ name: 'Second' })); w.set(N(a, 'second'), { uid: 'alice' }); await w.commit() })
  await t('alice change de pseudo', 'ok', () => publishTo(fs, a, 'alice', S('LioNew', 300)))
  await t('bob récupère Lioxys libéré', 'ok', () => publishTo(fs, b, 'bob', S('Lioxys')))
  await t('classement connecté', 'ok', async () => { const s = await fs.getDocs(fs.query(fs.collection(a, 'players'), fs.orderBy('known', 'desc'), fs.limit(50))); if (s.size !== 2) throw Error() })
  await t('classement anonyme', 'refus', () => fs.getDocs(fs.collection(anon, 'players')))
  const G = (db, uid) => fs.doc(db, 'gifts', uid), A = (db, uid) => fs.doc(db, 'admins', uid), g = { ...emptyGift(), coins: 500, shop: true, items: ['p-25'], badges: [2] }
  await t('alice se nomme admin', 'refus', () => fs.setDoc(A(a, 'alice'), { ok: true }))
  await t('alice se fait un cadeau', 'refus', () => fs.setDoc(G(a, 'alice'), g))
  await fs.setDoc(A(admin, 'chef'), { ok: true })
  const chef = as('chef')
  await t('chef se sait admin', 'ok', async () => { if (!(await fs.getDoc(A(chef, 'chef'))).exists()) throw Error() })
  await t('chef donne à alice', 'ok', () => fs.setDoc(G(chef, 'alice'), g))
  await t('chef se donne', 'ok', () => fs.setDoc(G(chef, 'chef'), g))
  await t('chef donne un montant absurde', 'refus', () => fs.setDoc(G(chef, 'alice'), { ...g, coins: 1e9 }))
  await t('chef nomme un autre admin', 'refus', () => fs.setDoc(A(chef, 'bob'), { ok: true }))
  await t('alice voit son cadeau', 'ok', async () => { if ((await fs.getDoc(G(a, 'alice'))).data().coins !== 500) throw Error() })
  await t('alice gonfle son cadeau', 'refus', () => fs.setDoc(G(a, 'alice'), { ...g, coins: 9999 }))
  await t('bob lit le cadeau d’alice', 'refus', () => fs.getDoc(G(b, 'alice')))
  await t('bob cherche les admins', 'refus', () => fs.getDoc(A(b, 'chef')))
  await t('chef liste les joueurs', 'ok', () => fs.getDocs(fs.query(fs.collection(chef, 'players'), fs.orderBy('name'), fs.limit(500))))
  await t('ma sauvegarde', 'ok', () => fs.setDoc(fs.doc(a, 'saves', 'alice'), { json: '{}', updated: 1 }))
  await t('sauvegarde d’un autre', 'refus', () => fs.getDoc(fs.doc(b, 'saves', 'alice')))
  // Fiche publique
  await t('fiche ancienne sans les nouveaux champs', 'ok', () => fs.setDoc(P(b, 'bob'), row()))
  await t('fiche avec une clé de recherche fausse', 'refus', () => fs.setDoc(P(b, 'bob'), row({ key: 'autre' })))
  await t('fiche avec un champ inconnu', 'refus', () => fs.setDoc(P(b, 'bob'), row({ mail: 'x' })))
  await t('recherche par début de pseudo', 'ok', async () => { const s = await fs.getDocs(fs.query(fs.collection(b, 'players'), fs.orderBy('key'), fs.startAt('lion'), fs.endAt('lion\uf8ff'))); if (s.docs[0]?.id !== 'alice') throw Error() })
  // Sanctions
  const has = async (p, id) => (await fs.getDoc(fs.doc(admin, p, id))).exists()
  await t('bob liste les cadeaux', 'refus', () => fs.getDocs(fs.collection(b, 'gifts')))
  await t('bob supprime la fiche d’alice', 'refus', () => fs.deleteDoc(P(b, 'alice')))
  await t('chef lit la sauvegarde d’alice', 'refus', () => fs.getDoc(fs.doc(chef, 'saves', 'alice')))
  await t('chef remet alice à zéro', 'ok', async () => { await syncTo(fs, a, 'alice', { ...S('LioNew', 300), owner: 'alice', xp: 999 }); await fs.setDoc(G(chef, 'alice'), { ...g, resets: 1 }); const s = await syncTo(fs, a, 'alice', { ...S('LioNew', 300), owner: 'alice', xp: 999 }); if (s.xp || s.nick !== 'LioNew' || s.epoch !== 1) throw Error(); const again = await syncTo(fs, a, 'alice', { ...S('LioNew', 300), owner: 'alice', xp: 999 }); if (again.xp || again.epoch !== 1) throw Error('revient') })
  await t('chef bannit alice', 'ok', async () => { await banTo(fs, chef, 'alice', { ...g, resets: 1, banned: true, name: 'LioNew' }); if (await has('players', 'alice') || !(await has('nicks', 'lionew'))) throw Error() })
  await t('alice bannie republie', 'refus', () => publishTo(fs, a, 'alice', S('LioNew')))
  await t('alice bannie sauvegarde', 'refus', () => fs.setDoc(fs.doc(a, 'saves', 'alice'), { json: '{}', updated: 1 }))
  await t('alice bannie se débannit', 'refus', () => fs.setDoc(G(a, 'alice'), { ...g, banned: false }))
  await t('l’appli d’alice voit le bannissement', 'ok', async () => { if (!(await syncTo(fs, a, 'alice', S('LioNew'))).gift.banned) throw Error() })
  await t('chef liste les bannis', 'ok', async () => { const s = await fs.getDocs(fs.query(fs.collection(chef, 'gifts'), fs.where('banned', '==', true), fs.limit(200))); if (s.docs[0]?.data().name !== 'LioNew') throw Error() })
  await t('alice débannie revient', 'ok', async () => { await fs.setDoc(G(chef, 'alice'), { ...g, resets: 1 }); await publishTo(fs, a, 'alice', S('LioNew')) })
  // Défis
  const ten = Array.from({ length: 10 }, (_, i) => i + 1), D = (db, id) => fs.doc(db, 'duels', id), carl = as('carl')
  await t('alice défie bob', 'ok', () => sendDuelTo(fs, a, 'alice', 'bob', ten, 80))
  const duel = (await fs.getDocs(fs.collection(admin, 'duels'))).docs[0].id
  await t('alice défie un inconnu', 'refus', () => sendDuelTo(fs, a, 'alice', 'personne', ten, 80))
  await t('alice se défie', 'refus', () => sendDuelTo(fs, a, 'alice', 'alice', ten, 80))
  await t('alice triche : 101 points', 'refus', () => sendDuelTo(fs, a, 'alice', 'bob', ten, 101))
  await t('carl défie au nom d’alice', 'refus', () => sendDuelTo(fs, carl, 'alice', 'bob', ten, 1))
  await t('carl lit le défi', 'refus', () => fs.getDoc(D(carl, duel)))
  await t('carl liste les défis de bob', 'refus', () => fs.getDocs(fs.query(fs.collection(carl, 'duels'), fs.where('to', '==', 'bob'))))
  await t('bob voit son défi', 'ok', async () => { const s = await fs.getDocs(fs.query(fs.collection(b, 'duels'), fs.where('to', '==', 'bob'), fs.limit(100))); if (s.size !== 1) throw Error() })
  await t('alice joue pour bob', 'refus', () => fs.updateDoc(D(a, duel), { b: 0 }))
  await t('bob change le score d’alice', 'refus', () => fs.updateDoc(D(b, duel), { a: 0, b: 50 }))
  await t('bob joue', 'ok', () => fs.updateDoc(D(b, duel), { b: 90 }))
  await t('bob rejoue', 'refus', () => fs.updateDoc(D(b, duel), { b: 100 }))
  await t('chef supprime alice', 'ok', async () => { await eraseTo(fs, chef, 'alice', 'LioNew', 1); if (await has('players', 'alice') || await has('saves', 'alice') || await has('nicks', 'lionew') || await has('duels', duel)) throw Error(); const s = await syncTo(fs, a, 'alice', { ...S('LioNew', 300), owner: 'alice', xp: 999, epoch: 1, resets: 1 }); if (s.xp || s.nick) throw Error() })
  await t('bob supprime alice', 'refus', () => eraseTo(fs, b, 'alice', '', 1))
} finally { emu.kill() }
if (bad) console.log(log.slice(-1500))
console.log(bad ? `${bad} ECHEC(S)` : 'Règles OK'); process.exit(bad ? 1 : 0)
