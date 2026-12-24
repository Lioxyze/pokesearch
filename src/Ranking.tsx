import { useEffect, useState } from 'react'
import { publish, ranking, type Player, type Rank, type RankKey } from './cloud'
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
  const [draft, setDraft] = useState(save.nick)
  const [msg, setMsg] = useState('')
  const [turn, setTurn] = useState(0)
  useEffect(() => {
    if (!player) return
    let live = true
    setRows('load')
    ranking(key).then((r) => { if (live) setRows(r) }).catch(() => { if (live) setRows('error') })
    return () => { live = false }
  }, [key, player, turn])

  const setNick = async (nick: string) => {
    const next = { ...save, nick }
    try {
      await publish(player!.uid, next)
      update((s) => ({ ...s, nick, lookAt: Date.now() }))
      setDraft(nick); setMsg(nick ? 'Te voilà au classement !' : 'Tu n’apparais plus au classement.'); setTurn(turn + 1)
    } catch { setMsg('Pas de réseau, réessaie.') }
  }
  const clean = cleanNick(draft), show = KEYS.find(([k]) => k === key)![2]
  return (
    <>
      <div className="banner"><div><h1>Classement</h1><p>Tous les joueurs</p></div><Buddy id={6} /></div>
      {!player ? <>
        <p className="soft">Connecte-toi pour voir le classement et y entrer.</p>
        <button className="primary" disabled={!cloudReady} onClick={onSignIn}>Continuer avec Google</button><p className="msg" role="status">{message}</p>
      </> : <>
        <form className="nick" onSubmit={(e) => { e.preventDefault(); if (clean.length >= 2) void setNick(clean) }}>
          <input value={draft} maxLength={16} onChange={(e) => setDraft(e.target.value)} placeholder="Ton pseudo" aria-label="Pseudo" autoComplete="off" />
          <button className="primary" disabled={clean.length < 2 || clean === save.nick}>{save.nick ? 'Changer' : 'Participer'}</button>
        </form>
        <p className="msg" role="status">{msg || (save.nick ? '' : 'Seuls ton pseudo et tes scores seront visibles.')}</p>
        <div className="seg" role="group" aria-label="Trier par">{KEYS.map(([k, label]) => <button key={k} aria-pressed={key === k} onClick={() => setKey(k)}>{label}</button>)}</div>
        {key === 'rate' && <p className="soft">À partir de 50 réponses.</p>}
        {rows === 'load' ? <p className="soft">Chargement…</p> : rows === 'error' ? <button className="ghost" onClick={() => setTurn(turn + 1)}>Classement indisponible, réessayer</button>
          : !rows.length ? <p className="soft">Personne pour l’instant. Sois le premier !</p>
          : <ol className="ranks">{rows.map((r, i) => <li key={r.uid} className={r.uid === player.uid ? 'mine' : ''}><b>{i + 1}</b><span className="ava"><Emblem id={r.avatar} /></span><strong>{r.name}</strong><span>{show(r)}</span></li>)}</ol>}
        {save.nick && <button className="ghost" onClick={() => void setNick('')}>Ne plus apparaître</button>}
      </>}
    </>
  )
}
