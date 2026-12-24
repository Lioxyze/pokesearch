import { useMemo, useRef, useState } from 'react'
import { TYPES, artUrl, thumbUrl, type QuizSet, type Species } from './data'
import { check, evoQuestion, hintOrder, nameScore, slots, startingHints } from './quiz'
import type { Answer, Save } from './save'
import { isBoss, levelStars } from './adventure'
import { Stars } from './AdventureView'
import { Burst } from './Fx'

export type Mode = 'name' | 'evo' | 'shadow' | 'rush'
interface Props {
  set: QuizSet; mode: Mode; questions: Species[]; save: Save
  onAnswer: (a: Answer) => void; onDone: (percent: number) => void
  onQuit: () => void; onReplay: (only?: Species[]) => void
  duel?: boolean; level?: number; onNext?: () => void; onLearn?: () => void
}

export function Quiz({ set, mode, questions, save, onAnswer, onDone, onQuit, onReplay, duel, level, onNext, onLearn }: Props) {
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState<Answer[]>([])
  const total = answers.reduce((n, a) => n + a.points, 0)
  const percent = Math.round(total / questions.length)
  const answered = answers.length > index

  const answer = (a: Answer) => {
    if (answered) return
    const all = [...answers, a]
    setAnswers(all)
    onAnswer(a)
    if (all.length === questions.length) onDone(Math.round(all.reduce((n, x) => n + x.points, 0) / questions.length))
  }

  if (index >= questions.length && level) {
    const stars = levelStars(percent)
    return (
      <div className="shell quiz"><main className="result">
        <div className="party">{(stars ? [25, 149, 151] : [54]).map((id) => <Buddy key={id} id={id} />)}</div>
        <h1>{stars ? `Niveau ${level} réussi !` : 'Encore un essai ?'}</h1>
        <Stars n={stars} />
        <p className="gains"><span>{percent} %</span><span>+{answers.reduce((n, a) => n + Math.round(a.points / 5), 0)} XP</span><span>+{answers.reduce((n, a) => n + Math.round(a.points / 20), 0)} pièces</span></p>
        {!stars && <p className="soft">Il faut 50 % pour passer.</p>}
        {stars > 0 && <button className="primary" onClick={onNext}>{isBoss(level + 1) ? 'Défier l’arène' : 'Niveau suivant'}</button>}
        <button className={stars ? 'ghost' : 'primary'} onClick={() => onReplay()}>Rejouer</button>
        <button className="ghost" onClick={onLearn}>Revoir les cartes</button>
        <button className="ghost" onClick={onQuit}>Retour à la carte</button>
      </main></div>
    )
  }

  if (index >= questions.length) {
    const missed = questions.filter((_, i) => !answers[i].clean)
    return (
      <div className="shell quiz">
        <main className="result">
          <div className="party">{(percent >= 90 ? [25, 149, 151] : percent >= 60 ? [1, 4, 7] : [54, 79, 143]).map((id) => <Buddy key={id} id={id} />)}</div>
          <h1>{percent >= 90 ? 'Presque par cœur !' : percent >= 60 ? 'Ça rentre bien.' : 'On les revoit ?'}</h1>
          <p className="big">{percent}&nbsp;%</p>
          <p className="gains"><span>{answers.filter((a) => a.points > 0).length} / {questions.length}</span><span>+{answers.reduce((n, a) => n + Math.round(a.points / 5), 0)} XP</span><span>+{answers.reduce((n, a) => n + Math.round(a.points / 20), 0)} pièces</span></p>
          {duel ? <button className="primary" onClick={onQuit}>Voir les défis</button> : <>
          {missed.length > 0 && <>
            <h2>À revoir</h2>
            <ul className="missed">{missed.map((s) => <li key={s.id} style={typeColor(s)}><Pic src={thumbUrl(s.id)} alt="" /><span>{s[save.lang]}</span></li>)}</ul>
            <button className="primary" onClick={() => onReplay(missed)}>Rejouer ceux-là</button>
          </>}
          <button className={missed.length ? 'ghost' : 'primary'} onClick={() => onReplay()}>Nouveau quiz</button>
          <button className="ghost" onClick={onQuit}>Retour</button></>}
        </main>
      </div>
    )
  }

  const props = { subject: questions[index], pool: set.pool, save, last: answers[index], answer, next: () => setIndex(index + 1) }
  return (
    <div className="shell quiz">
      <header className="top">
        <button className="ghost small" onClick={onQuit}>Quitter</button>
        <span>{level ? `Niveau ${level} · ` : ''}{index + 1} / {questions.length}</span><b>{total} pts</b>
      </header>
      <i className="bar"><i style={{ width: `${(100 * answers.length) / questions.length}%` }} /></i>
      <main className={mode === 'shadow' && !answered ? 'silhouette' : ''}>{mode === 'evo' ? <EvoQuestionView key={index} {...props} /> : <NameQuestion key={index} {...props} />}</main>
    </div>
  )
}

