import { useState } from 'react'
import { artUrl, thumbUrl, type Species } from './data'
import { HEARTS, LEVELS, PER_ZONE, ZONES, bossStars, champion, currentLevel, isBoss, isOpen, zoneOf } from './adventure'
import { Badge, Emblem, polygon } from './Emblem'
import { Icon } from './App'
import { Buddy, NameQuestion } from './QuizScreen'
import type { Answer, Save } from './save'

const SPOTS = [[52, 74], [152, 46], [262, 78], [272, 168], [166, 150], [56, 182], [54, 276], [156, 250], [264, 284], [160, 372]]
// Courbe lisse qui passe par tous les niveaux
const TRAIL = SPOTS.slice(1).reduce((d, p, i) => {
  const a = SPOTS[i - 1] ?? SPOTS[i], b = SPOTS[i], c = SPOTS[i + 2] ?? p
  return `${d} C${b[0] + (p[0] - a[0]) / 6} ${b[1] + (p[1] - a[1]) / 6} ${p[0] - (c[0] - b[0]) / 6} ${p[1] - (c[1] - b[1]) / 6} ${p[0]} ${p[1]}`
}, `M${SPOTS[0]}`)

export const Stars = ({ n }: { n: number }) => (
  <span className="stars" role="img" aria-label={`${n} étoile${n > 1 ? 's' : ''} sur 3`}>
    {[1, 2, 3].map((i) => <svg key={i} viewBox="0 0 64 64" className={i <= n ? 'on' : ''}><polygon points={polygon(5, 0.5, 30)} /></svg>)}
  </span>
)

export function AdventureMap({ save, onLevel }: { save: Save; onLevel: (n: number) => void }) {
  const p = save.adventure, now = currentLevel(p)
  const [z, setZ] = useState(zoneOf(now))
  const [name, color] = ZONES[z], beaten = p[(z + 1) * PER_ZONE] > 0
  return (
    <section className="adventure" style={{ '--z': color } as React.CSSProperties}>
      <header>
        <button aria-label="Zone précédente" disabled={!z} onClick={() => setZ(z - 1)}><Icon d="M15 5l-7 7 7 7" /></button>
        <div><h2>{name}</h2><span>Zone {z + 1} / {ZONES.length}</span></div><Badge zone={z} won={beaten} />
        <button aria-label="Zone suivante" disabled={z === ZONES.length - 1} onClick={() => setZ(z + 1)}><Icon d="M9 5l7 7-7 7" /></button>
      </header>
      <div className="map">
        <svg viewBox="0 0 320 430" aria-hidden="true">
          <g className="land"><ellipse cx="60" cy="130" rx="150" ry="62" /><ellipse cx="290" cy="230" rx="150" ry="70" /><ellipse cx="50" cy="340" rx="160" ry="72" /><ellipse cx="240" cy="430" rx="220" ry="78" /></g>
          {[[108, 112], [214, 104], [14, 122], [306, 122], [112, 214], [216, 218], [12, 232], [304, 226], [104, 322], [214, 330], [28, 352], [294, 356], [70, 404], [252, 408]].map(([x, y], i) => (
            <g key={i} className="tree" transform={`translate(${x} ${y}) scale(${0.8 + (i % 3) * 0.2})`}><path d="M-2 0h4v8h-4z" /><path d={z % 2 ? 'M0-20L10 2h-20z' : 'M0-18a10 10 0 1 1-.1 0z'} /></g>
          ))}
          <path className="trail" d={TRAIL} /><path className="dash" d={TRAIL} />
        </svg>
        {SPOTS.map(([x, y], i) => {
          const n = z * PER_ZONE + i + 1, boss = isBoss(n), open = save.gift.levels || isOpen(p, n), stars = p[n] ?? 0
          return (
            <button key={n} style={{ left: `${x / 3.2}%`, top: `${y / 4.46}%` }} disabled={!open} onClick={() => onLevel(n)}
              className={`node ${boss ? 'boss' : ''} ${stars ? 'done' : ''} ${n === now && !stars ? 'now' : ''}`} aria-label={`${boss ? `Arène ${name}` : `Niveau ${n}`}${open ? '' : ', verrouillé'}`}>
              {n === now && !stars && <span className="pin"><Emblem id={save.avatar} /></span>}
              {boss ? <img src={artUrl(champion(z).id)} alt="" className={beaten ? '' : 'shadow'} /> : n}
              {stars > 0 && <Stars n={stars} />}
              {boss && <b>Arène</b>}
            </button>
          )
        })}
      </div>
    </section>
  )
}

