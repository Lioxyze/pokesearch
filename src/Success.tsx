import { useState } from 'react'
import { ACHIEVEMENTS, dayKey, facts, questsOf, streakNow, today } from './achievements'
import { Buddy } from './QuizScreen'
import type { Save } from './save'

const Bar = ({ value, goal }: { value: number; goal: number }) => <i className="bar"><i style={{ width: `${Math.min(100, (100 * value) / goal)}%` }} /></i>

export function Quests({ save }: { save: Save }) {
  const day = today(save), streak = streakNow(save)
  return (
    <section className="quests">
      <h2>Quêtes du jour {streak > 0 && <small className="soft">Série : {streak} jour{streak > 1 ? 's' : ''}</small>}</h2>
      <ul className="tasks">{questsOf(dayKey(Date.now())).map((q) => {
        const done = day.done.includes(q.id), v = Math.min(q.goal, q.value(day))
        return <li key={q.id} className={done ? 'done' : ''}><Buddy id={q.mon} /><div><b>{q.text}</b><Bar value={done ? q.goal : v} goal={q.goal} /></div><span>{done ? 'Fait' : `+${q.reward}`}</span></li>
      })}</ul>
    </section>
  )
}

export function Success({ save, update }: { save: Save; update: (fn: (s: Save) => Save) => void }) {
  const [view, setView] = useState<'todo' | 'done'>('todo')
  const f = facts(save)
  const list = ACHIEVEMENTS.filter((a) => save.done.includes(a.id) === (view === 'done'))
    .map((a) => ({ a, part: Math.min(1, a.value(f) / a.goal) })).sort((x, y) => y.part - x.part)
  const toggle = (id: string) => update((s) => ({ ...s, lookAt: Date.now(), show: s.show.includes(id) ? s.show.filter((x) => x !== id) : [...s.show, id].slice(-3) }))
  return (
    <>
      <div className="banner"><div><h1>Succès</h1><p>{save.done.length} / {ACHIEVEMENTS.length}</p></div><Buddy id={6} /></div>
      <Quests save={save} />
      <h2>Succès</h2>
      <div className="seg" role="group" aria-label="Afficher"><button aria-pressed={view === 'todo'} onClick={() => setView('todo')}>À gagner</button><button aria-pressed={view === 'done'} onClick={() => setView('done')}>Gagnés</button></div>
      {view === 'done' && <p className="soft">Touche un succès pour le mettre sur ton profil (3 au plus).</p>}
      {!list.length && <p className="soft">{view === 'done' ? 'Rien pour l’instant. Joue un quiz !' : 'Tu as tout gagné !'}</p>}
      <ul className="tasks">{list.map(({ a }) => view === 'done'
        ? <li key={a.id} className={save.show.includes(a.id) ? 'done' : ''}><button aria-pressed={save.show.includes(a.id)} onClick={() => toggle(a.id)}><Buddy id={a.mon} /><div><b>{a.name}</b><small>{a.text}</small></div><span>{save.show.includes(a.id) ? 'Affiché' : 'Afficher'}</span></button></li>
        : <li key={a.id} className="locked"><Buddy id={a.mon} /><div><b>{a.name}</b><small>{a.text}</small><Bar value={a.value(f)} goal={a.goal} /></div><span>{Math.min(a.goal, a.value(f))} / {a.goal}<br />+{a.reward}</span></li>)}</ul>
    </>
  )
}
