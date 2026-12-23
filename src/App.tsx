import { useCallback, useEffect, useRef, useState } from 'react'
import { Capacitor } from '@capacitor/core'
import { App as NativeApp } from '@capacitor/app'
import { SETS, type QuizSet, type Species } from './data'
import { applyAnswer, coins, emptySave, levelOf, load, merge, store, ITEMS, type Answer, type Save } from './save'
import { cloudReady, signIn, signOut, sync, watchPlayer, type Player } from './cloud'
import { hasEvoQuestion, pick } from './quiz'
import { Quiz, type Mode } from './QuizScreen'
import { Notebook, Profile, Shop } from './Pages'

type Tab = 'home' | 'notebook' | 'shop' | 'profile'
interface Round { set: QuizSet; mode: Mode; questions: Species[]; key: number }
const TABS: [Tab, string][] = [['home', 'Jouer'], ['notebook', 'Carnet'], ['shop', 'Boutique'], ['profile', 'Profil']]
const LENGTHS = [10, 20, 0] // 0 = toute la sélection

export function App() {
  const [save, setSave] = useState(load)
  const [tab, setTab] = useState<Tab>('home')
  const [round, setRound] = useState<Round | null>(null)
  const [player, setPlayer] = useState<Player | null>(null)
  const [cloudMsg, setCloudMsg] = useState('')
  const saveRef = useRef(save)

  const update = useCallback((fn: (s: Save) => Save) => {
    const next = fn(saveRef.current)
    saveRef.current = next
    store(next)
    setSave(next)
  }, [])

  const pushCloud = useCallback(async (uid: string) => {
    try {
      const remote = await sync(uid, saveRef.current)
      // Une réponse donnée pendant l'envoi est conservée.
      update((s) => (s.owner === null || s.owner === uid ? { ...merge(s, remote), owner: uid } : remote))
      setCloudMsg('Progression enregistrée sur ton compte.')
    } catch { setCloudMsg('Pas de réseau : la progression reste sur cet appareil pour l’instant.') }
  }, [update])

  useEffect(() => {
    let stop = () => {}, dead = false
    watchPlayer((p) => { setPlayer(p); if (p) void pushCloud(p.uid) })
      .then((s) => { if (dead) s(); else stop = s }).catch(() => setCloudMsg('Connexion au compte impossible pour le moment.'))
    return () => { dead = true; stop() }
  }, [pushCloud])

  // Envoi groupé, 3 s après le dernier changement.
  const dirty = `${save.xp}|${save.asked}|${save.owned.length}|${save.lookAt}`
  useEffect(() => {
    if (!player) return
    const t = setTimeout(() => void pushCloud(player.uid), 3000)
    return () => clearTimeout(t)
  }, [dirty, player, pushCloud])

  useEffect(() => { document.documentElement.dataset.theme = save.theme }, [save.theme])
  useEffect(() => { window.scrollTo(0, 0) }, [tab, round])

  // Bouton retour d'Android.
  const back = useRef(() => {})
  back.current = () => { if (round) setRound(null); else if (tab !== 'home') setTab('home'); else void NativeApp.exitApp() }
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return
    const h = NativeApp.addListener('backButton', () => back.current())
    return () => { void h.then((x) => x.remove()) }
  }, [])

  const start = (set: QuizSet, mode: Mode, count: number) => {
    const pool = mode === 'evo' ? set.pool.filter((s) => hasEvoQuestion(s, set.pool)) : set.pool
    const questions = pick(pool, count || pool.length, (id) => saveRef.current.mastery[id]?.l ?? 0)
    setRound({ set, mode, questions, key: Date.now() })
  }

  if (round) return (
    <Quiz key={round.key} set={round.set} mode={round.mode} questions={round.questions} save={save} onQuit={() => setRound(null)}
      onAnswer={(a: Answer) => update((s) => applyAnswer(s, a))}
      onDone={(percent) => update((s) => {
        const k = `${round.set.id}:${round.mode}`
        return { ...s, rounds: s.rounds + 1, best: { ...s.best, [k]: Math.max(s.best[k] ?? 0, percent) } }
      })}
      onReplay={(only) => only ? setRound({ ...round, questions: only, key: Date.now() }) : start(round.set, round.mode, round.questions.length)} />
  )

  const lvl = levelOf(save.xp)
  return (
    <div className="shell">
      <header className="top">
        <span className="brand">PokéSearch</span>
        <button className="who" onClick={() => setTab('profile')} aria-label={`Profil, niveau ${lvl.level}`}>
          <span className="lvl">Niv. {lvl.level}</span>
          <span className="coins">{coins(save)} pièces</span>
          <span className="ava">{ITEMS.find((i) => i.id === save.avatar)?.look}</span>
        </button>
      </header>
      <main>
        {tab === 'home' && <Home save={save} onStart={start} />}
        {tab === 'notebook' && <Notebook save={save} />}
        {tab === 'shop' && <Shop save={save} update={update} />}
        {tab === 'profile' && (
          <Profile save={save} update={update} player={player} cloudReady={cloudReady} cloudMsg={cloudMsg}
            onSignIn={() => { setCloudMsg('Connexion…'); signIn().catch(() => setCloudMsg('La connexion Google n’a pas abouti. Réessaie.')) }}
            onSignOut={async () => {
              // On envoie d'abord les derniers points, puis l'appareil repart à zéro pour le joueur suivant.
              try { await sync(player!.uid, saveRef.current) } catch { setCloudMsg('Pas de réseau : déconnexion annulée pour ne pas perdre tes points.'); return }
              await signOut(); update(emptySave); setCloudMsg('')
            }} />
        )}
      </main>
      <nav className="tabs">
        {TABS.map(([id, label]) => <button key={id} aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}>{label}</button>)}
      </nav>
    </div>
  )
}