interface QProps { subject: Species; pool: Species[]; save: Save; last?: Answer; answer: (a: Answer) => void; next: () => void; onMiss?: () => void }

// Anti-triche : une réponse compte seulement si elle vient d'un vrai geste, à une vitesse humaine.
export const isHuman = (e: Event, shownAt: number, min: number) => e.isTrusted && !navigator.webdriver && performance.now() - shownAt > min

export function NameQuestion({ subject, save, last, answer, next, onMiss }: QProps) {
  const name = subject[save.lang]
  const order = useMemo(() => hintOrder(name), [name])
  const start = startingHints(order.length)
  const [revealed, setRevealed] = useState(start)
  const [guess, setGuess] = useState('')
  const [msg, setMsg] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const shownAt = useRef(performance.now())
  const typed = useRef(true)

  const submit = () => {
    if (!guess.trim()) return
    if (!typed.current) { typed.current = true; setGuess(''); setMsg('Trop rapide ! Écris le nom toi-même.'); return }
    const v = check(guess, name)
    if (v === 'ok') return answer({ id: subject.id, points: nameScore(order.length, revealed), clean: revealed === start })
    if (v !== 'close') onMiss?.()
    setMsg(v === 'close' ? 'Presque ! Vérifie l’orthographe.' : 'Raté, essaie encore.')
    input.current?.select()
  }
  const hint = () => {
    const r = revealed + 1
    setRevealed(r); setMsg(''); onMiss?.()
    if (r >= order.length) answer({ id: subject.id, points: 0, clean: false })
    else input.current?.focus()
  }
  const word = slots(name, order, last ? order.length : revealed)
  return (
    <>
      <Card save={save} species={subject} hidden={!last} shine={!!last?.points}><Pic src={artUrl(subject.id)} alt={last ? name : 'Pokémon à deviner'} /></Card>
      <p className={`word ${last ? (last.points ? 'good' : 'bad') : ''}`} style={{ '--n': word.length } as React.CSSProperties}
        aria-label={word.map((s) => (s.shown ? s.char : '_')).join(' ')}>
        {word.map((s, i) => <span key={i} className={s.shown ? 'on' : ''}>{s.shown ? s.char : ''}</span>)}
      </p>
      {!!last?.points && <Burst id={save.win} />}
      {last ? <Outcome last={last} next={next} text={last.points ? (onMiss ? 'K.O. !' : `Bien joué ! +${last.points}`) : 'Il reviendra bientôt.'} /> : (
        <form onSubmit={(e) => { e.preventDefault(); submit() }}>
          <input ref={input} value={guess} onChange={(e) => { typed.current = isHuman(e.nativeEvent, shownAt.current, 700); setGuess(e.target.value); setMsg('') }}
            onPaste={(e) => e.preventDefault()} onDrop={(e) => e.preventDefault()} placeholder="Son nom…" aria-label="Nom du Pokémon"
            autoComplete="off" autoCorrect="off" autoCapitalize="words" spellCheck={false} enterKeyHint="done" />
          <button className="primary" disabled={!guess.trim()}>Valider</button>
          <button type="button" className="ghost" onClick={hint}>
            {order.length - revealed <= 1 ? 'Voir la réponse' : onMiss ? '+1 lettre (1 cœur)' : `+1 lettre (${nameScore(order.length, revealed + 1)} pts)`}
          </button>
          <p className="msg" role="status">{msg}</p>
        </form>
      )}
    </>
  )
}

