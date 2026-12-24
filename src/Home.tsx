import { useEffect, useMemo, useRef, useState } from 'react'
import { BY_ID, SETS, TYPES, artUrl, type QuizSet, type Species } from './data'
import type { Save } from './save'
import { Buddy, Card, Pic, type Mode } from './QuizScreen'
import { Sheet } from './Pages'
import { Daily, Quests } from './Success'
import { canClaim, type Won } from './achievements'
import { mysteryMon, mysteryReady, nextTime } from './mystery'
import { canNotify, notifyChoice, setNotify } from './notify'
import { dueNames } from './quiz'
import { AdventureMap } from './AdventureView'

// Trois vedettes et une couleur par affiche
const POSTERS: Record<string, [string, number[]]> = {
  g1: ['#7ee0cf', [1, 4, 7]], new: ['#b9a5ff', [906, 909, 912]], g2: ['#ff9ebb', [152, 155, 158]], g3: ['#f2d36e', [252, 255, 258]],
  g4: ['#8fb4f2', [387, 390, 393]], g5: ['#ff9d8a', [495, 498, 501]], g6: ['#94d6a0', [650, 653, 656]], g7: ['#7ee0cf', [722, 725, 728]],
  g8: ['#ff9ebb', [810, 813, 816]], all: ['#b9a5ff', [25, 133, 150]],
}
const SHORT: Record<string, string> = { g1: 'Kanto', g2: 'Johto', g3: 'Hoenn', g4: 'Sinnoh', g5: 'Unys', g6: 'Kalos', g7: 'Alola', g8: 'Galar', new: 'Paldea', all: 'Tous' }
const level = (save: Save, id: number) => save.mastery[id]?.l ?? 0
const known = (save: Save, s: QuizSet) => s.pool.filter((p) => level(save, p.id) >= 4).length