interface BossProps { level: number; team: Species[]; save: Save; onAnswer: (a: Answer) => void; onWin: (stars: number) => void; onRetry: () => void; onNext: () => void; onQuit: () => void }
/** Combat d'arène : trouver un nom met K.O. ; une erreur ou une lettre demandée coûte un cœur. */
export function Boss({ level, team, save, onAnswer, onWin, onRetry, onNext, onQuit }: BossProps) {
  const zone = zoneOf(level)
  const [queue, setQueue] = useState(team)
  const [turn, setTurn] = useState(0)
  const [ko, setKo] = useState<number[]>([])
  const [hearts, setHearts] = useState(HEARTS)
  const [last, setLast] = useState<Answer>()
  const [phase, setPhase] = useState<'intro' | 'fight' | 'won'>('intro')
  const color = { '--z': ZONES[zone][1] } as React.CSSProperties

  if (phase === 'intro') return (
    <div className="shell quiz arena" style={color}><main className="result">
      <div className="duel"><img src={artUrl(champion(zone).id)} alt="" className="shadow" /></div>
      <h1>Arène {ZONES[zone][0]}</h1>
      <p>Trouve les {team.length} noms pour mettre l’équipe K.O.</p>
      <Hearts n={HEARTS} /><p className="soft">Une erreur ou une lettre = 1 cœur</p>
      <button className="primary" onClick={() => setPhase('fight')}>Combattre</button>
      <button className="ghost" onClick={onQuit}>Retour</button>
    </main></div>
  )
  if (phase === 'won') return (
    <div className="shell quiz arena" style={color}><main className="result">
      <div className="prize"><Badge zone={zone} won /></div>
      <h1>Badge {ZONES[zone][0]} gagné&nbsp;!</h1><Stars n={bossStars(hearts)} />
      <p className="gains"><span>Arène battue</span><span>Badge : 100 pièces</span></p>
      {level < LEVELS && <button className="primary" onClick={onNext}>Zone suivante</button>}
      <button className="ghost" onClick={onQuit}>Retour à la carte</button>
    </main></div>
  )
  if (hearts <= 0) return (
    <div className="shell quiz arena" style={color}><main className="result">
      <div className="party"><Buddy id={54} /></div>
      <h1>L’arène a gagné…</h1><p>{ko.length} K.O. sur {team.length}</p>
      <p className="soft">C’était {queue[turn][save.lang]}.</p>
      <button className="primary" onClick={onRetry}>Revanche</button>
      <button className="ghost" onClick={onQuit}>Retour à la carte</button>
    </main></div>
  )
  const subject = queue[turn]
  const answer = (a: Answer) => {
    if (last) return
    setLast(a); onAnswer(a)
    if (!a.points) { setQueue([...queue, subject]); return } // pas battu : il revient à la fin
    setKo([...ko, subject.id])
    if (ko.length + 1 === team.length) onWin(bossStars(hearts))
  }
  const next = () => { if (ko.length === team.length) setPhase('won'); else { setTurn(turn + 1); setLast(undefined) } }
  return (
    <div className="shell quiz arena" style={color}>
      <header className="top"><button className="ghost small" onClick={onQuit}>Quitter</button><Hearts n={hearts} /></header>
      <div className="foes" role="img" aria-label={`${ko.length} K.O. sur ${team.length}`}>
        {team.map((s) => <img key={s.id} src={thumbUrl(s.id)} alt="" className={ko.includes(s.id) ? 'out' : s === subject ? 'shadow turn' : 'shadow'} />)}
      </div>
      <main className={last?.points ? 'hit' : ''}>
        <NameQuestion key={turn} subject={subject} pool={team} save={save} last={last} answer={answer} next={next} onMiss={() => setHearts((h) => h - 1)} />
      </main>
    </div>
  )
}
const Hearts = ({ n }: { n: number }) => (
  <span className="hearts" role="img" aria-label={`${n} cœurs`}>
    {Array.from({ length: HEARTS }, (_, i) => <svg key={i} viewBox="0 0 24 24" className={i < n ? 'on' : ''}><path d="M12 20S4 15 4 9a4 4 0 0 1 8-1.500A4 4 0 0 1 20 9c0 6-8 11-8 11z" /></svg>)}
  </span>
)
