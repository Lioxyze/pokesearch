import { useEffect, useMemo, useRef, useState } from 'react'
import { artUrl, thumbUrl, type Species } from './data'
import { check, hintOrder, slots } from './quiz'
import type { Answer, Save } from './save'
import { Buddy, Card, Pic, isHuman, typeColor } from './QuizScreen'

const SECONDS = 60
interface Props { questions: Species[]; save: Save; best: number; onAnswer: (a: Answer) => void; onDone: (count: number) => void; onReplay: () => void; onQuit: () => void }
/** Contre-la-montre : le plus de noms possible, la moitié des lettres données. Le champ reste affiché pour garder le clavier ouvert. */
export function Rush({ questions, save, best, onAnswer, onDone, onReplay, onQuit }: Props) {
  const [index, setIndex] = useState(0)
  const [found, setFound] = useState(0)
  const [missed, setMissed] = useState<Species[]>([])
  const [left, setLeft] = useState(SECONDS)
  const [guess, setGuess] = useState('')
  const [msg, setMsg] = useState('')
  const [record] = useState(best)
  const end = useRef(Date.now() + SECONDS * 1000), shownAt = useRef(performance.now()), typed = useRef(true), input = useRef<HTMLInputElement>(null)
  const over = left <= 0 || index >= questions.length
  const subject = questions[Math.min(index, questions.length - 1)], name = subject[save.lang]
  const order = useMemo(() => hintOrder(name), [name])
  useEffect(() => {
    if (over) return
    const t = setInterval(() => setLeft(Math.max(0, Math.ceil((end.current - Date.now()) / 1000))), 200)
    return () => clearInterval(t)
  }, [over])
  const sent = useRef(false)
  useEffect(() => { if (over && !sent.current) { sent.current = true; onDone(found) } }, [over, found, onDone])
  useEffect(() => { shownAt.current = performance.now() }, [index])

  const go = () => { setIndex(index + 1); setGuess(''); input.current?.focus() }
  const submit = () => {
    if (!guess.trim() || Date.now() > end.current) return
    if (!typed.current) { typed.current = true; setGuess(''); setMsg('Trop rapide ! Écris le nom toi-même.'); return }
    if (check(guess, name) !== 'ok') { setMsg('Pas encore…'); input.current?.select(); return }
    onAnswer({ id: subject.id, points: 60, clean: false })
    setFound(found + 1); setMsg(`Oui, ${name} !`); go()
  }
  if (over) return (
    <div className="shell quiz"><main className="result">
      <div className="party">{(found > record ? [25, 149, 151] : [58, 25, 135]).map((id) => <Buddy key={id} id={id} />)}</div>
      <h1>{found > record ? 'Nouveau record !' : 'Temps écoulé !'}</h1>
      <p className="big">{found}</p><p className="soft">nom{found > 1 ? 's' : ''} en {SECONDS} secondes · record {Math.max(found, record)}</p>
      {missed.length > 0 && <><h2>Passés</h2><ul className="missed">{missed.map((s) => <li key={s.id} style={typeColor(s)}><Pic src={thumbUrl(s.id)} alt="" /><span>{s[save.lang]}</span></li>)}</ul></>}
      <button className="primary" onClick={onReplay}>Rejouer</button><button className="ghost" onClick={onQuit}>Retour</button>
    </main></div>
  )
  const word = slots(name, order, Math.ceil(order.length / 2))
  return (
    <div className="shell quiz">
      <header className="top"><button className="ghost small" onClick={onQuit}>Quitter</button><span role="timer">{left} s</span><b>{found} trouvé{found > 1 ? 's' : ''}</b></header>
      <i className="bar"><i style={{ width: `${(100 * left) / SECONDS}%` }} /></i>
      <main>
        <Card save={save} species={subject} small hidden><Pic key={subject.id} src={artUrl(subject.id)} alt="Pokémon à deviner" /></Card>
        <p className="word" style={{ '--n': word.length } as React.CSSProperties} aria-label={word.map((s) => (s.shown ? s.char : '_')).join(' ')}>{word.map((s, i) => <span key={i} className={s.shown ? 'on' : ''}>{s.shown ? s.char : ''}</span>)}</p>
        <form onSubmit={(e) => { e.preventDefault(); submit() }}>
          <input ref={input} autoFocus value={guess} onChange={(e) => { typed.current = isHuman(e.nativeEvent, shownAt.current, 300); setGuess(e.target.value) }} onPaste={(e) => e.preventDefault()} onDrop={(e) => e.preventDefault()}
            placeholder="Son nom…" aria-label="Nom du Pokémon" autoComplete="off" autoCorrect="off" autoCapitalize="words" spellCheck={false} enterKeyHint="done" />
          <div className="pair"><button type="button" className="ghost" onClick={() => { setMissed([...missed, subject]); setMsg(`C’était ${name}.`); go() }}>Passer</button><button className="primary" disabled={!guess.trim()}>Valider</button></div>
          <p className="msg" role="status">{msg}</p>
        </form>
      </main>
    </div>
  )
}