interface HomeProps { save: Save; update: (fn: (s: Save) => Save) => void; setId: string; onSet: (id: string) => void; onMode: (m: Mode) => void; onReview: (list: Species[]) => void; onNotebook: () => void; onLevel: (n: number) => void; onRanking: () => void; onSuccess: () => void; onMystery: () => void; onWon: (w: Won[]) => void }
export function Home({ save, update, setId, onSet, onMode, onReview, onNotebook, onLevel, onRanking, onSuccess, onMystery, onWon }: HomeProps) {
  const set = SETS.find((s) => s.id === setId)!
  const row = useRef<HTMLDivElement>(null)
  const [center, setCenter] = useState(0)
  const [open, setOpen] = useState<Species | null>(null)
  // Cartes du jour : les moins maîtrisées de la sélection, dans un ordre qui change chaque jour.
  const cards = useMemo(() => {
    const day = Math.floor(Date.now() / 864e5)
    return [...set.pool].sort((a, b) => level(save, a.id) - level(save, b.id) || ((a.id * 7919 + day * 104729) % 1009) - ((b.id * 7919 + day * 104729) % 1009)).slice(0, 9)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [setId])
  useEffect(() => {
    const el = row.current!, mid = 4
    el.scrollLeft = (el.children[mid] as HTMLElement).offsetLeft - (el.clientWidth - (el.children[mid] as HTMLElement).clientWidth) / 2
    setCenter(mid)
  }, [setId])
  const onScroll = () => {
    const el = row.current!, x = el.scrollLeft + el.clientWidth / 2
    const d = [...el.children].map((c) => Math.abs((c as HTMLElement).offsetLeft + (c as HTMLElement).clientWidth / 2 - x))
    setCenter(d.indexOf(Math.min(...d)))
  }
  const star = cards[center]
  const due = dueNames(save.mastery), ready = mysteryReady(save)
  const [ask, setAsk] = useState(canNotify && notifyChoice() === null)
  return (
    <>
      {canClaim(save) && <Daily save={save} update={update} onWon={onWon} />}
      <button className="banner mystery" disabled={!ready} onClick={onMystery}><span><b>Pokémon mystère</b>{ready ? 'Devine-le : jusqu’à 45 pièces' : `Le prochain arrive à ${nextTime(save)}`}</span><span className={ready ? 'who-is' : 'who-is off'}><Buddy id={mysteryMon(save).id} /></span></button>
      {ask && <div className="confirm"><b>Te prévenir quand il arrive ?</b><p>Quelques notifications par jour, à des heures surprises, jamais la nuit. En passant par elle, le bonus est doublé.</p><div className="pair"><button className="ghost" onClick={() => { void setNotify(false, save.mystery); setAsk(false) }}>Non merci</button><button className="primary" onClick={() => { void setNotify(true, save.mystery).catch(() => {}); setAsk(false) }}>Oui</button></div></div>}
      <div className="glow" style={{ background: `radial-gradient(closest-side, ${TYPES[star.types[0]][1]}, transparent)` }} />
      <section className="score"><p>{set.title}</p><h1>{known(save, set)}<small> / {set.pool.length}</small></h1><p>appris</p></section>
      <div className="carousel" ref={row} onScroll={onScroll}>
        {cards.map((s, i) => (
          <button key={s.id} className={i === center ? 'on' : ''} onClick={() => setOpen(s)} aria-label={`Voir ${s[save.lang]}`}>
            <Card save={save} species={s} shine={i === center}><Pic src={artUrl(s.id)} alt="" /></Card>
          </button>
        ))}
      </div>
      <div className="star"><b>{star[save.lang]}</b></div>
      <div className="actions">
        <button onClick={() => onMode('name')}><i style={{ background: '#b9a5ff' }}><Buddy id={25} /></i>Noms</button>
        <button onClick={() => onMode('evo')}><i style={{ background: '#ff9ebb' }}><Buddy id={133} /></i>Évolutions</button>
        <button disabled={!due.length} onClick={() => onReview(due.slice(0, 20).map((id) => BY_ID.get(id)!))}><i style={{ background: '#f2d36e' }}><Buddy id={54} />{due.length > 0 && <em>{due.length > 99 ? '99+' : due.length}</em>}</i>À revoir</button>
        <button onClick={onNotebook}><i style={{ background: '#8fb4f2' }}><Buddy id={151} /></i>Mes cartes</button>
      </div>
      <section className="quests"><h2>Missions du jour</h2><Quests save={save} /></section>
      <button className="ghost" onClick={onSuccess}>Toutes les missions</button>
      <AdventureMap save={save} onLevel={onLevel} />
      <button className="banner" onClick={onRanking}><span><b>Classement</b>Tous les joueurs</span><Buddy id={6} /></button>
      <h2>Régions</h2>
      <div className="posters">
        {SETS.map((s) => {
          const [color, ids] = POSTERS[s.id], k = known(save, s)
          return (
            <button key={s.id} style={{ background: color }} onClick={() => onSet(s.id)}>
              <span className="trio">{ids.map((id) => <Pic key={id} src={artUrl(id)} alt="" />)}</span>
              <b>{SHORT[s.id]}</b><span>{k} / {s.pool.length}</span>
              <i className="bar"><i style={{ width: `${(100 * k) / s.pool.length}%` }} /></i>
            </button>
          )
        })}
      </div>
      {open && <Sheet species={open} save={save} update={update} onPick={setOpen} onClose={() => setOpen(null)} />}
    </>
  )
}

interface LauncherProps { save: Save; setId: string; mode: Mode; onStart: (s: QuizSet, m: Mode, n: number) => void; onClose: () => void }
export function Launcher({ save, setId, mode: first, onStart, onClose }: LauncherProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const [id, pickId] = useState(setId)
  const [mode, setMode] = useState(first)
  const [count, setCount] = useState(10)
  useEffect(() => { ref.current?.showModal() }, [])
  const set = SETS.find((s) => s.id === id)!
  const best = save.best[`${id}:${mode}`]
  return (
    <dialog ref={ref} className="bottom" onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current.close() }}>
      <div className="sheet launcher">
        <div className="pickset" role="group" aria-label="Région">
          {SETS.map((s) => <button key={s.id} aria-pressed={id === s.id} onClick={() => pickId(s.id)}><i style={{ background: POSTERS[s.id][0] }}><Buddy id={POSTERS[s.id][1][0]} /></i>{SHORT[s.id]}</button>)}
        </div>
        <div className="kinds" role="group" aria-label="Type de quiz">
          <button aria-pressed={mode === 'name'} onClick={() => setMode('name')}><Buddy id={25} />Noms</button>
          <button aria-pressed={mode === 'evo'} onClick={() => setMode('evo')}><span><Buddy id={129} /><Buddy id={130} /></span>Évolutions</button>
          <button aria-pressed={mode === 'shadow'} onClick={() => setMode('shadow')}><span className="who-is"><Buddy id={94} /></span>Silhouettes</button>
          <button aria-pressed={mode === 'rush'} onClick={() => setMode('rush')}><Buddy id={135} />60 secondes</button>
        </div>
        {mode !== 'rush' && <div className="seg" role="group" aria-label="Nombre de questions">
          {[10, 20, 0].map((n) => <button key={n} aria-pressed={count === n} onClick={() => setCount(n)}>{n || 'Toutes'}</button>)}
        </div>}
        {best !== undefined && <p>Record : {best}{mode === 'rush' ? ' noms' : ' %'}</p>}
        <button className="primary" onClick={() => onStart(set, mode, count)}>C’est parti</button>
      </div>
    </dialog>
  )
}
