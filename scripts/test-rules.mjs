// Teste firebase/firestore.rules dans l'émulateur local (jamais sur la vraie base) : npm run test:rules
import { spawn } from 'node:child_process'
import { readdirSync } from 'node:fs'
import { build } from 'vite'
import { pathToFileURL } from 'node:url'
import { initializeApp } from 'firebase/app'
import * as fs from 'firebase/firestore/lite'
const jdk = `.tools/jre25/${readdirSync('.tools/jre25').find((d) => d.startsWith('jdk-25'))}/bin/java`
const emu = spawn(jdk, ['-jar', '.tools/emul/fs.jar', '--host', '127.0.0.1', '--port', '8089', '--rules', 'firebase/firestore.rules'])
let log = ''; emu.stdout.on('data', (d) => (log += d)); emu.stderr.on('data', (d) => (log += d))
const as = (uid) => { const db = fs.getFirestore(initializeApp({ projectId: 'demo-pokesearch', apiKey: 'x' }, uid ?? 'anon' + Math.random())); fs.connectFirestoreEmulator(db, '127.0.0.1', 8089, uid ? { mockUserToken: uid === 'owner' ? 'owner' : { sub: uid } } : {}); return db }
let bad = 0
const t = async (label, want, fn) => { let got = 'ok', why = ''; try { await fn() } catch (e) { got = 'refus'; why = e.code ?? e.constructor.name } if (got !== want) bad++; console.log(got === want ? 'OK ' : 'ECHEC', label, got, why) }
try {
  for (let i = 0; i < 60 && !(await fetch('http://127.0.0.1:8089', { signal: AbortSignal.timeout(500) }).catch(() => null)); i++) await new Promise((r) => setTimeout(r, 300))
  // On teste le vrai code de l'appli, assemblé pour Node.
  await build({ configFile: false, logLevel: 'error', build: { ssr: true, outDir: '.tools/rules-build', emptyOutDir: true, rollupOptions: { input: { cloud: 'src/cloud.ts', save: 'src/save.ts' }, output: { entryFileNames: '[name].mjs' } } } })
  const load = (n) => import(pathToFileURL('.tools/rules-build/' + n + '.mjs').href)
  const { publishTo } = await load('cloud'), { emptySave } = await load('save')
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
  await t('ma sauvegarde', 'ok', () => fs.setDoc(fs.doc(a, 'saves', 'alice'), { json: '{}', updated: 1 }))
  await t('sauvegarde d’un autre', 'refus', () => fs.getDoc(fs.doc(b, 'saves', 'alice')))
} finally { emu.kill() }
if (bad) console.log(log.slice(-1500))
console.log(bad ? `${bad} ECHEC(S)` : 'Règles OK'); process.exit(bad ? 1 : 0)
