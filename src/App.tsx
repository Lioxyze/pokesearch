import { useCallback, useEffect, useRef, useState } from 'react'
import { Capacitor } from '@capacitor/core'
import { App as NativeApp } from '@capacitor/app'
import { SETS, type QuizSet, type Species } from './data'
import { applyAnswer, coins, emptySave, giftNews, levelOf, load, merge, store, xpOf, type Answer, type Save } from './save'
import { cloudReady, isAdmin, publish, signIn, signOut, sync, watchPlayer, type Player } from './cloud'
import { hasEvoQuestion, pick } from './quiz'
import { Quiz, type Mode } from './QuizScreen'
import { Notebook, Profile, Shop } from './Pages'
import { Home, Launcher } from './Home'
import { Boss } from './AdventureView'
import { Buddy } from './QuizScreen'
import { Deco } from './Fx'
import { Emblem } from './Emblem'
import { Admin } from './Admin'
import { Ranking } from './Ranking'
import { Learn } from './Learn'
import { Success } from './Success'
import { finishRound, settle } from './achievements'
import { Banned, Welcome, NickPrompt } from './Welcome'
import { bossTeam, isBoss, levelPool, levelStars, zoneOf } from './adventure'
import { APK_URL, checkUpdate, type UpdateState } from './update'