function Home({ save, onStart }: { save: Save; onStart: (s: QuizSet, m: Mode, n: number) => void }) {
  const [setId, setSetId] = useState('g1')
  const [mode, setMode] = useState<Mode>('name')
  const [count, setCount] = useState(10)
  const set = SETS.find((s) => s.id === setId)!
  const known = (s: QuizSet) => s.pool.filter((p) => (save.mastery[p.id]?.l ?? 0) >= 4).length
  return (
    <>
      <h1>On révise quoi&nbsp;?</h1>
      <div className="modes" role="group" aria-label="Type de quiz">
        <button aria-pressed={mode === 'name'} onClick={() => setMode('name')}><b>Trouve le nom</b><span>Une image, quelques lettres</span></button>
        <button aria-pressed={mode === 'evo'} onClick={() => setMode('evo')}><b>Évolutions</b><span>Qui évolue en qui&nbsp;?</span></button>
      </div>
      <div className="sets" role="group" aria-label="Sélection de Pokémon">
        {SETS.map((s) => {
          const k = known(s), best = save.best[`${s.id}:${mode}`]
          return (
            <button key={s.id} className={s.id === 'g1' ? 'set wide' : 'set'} aria-pressed={s.id === setId} onClick={() => setSetId(s.id)}>
              <b>{s.title}</b><span>{s.sub}</span>
              <i className="bar"><i style={{ width: `${(100 * k) / s.pool.length}%` }} /></i>
              <span>{k} / {s.pool.length} appris{best !== undefined && ` · record ${best} %`}</span>
            </button>
          )
        })}
      </div>
      <div className="go">
        <div className="seg" role="group" aria-label="Nombre de questions">
          {LENGTHS.map((n) => <button key={n} aria-pressed={count === n} onClick={() => setCount(n)}>{n || 'Tout'}</button>)}
        </div>
        <button className="primary" onClick={() => onStart(set, mode, count)}>Lancer le quiz</button>
      </div>
    </>
  )
}