function EvoQuestionView({ subject, pool, save, last, answer, next }: QProps) {
  const q = useMemo(() => evoQuestion(subject, pool), [subject, pool])
  const [chosen, setChosen] = useState<number | null>(null)
  const shownAt = useRef(performance.now())
  const label = (s: Species | null) => (s ? s[save.lang] : 'Il n’évolue pas')
  const name = subject[save.lang]
  return (
    <>
      <Card save={save} species={subject} small shine={!!last?.points}><Pic src={artUrl(subject.id)} alt={name} /></Card>
      <h1 className="ask">{q.kind === 'next' ? <>En quoi évolue <em>{name}</em>&nbsp;?</> : <>Qui évolue en <em>{name}</em>&nbsp;?</>}</h1>
      <div className="choices">
        {q.choices.map((c, i) => (
          <button key={c?.id ?? 'none'} style={c ? typeColor(c) : undefined} disabled={!!last} className={last ? (c === q.answer ? 'good' : i === chosen ? 'bad' : 'dim') : ''}
            onClick={(e) => { if (!isHuman(e.nativeEvent, shownAt.current, 300)) return; setChosen(i); const ok = c === q.answer; answer({ id: subject.id, points: ok ? 100 : 0, clean: ok }) }}>
            {c ? <Pic src={artUrl(c.id)} alt="" /> : <span className="stop" aria-hidden="true">Fin</span>}
            <b>{label(c)}</b>
          </button>
        ))}
      </div>
      {!!last?.points && <Burst id={save.win} />}
      {last && <Outcome last={last} next={next} text={last.points ? 'Exact ! +100' : `La bonne réponse : ${label(q.answer)}.`} />}
    </>
  )
}

function Outcome({ last, text, next }: { last: Answer; text: string; next: () => void }) {
  return (
    <div className="outcome">
      <p className={last.points ? 'good' : 'bad'} role="status">{text}</p>
      <button className="primary" autoFocus onClick={next}>Suivant</button>
    </div>
  )
}

export const typeColor = (s: Species) => ({ '--c': TYPES[s.types[0]][1], '--c2': TYPES[s.types[1] ?? s.types[0]][1] }) as React.CSSProperties

/** Carte à collectionner : couleur du type, reflet qui suit le doigt ou la souris. */
export function Card({ save, species, small, hidden, shine, children }: { save: Save; species: Species; small?: boolean; hidden?: boolean; shine?: boolean; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const tilt = (x: number, y: number) => { ref.current?.style.setProperty('--x', String(x)); ref.current?.style.setProperty('--y', String(y)) }
  return (
    <div ref={ref} className={`card frame-${save.frame} ${small ? 'small' : ''} ${shine ? 'shine' : ''}`} style={typeColor(species)}
      onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); tilt((e.clientX - r.left) / r.width - 0.5, (e.clientY - r.top) / r.height - 0.5) }}
      onPointerLeave={() => tilt(0, 0)} onPointerCancel={() => tilt(0, 0)}>
      <div className="face">
        <p className="strip"><span>N° {hidden ? '???' : species.id}</span><span>{species.types.map((t) => TYPES[t][0]).join(' · ')}</span></p>
        <div className="art">{children}</div>
      </div>
    </div>
  )
}

/** Petit Pokémon décoratif, à la place d'une phrase ou d'une icône. */
export const Buddy = ({ id }: { id: number }) => <img className="buddy" src={artUrl(id)} alt="" loading="lazy" draggable={false} onError={(e) => { e.currentTarget.style.visibility = 'hidden' }} />

export function Pic({ src, alt }: { src: string; alt: string }) {
  const [state, setState] = useState<'load' | 'ok' | 'ko'>('load')
  const [attempt, setAttempt] = useState(0)
  if (state === 'ko') return (
    <span className="nopic" role="button" tabIndex={0} onClick={(e) => { e.stopPropagation(); setState('load'); setAttempt(attempt + 1) }}>
      Image indisponible. Vérifie ta connexion et touche ici.
    </span>
  )
  return <img key={attempt} src={src} alt={alt} loading="lazy" draggable={false} className={state} onLoad={() => setState('ok')} onError={() => setState('ko')} />
}