type Tab = 'home' | 'ranking' | 'admin' | 'success' | 'notebook' | 'shop' | 'profile'
interface Round { set: QuizSet; mode: Mode; questions: Species[]; key: number; level?: number; learn?: boolean }
const TABS: [Tab, string, string][] = [
  ['home', 'Accueil', 'M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z'],
  ['notebook', 'Carnet', 'M5 8h14v12H5zM7 5h10M9 2h6'],
  ['shop', 'Boutique', 'M5 8h14l-1 12H6zM9 8a3 3 0 0 1 6 0'],
  ['profile', 'Profil', 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 20c1-4 4-5 8-5s7 1 8 5'],
]
export const Icon = ({ d }: { d: string }) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>
export const Logo = () => <span className="brand"><img src="./logo.svg" alt="" /><b>Poké<em>Search</em></b></span>


export function App() {
  const [deco, setDeco] = useState('aucune')
  const [won, setWon] = useState<Won>([])
  const onWon = useCallback((w: Won) => setWon((old) => [...old, ...w]), [])
  useEffect(() => {
    if (!won.length) return
    const t = setTimeout(() => setWon([]), 4500)
    return () => clearTimeout(t)
  }, [won])
  return <><Deco id={deco} /><Game onDeco={setDeco} onWon={onWon} /><Toast won={won} /></>
}
type Won = { name: string; reward: number; mon: number }[]
function Toast({ won }: { won: Won }) {
  if (!won.length) return null
  return <div className="toast" role="status"><Buddy id={won[0].mon} /><div><b>{won.length > 1 ? `${won.length} récompenses !` : won[0].name}</b><span>+{won.reduce((n, w) => n + w.reward, 0)} pièces</span></div></div>
}
function Game({ onDeco, onWon }: { onDeco: (id: string) => void; onWon: (w: Won) => void }) {
  const [save, setSave] = useState(load)
  const [tab, setTab] = useState<Tab>('home')
  const [round, setRound] = useState<Round | null>(null)
  const [player, setPlayer] = useState<Player | null>(null)
  const [cloudMsg, setCloudMsg] = useState('')
  const saveRef = useRef(save)
  const [setId, setSetId] = useState('g1')
  const [admin, setAdmin] = useState(false)
  const [news, setNews] = useState('')
  const [authKnown, setAuthKnown] = useState(false)
  const [launch, setLaunch] = useState<Mode | null>(null)
  const [updating, setUpdating] = useState<UpdateState>('none')
  const playing = useRef(false)
  playing.current = round !== null
  useEffect(() => { void checkUpdate(() => playing.current, setUpdating) }, [])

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
      const got = giftNews(saveRef.current.gift, remote.gift)
      if (got) setNews(got)
      update((s) => (s.owner === null || s.owner === uid ? { ...merge(s, remote), owner: uid, gift: remote.gift } : remote))
      if (saveRef.current.nick && !remote.gift.banned) await publish(uid, saveRef.current).catch(() => {}) // le classement ne bloque pas la sauvegarde
      setCloudMsg('Progression enregistrée sur ton compte.')
    } catch { setCloudMsg('Pas de réseau : la progression reste sur cet appareil pour l’instant.') }
  }, [update])

  useEffect(() => {
    let stop = () => {}, dead = false
    watchPlayer((p) => { setPlayer(p); setAuthKnown(true); if (p) void pushCloud(p.uid) })
      .then((s) => { if (dead) s(); else stop = s }).catch(() => setCloudMsg('Connexion au compte impossible pour le moment.'))
    return () => { dead = true; stop() }
  }, [pushCloud])

  useEffect(() => {
    setAdmin(false)
    if (player) isAdmin(player.uid).then(setAdmin).catch(() => {})
  }, [player])

  // Succès et quêtes : vérifiés à chaque changement, annoncés quelques secondes.
  useEffect(() => {
    const r = settle(save)
    if (!r.won.length) return
    update((s) => settle(s).save)
    onWon(r.won)
  }, [save, update, onWon])

  // Envoi groupé, 3 s après le dernier changement.
  const dirty = `${save.xp}|${save.asked}|${save.owned.length}|${save.lookAt}|${save.rounds}|${save.done.length}|${Object.values(save.adventure).join('')}`
  useEffect(() => {
    if (!player) return
    const t = setTimeout(() => void pushCloud(player.uid), 3000)
    return () => clearTimeout(t)
  }, [dirty, player, pushCloud])

  // L'appli passe en arrière-plan : on enregistre tout de suite.
  useEffect(() => {
    if (!player) return
    const h = () => { if (document.hidden) void pushCloud(player.uid) }
    document.addEventListener('visibilitychange', h)
    return () => document.removeEventListener('visibilitychange', h)
  }, [player, pushCloud])

  useEffect(() => onDeco(save.deco), [save.deco, onDeco])
  useEffect(() => { document.documentElement.dataset.theme = save.theme; document.documentElement.className = `back-${save.back}` }, [save.theme, save.back])
  useEffect(() => { window.scrollTo(0, 0) }, [tab, round])

  // Bouton retour d'Android.
  const back = useRef(() => {})
  back.current = () => {
    const dialog = document.querySelector<HTMLDialogElement>('dialog[open]')
    if (dialog) dialog.close(); else if (round) setRound(null); else if (tab !== 'home') setTab('home'); else void NativeApp.exitApp()
  }
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return
    const h = NativeApp.addListener('backButton', () => back.current())
    return () => { void h.then((x) => x.remove()) }
  }, [])

  const start = (set: QuizSet, mode: Mode, count: number, only?: Species[]) => {
    setLaunch(null)
    if (only) { setRound({ set, mode, questions: only, key: Date.now() }); return }
    const pool = mode === 'evo' ? set.pool.filter((s) => hasEvoQuestion(s, set.pool)) : set.pool
    const questions = pick(pool, count || pool.length, (id) => saveRef.current.mastery[id]?.l ?? 0)
    setRound({ set, mode, questions, key: Date.now() })
  }

  const startLevel = (n: number, learn = !saveRef.current.adventure[n]) => {
    const boss = isBoss(n), questions = boss ? bossTeam(zoneOf(n)) : pick(levelPool(n), 99, () => 0)
    setRound({ set: { id: 'adventure', title: '', sub: '', pool: questions }, mode: 'name', questions, key: Date.now(), level: n, learn: learn && !boss })
  }
  const win = (n: number, stars: number) => update((s) => ({ ...finishRound(s, stars > 0), adventure: stars ? { ...s.adventure, [n]: Math.max(s.adventure[n] ?? 0, stars) } : s.adventure }))
  const login = () => { setCloudMsg('Connexion…'); signIn().catch(() => setCloudMsg('La connexion Google n’a pas abouti. Réessaie.')) }

  if (round?.level && isBoss(round.level)) {
    const n = round.level
    return <Boss key={round.key} level={n} team={round.questions} save={save} onAnswer={(a) => update((s) => applyAnswer(s, a))}
      onWin={(stars) => win(n, stars)} onRetry={() => startLevel(n)} onNext={() => setRound(null)} onQuit={() => setRound(null)} />
  }
  if (round?.learn) return <Learn key={round.key} level={round.level!} species={round.questions} save={save} onQuit={() => setRound(null)}
    onReady={() => startLevel(round.level!, false)} />
  if (round?.level) {
    const n = round.level
    return <Quiz key={round.key} set={round.set} mode="name" questions={round.questions} save={save} level={n} onAnswer={(a) => update((s) => applyAnswer(s, a))}
      onDone={(percent) => win(n, levelStars(percent))} onReplay={() => startLevel(n, false)} onLearn={() => startLevel(n, true)} onNext={() => startLevel(n + 1)} onQuit={() => setRound(null)} />
  }
  if (round) return (
    <Quiz key={round.key} set={round.set} mode={round.mode} questions={round.questions} save={save} onQuit={() => setRound(null)}
      onAnswer={(a: Answer) => update((s) => applyAnswer(s, a))}
      onDone={(percent) => update((s) => {
        const k = `${round.set.id}:${round.mode}`
        return { ...finishRound(s, false), best: { ...s.best, [k]: Math.max(s.best[k] ?? 0, percent) } }
      })}
      onReplay={(only) => only ? setRound({ ...round, questions: only, key: Date.now() }) : start(round.set, round.mode, round.questions.length)} />
  )

  const lvl = levelOf(xpOf(save))
  return (
    <div className="shell">
      <header className="top">
        <button aria-label="PokéSearch, retour à l’accueil" onClick={() => { setTab('home'); window.scrollTo({ top: 0, behavior: 'smooth' }) }}><Logo /></button>
        <button className="who" onClick={() => setTab('profile')} aria-label={`Profil, niveau ${lvl.level}`}>
          <span className="coins">Niv. {lvl.level}<b>{coins(save)} pièces</b></span>
          <span className="ava"><Emblem id={save.avatar} /></span>
        </button>
      </header>
      <main>
        {updating === 'apk' && <a className="notice" href={APK_URL}>Une nouvelle version de l’appli est disponible. Touche ici pour l’installer.</a>}
        {news && <button className="notice" onClick={() => setNews('')}>Cadeau reçu : {news} !</button>}
        {tab === 'admin' && admin && player && <Admin player={player} onSent={(uid) => { if (uid === player.uid) void pushCloud(uid) }} />}
        {tab === 'home' && <Home save={save} update={update} setId={setId} onSet={(id) => { setSetId(id); setLaunch('name') }} onMode={setLaunch}
          onReview={(list) => start(SETS.find((x) => x.id === 'all')!, 'name', 0, list)} onNotebook={() => setTab('notebook')} onLevel={(n) => startLevel(n)} onRanking={() => setTab('ranking')} onSuccess={() => setTab('success')} />}
        {tab === 'success' && <Success save={save} update={update} />}
        {tab === 'ranking' && <Ranking save={save} update={update} player={player} cloudReady={cloudReady} message={cloudMsg} onSignIn={login} />}
        {tab === 'notebook' && <Notebook save={save} update={update} />}
        {tab === 'shop' && <Shop save={save} update={update} />}
        {tab === 'profile' && (
          <Profile save={save} update={update} player={player} cloudReady={cloudReady} cloudMsg={cloudMsg} onRanking={() => setTab('ranking')} onSuccess={() => setTab('success')} onShop={() => setTab('shop')} onAdmin={admin ? () => setTab('admin') : undefined}
            onSignIn={login}
            onSignOut={async () => {
              // On envoie d'abord les derniers points, puis l'appareil repart à zéro pour le joueur suivant.
              try { await sync(player!.uid, saveRef.current) } catch { setCloudMsg('Pas de réseau : déconnexion annulée pour ne pas perdre tes points.'); return }
              await signOut(); update(emptySave); setCloudMsg('')
            }} />
        )}
      </main>
      <div className="dock">
        <nav className="tabs">
          {TABS.map(([id, label, d]) => <button key={id} aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}><Icon d={d} />{label}</button>)}
        </nav>
        <button className="play" aria-label="Lancer un quiz" onClick={() => setLaunch('name')}><Icon d="M8 5l11 7-11 7z" /></button>
      </div>
      {launch && <Launcher save={save} setId={setId} mode={launch} onStart={start} onClose={() => setLaunch(null)} />}
      {cloudReady && (authKnown ? !player : !save.owner) && <Welcome message={cloudMsg} onSignIn={login} />}
      {player && !save.nick && <NickPrompt save={save} update={update} player={player} ready={save.owner === player.uid} message={cloudMsg} onRetry={() => void pushCloud(player.uid)} />}
      {player && save.owner === player.uid && save.gift.banned && <Banned message={cloudMsg} onRetry={() => void pushCloud(player.uid)} />}
      {(updating === 'downloading' || updating === 'checking') && <div className="updating" role="status"><img src="./logo.svg" alt="" /><b>{updating === 'checking' ? 'Recherche de mise à jour…' : 'Installation de la mise à jour…'}</b></div>}
    </div>
  )
}
