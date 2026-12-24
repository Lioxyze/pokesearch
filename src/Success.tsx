import { useState } from 'react'
import { ACHIEVEMENTS, DAILY, canClaim, claimDaily, current, facts, questsOf, streakNow, type Period, type Won } from './achievements'
import { Buddy } from './QuizScreen'
import type { Save } from './save'

type Update = (fn: (s: Save) => Save) => void
const Bar = ({ value, goal }: { value: number; goal: number }) => <i className="bar"><i style={{ width: `${Math.min(100, (100 * value) / goal)}%` }} /></i>

export function Quests({ save, period = 'day' }: { save: Save; period?: Period }) {
  const c = current(save, period)
  return <ul className="tasks">{questsOf(period).map((q) => {
    const done = c.done.includes(q.id), v = done ? q.goal : Math.min(q.goal, q.value(c))
    return <li key={q.id} className={done ? 'done' : ''}><Buddy id={q.mon} /><div><b>{q.text}</b><Bar value={v} goal={q.goal} /></div><span>{done ? 'Fait' : <>{q.goal > 1 && <>{v} / {q.goal}<br /></>}+{q.reward}</>}</span></li>
  })}</ul>
}

/** Récompense de connexion : sept cases à récupérer, une par jour. */
export function Daily({ save, update, onWon }: { save: Save; update: Update; onWon: (w: Won[]) => void }) {
  const ready = canClaim(save), n = save.daily.n % 7, got = !ready && n === 0 && save.daily.n > 0 ? 7 : n
  return (
    <section className="daily">
      <h2>Cadeau du jour</h2>
      <ol>{DAILY.map((r, i) => <li key={i} className={i < got ? 'got' : ready && i === n ? 'now' : ''}><small>Jour {i + 1}</small><b>{r}</b></li>)}</ol>
      <button className="primary" disabled={!ready} onClick={() => { update((s) => claimDaily(s)); onWon([{ name: 'Cadeau du jour', reward: DAILY[n], mon: 113 }]) }}>{ready ? `Récupérer ${DAILY[n]} pièces` : 'Reviens demain'}</button>
    </section>
  )
}

const VIEWS: [Period | 'all', string][] = [['day', 'Jour'], ['week', 'Semaine'], ['month', 'Mois'], ['all', 'Succès']]
export function Missions({ save, update, onWon }: { save: Save; update: Update; onWon: (w: Won[]) => void }) {
  const [view, setView] = useState<Period | 'all'>('day')
  const streak = streakNow(save)
  return (
    <>
      <div className="banner"><div><h1>Missions</h1><p>{streak ? `Série : ${streak} jour${streak > 1 ? 's' : ''}` : 'Joue pour lancer ta série'}</p></div><Buddy id={6} /></div>
      <div className="seg keys" role="group" aria-label="Afficher">{VIEWS.map(([id, label]) => <button key={id} aria-pressed={view === id} onClick={() => setView(id)}>{label}</button>)}</div>
      {view === 'all' ? <Success save={save} update={update} /> : <>
        {view === 'day' && <Daily save={save} update={update} onWon={onWon} />}
        <h2>{view === 'day' ? 'Missions du jour' : view === 'week' ? 'Missions de la semaine' : 'Missions du mois'}</h2>
        <Quests save={save} period={view} />
        {view !== 'day' && <p className="soft">{view === 'week' ? 'Nouvelles missions chaque lundi.' : 'Nouvelles missions le 1er du mois.'}</p>}
      </>}
    </>
  )
}

function Success({ save, update }: { save: Save; update: Update }) {
  const [view, setView] = useState<'todo' | 'done'>('todo')
  const f = facts(save)
  const list = ACHIEVEMENTS.filter((a) => save.done.includes(a.id) === (view === 'done'))
    .map((a) => ({ a, part: Math.min(1, a.value(f) / a.goal) })).sort((x, y) => y.part - x.part)
  const toggle = (id: string) => update((s) => ({ ...s, lookAt: Date.now(), show: s.show.includes(id) ? s.show.filter((x) => x !== id) : [...s.show, id].slice(-3) }))
  return (
    <>
      <h2>Succès <small className="soft">{save.done.length} / {ACHIEVEMENTS.length}</small></h2>
      <div className="seg" role="group" aria-label="Afficher"><button aria-pressed={view === 'todo'} onClick={() => setView('todo')}>À gagner</button><button aria-pressed={view === 'done'} onClick={() => setView('done')}>Gagnés</button></div>
      {view === 'done' && <p className="soft">Touche un succès pour le mettre sur ton profil (3 au plus).</p>}
      {!list.length && <p className="soft">{view === 'done' ? 'Rien pour l’instant. Joue un quiz !' : 'Tu as tout gagné !'}</p>}
      <ul className="tasks">{list.map(({ a }) => view === 'done'
        ? <li key={a.id} className={save.show.includes(a.id) ? 'done' : ''}><button aria-pressed={save.show.includes(a.id)} onClick={() => toggle(a.id)}><Buddy id={a.mon} /><div><b>{a.name}</b><small>{a.text}</small></div><span>{save.show.includes(a.id) ? 'Affiché' : 'Afficher'}</span></button></li>
        : <li key={a.id} className="locked"><Buddy id={a.mon} /><div><b>{a.name}</b><small>{a.text}</small><Bar value={a.value(f)} goal={a.goal} /></div><span>{Math.min(a.goal, a.value(f))} / {a.goal}<br />+{a.reward}</span></li>)}</ul>
    </>
  )
}
