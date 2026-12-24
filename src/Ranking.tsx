import { useEffect, useState } from 'react'
import { NickTaken, publish, ranking, type Player, type Rank, type RankKey } from './cloud'
import { cleanNick, type Save } from './save'
import { Emblem } from './Emblem'
import { Buddy } from './QuizScreen'

const KEYS: [RankKey, string, (r: Rank) => string][] = [
  ['known', 'Appris', (r) => `${r.known} Pokémon`], ['rate', 'Réussite', (r) => `${r.rate} %`], ['badges', 'Badges', (r) => `${r.badges} / 14`],
]
interface Props { save: Save; update: (fn: (s: Save) => Save) => void; player: Player | null; cloudReady: boolean; message: string; onSignIn: () => void }
export function Ranking({ save, update, player, cloudReady, message, onSignIn }: Props) {
  const [key, setKey] = useState<RankKey>('known')
  const [rows, setRows] = useState<Rank[] | 'load' | 'error'>('load')
  const [turn, setTurn] = useState(0)
  useEffect(() => {
    if (!player) return
    let live = true
    setRows('load')
    ranking(key).then((r) => { if (live) setRows(r) }).catch(() => { if (live) setRows('error') })
    return () => { live = false }
  }, [key, player, turn])

  const show = KEYS.find(([k]) => k === key)![2]
  return (
    <>
      <div className="banner"><div><h1>Classement</h1><p>Tous les joueurs</p></div><Buddy id={6} /></div>
      {!player ? <>
        <p className="soft">Connecte-toi pour voir le classement et y entrer.</p>
        <button className="primary" disabled={!cloudReady} onClick={onSignIn}>Continuer avec Google</button><p className="msg" role="status">{message}</p>
      </> : <>
        <NickForm save={save} update={update} player={player} onDone={() => setTurn((t) => t + 1)} />
        <div className="seg" role="group" aria-label="Trier par">{KEYS.map(([k, label]) => <button key={k} aria-pressed={key === k} onClick={() => setKey(k)}>{label}</button>)}</div>
        {key === 'rate' && <p className="soft">À partir de 50 réponses.</p>}
        {rows === 'load' ? <p className="soft">Chargement…</p> : rows === 'error' ? <button className="ghost" onClick={() => setTurn(turn + 1)}>Classement indisponible, réessayer</button>
          : !rows.length ? <p className="soft">Personne pour l’instant. Sois le premier !</p>
          : <ol className="ranks">{rows.map((r, i) => <li key={r.uid} className={r.uid === player.uid ? 'mine' : ''}><b>{i + 1}</b><span className="ava"><Emblem id={r.avatar} /></span><strong>{r.name}</strong><span>{show(r)}</span></li>)}</ol>}
      </>}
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
