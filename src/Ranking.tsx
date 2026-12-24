import { useEffect, useState } from 'react'
import { NickTaken, playersByUid, publish, ranking, searchPlayers, type Duel, type Player, type Rank, type RankKey } from './cloud'
import { cleanNick, type Save } from './save'
import { Duels } from './Duels'
import { Emblem } from './Emblem'
import { PlayerSheet } from './PlayerCard'
import { Buddy } from './QuizScreen'

const KEYS: [RankKey, string, (r: Rank) => string][] = [
  ['known', 'Appris', (r) => `${r.known} Pokémon`], ['rate', 'Réussite', (r) => `${r.rate} %`], ['badges', 'Badges', (r) => `${r.badges} / 14`], ['ach', 'Succès', (r) => `${r.ach ?? 0} succès`],
]
const MAX_FRIENDS = 50
interface Props { save: Save; update: (fn: (s: Save) => Save) => void; player: Player | null; cloudReady: boolean; message: string; onSignIn: () => void }
export type Scope = 'all' | 'friends' | 'duels'
interface RankingProps extends Props { scope: Scope; setScope: (s: Scope) => void; onDuel: (uid: string) => void; onPlayDuel: (d: Duel) => void }
export function Ranking({ save, update, player, cloudReady, message, onSignIn, scope, setScope, onDuel, onPlayDuel }: RankingProps) {
  const [key, setKey] = useState<RankKey>('known')
  const [rows, setRows] = useState<Rank[] | 'load' | 'error'>('load')
  const [turn, setTurn] = useState(0)
  const [q, setQ] = useState('')
  const [open, setOpen] = useState<Rank | null>(null)
  const search = q.length >= 3, friends = save.friends.join()
  useEffect(() => {
    if (!player || (scope === 'duels' && !search)) return
    let live = true
    setRows('load')
    // On attend la fin de la frappe avant de chercher.
    const t = setTimeout(() => {
      const mates = () => playersByUid([player.uid, ...(friends ? friends.split(',') : [])]).then((l) => l.sort((a, b) => (b[key] ?? 0) - (a[key] ?? 0)))
      ;(search ? searchPlayers(q) : scope === 'friends' ? mates() : ranking(key)).then((r) => { if (live) setRows(r) }).catch(() => { if (live) setRows('error') })
    }, search ? 400 : 0)
    return () => { live = false; clearTimeout(t) }
  }, [key, player, turn, scope, friends, q, search])

  const show = KEYS.find(([k]) => k === key)![2]
  const isFriend = open !== null && save.friends.includes(open.uid)
  const toggle = (uid: string) => update((s) => ({ ...s, lookAt: Date.now(), friends: s.friends.includes(uid) ? s.friends.filter((x) => x !== uid) : [...s.friends, uid].slice(0, MAX_FRIENDS) }))
  return (
    <>
      <div className="banner"><div><h1>Classement</h1><p>{scope === 'friends' ? 'Mes amis' : scope === 'duels' ? 'Mes défis' : 'Tous les joueurs'}</p></div><Buddy id={6} /></div>
      {!player ? <>
        <p className="soft">Connecte-toi pour voir le classement et y entrer.</p>
        <button className="primary" disabled={!cloudReady} onClick={onSignIn}>Continuer avec Google</button><p className="msg" role="status">{message}</p>
      </> : <>
        <input type="search" value={q} onChange={(e) => setQ(cleanNick(e.target.value))} placeholder="Chercher un pseudo" aria-label="Chercher un pseudo" autoComplete="off" autoCapitalize="off" spellCheck={false} />
        {!search && <>
          <div className="seg" role="group" aria-label="Joueurs affichés"><button aria-pressed={scope === 'all'} onClick={() => setScope('all')}>Tous</button><button aria-pressed={scope === 'friends'} onClick={() => setScope('friends')}>Amis</button><button aria-pressed={scope === 'duels'} onClick={() => setScope('duels')}>Défis</button></div>
          {scope !== 'duels' && <div className="seg keys" role="group" aria-label="Trier par">{KEYS.map(([k, label]) => <button key={k} aria-pressed={key === k} onClick={() => setKey(k)}>{label}</button>)}</div>}
          {scope !== 'duels' && key === 'rate' && <p className="soft">À partir de 50 réponses.</p>}
          {scope === 'friends' && !save.friends.length && <p className="soft">Cherche le pseudo d’un pote, ouvre son profil et ajoute-le.</p>}
        </>}
        {scope === 'duels' && !search ? <Duels uid={player.uid} onPlay={onPlayDuel} /> : rows === 'load' ? <p className="soft">Chargement…</p> : rows === 'error' ? <button className="ghost" onClick={() => setTurn(turn + 1)}>Classement indisponible, réessayer</button>
          : !rows.length ? <p className="soft">{search ? 'Aucun joueur avec ce pseudo.' : 'Personne pour l’instant. Sois le premier !'}</p>
          : <ol className={search ? 'ranks open plain' : 'ranks open'}>{rows.map((r, i) => <li key={r.uid} className={r.uid === player.uid ? 'mine' : ''}><button onClick={() => setOpen(r)}>{!search && <b>{i + 1}</b>}<span className="ava"><Emblem id={r.avatar} /></span><strong>{r.name}</strong><span>{show(r)}</span></button></li>)}</ol>}
      </>}
      {open && <PlayerSheet who={open} onClose={() => setOpen(null)}>
        {open.uid !== player?.uid && <button className="primary" onClick={() => onDuel(open.uid)}>Défier sur 10 noms</button>}
        {open.uid !== player?.uid && <button className="ghost" disabled={!isFriend && save.friends.length >= MAX_FRIENDS} onClick={() => toggle(open.uid)}>{isFriend ? 'Retirer de mes amis' : 'Ajouter en ami'}</button>}
      </PlayerSheet>}
    </>
  )
}

/** Choix du pseudo : unique entre tous les joueurs. */
export function NickForm({ save, update, player, onDone }: { save: Save; update: Props['update']; player: Player; onDone?: () => void }) {
  const [draft, setDraft] = useState(save.nick)
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const set = async (nick: string) => {
    setBusy(true); setMsg('')
    try {
      await publish(player.uid, { ...save, nick })
      update((s) => ({ ...s, nick, lookAt: Date.now() }))
      setDraft(nick); setMsg('C’est ton pseudo !'); onDone?.()
    } catch (e) { setMsg(e instanceof NickTaken ? 'Ce pseudo est déjà pris.' : 'Impossible pour le moment, réessaie.') }
    setBusy(false)
  }
  return (
    <>
      <form className="nick" onSubmit={(e) => { e.preventDefault(); if (draft.length >= 3 && !busy) void set(draft) }}>
        <input value={draft} onChange={(e) => { setDraft(cleanNick(e.target.value)); setMsg('') }} placeholder="Ton pseudo" aria-label="Pseudo" autoComplete="off" autoCapitalize="off" spellCheck={false} />
        <button className="primary" disabled={busy || draft.length < 3 || draft === save.nick}>Valider</button>
      </form>
      <p className="msg" role="status">{msg || (save.nick ? '' : '3 à 16 lettres ou chiffres. Les autres joueurs verront ton pseudo et tes scores.')}</p>
    </>
  )
}
