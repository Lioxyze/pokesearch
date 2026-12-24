import { useCallback, useEffect, useState } from 'react'
import { dropDuel, myDuels, playersByUid, type Duel, type Rank } from './cloud'
import { Emblem } from './Emblem'

/** Défis reçus et envoyés. */
export function Duels({ uid, onPlay }: { uid: string; onPlay: (d: Duel) => void }) {
  const [list, setList] = useState<Duel[] | 'load' | 'error'>('load')
  const [who, setWho] = useState<Map<string, Rank>>(new Map())
  const load = useCallback(async () => {
    setList('load')
    try {
      const all = (await myDuels(uid)).slice(0, 40)
      const names = await playersByUid([...new Set(all.map((d) => (d.from === uid ? d.to : d.from)))])
      setWho(new Map(names.map((r) => [r.uid, r]))); setList(all)
    } catch { setList('error') }
  }, [uid])
  useEffect(() => { void load() }, [load])
  if (list === 'load') return <p className="soft">Chargement…</p>
  if (list === 'error') return <button className="ghost" onClick={() => void load()}>Défis indisponibles, réessayer</button>
  if (!list.length) return <p className="soft">Aucun défi. Ouvre le profil d’un joueur et touche « Défier » : 10 noms, les mêmes pour vous deux.</p>
  const drop = (d: Duel) => dropDuel(d.id).then(() => setList((l) => (Array.isArray(l) ? l.filter((x) => x.id !== d.id) : l))).catch(() => {})
  return (
    <ul className="ranks duels">{list.map((d) => {
      const sent = d.from === uid, foe = who.get(sent ? d.to : d.from), me = sent ? d.a : d.b, his = sent ? d.b : d.a, open = d.b < 0
      const state = open ? (sent ? `Ton score : ${me} %. Il n’a pas encore joué.` : 'Te défie !') : `${me > his ? 'Gagné' : me < his ? 'Perdu' : 'Égalité'} · ${me} % contre ${his} %`
      return (
        <li key={d.id} className={!open && me > his ? 'won' : ''}><span className="ava"><Emblem id={foe?.avatar ?? 'a-smile'} /></span><div><strong>{foe?.name ?? 'Joueur parti'}</strong><small>{state}</small></div>
          {open && !sent && <button className="primary" onClick={() => onPlay(d)}>Jouer</button>}
          <button className="x" aria-label={open && !sent ? 'Refuser le défi' : 'Retirer le défi'} onClick={() => void drop(d)}>×</button></li>
      )
    })}</ul>
  )
}
