// Ambiances et effets de victoire de la boutique, dessinés pour PokéSearch.
import { polygon } from './Emblem'

const HEART = <path d="M32 53S11 40 11 25a11 11 0 0 1 21-4 11 11 0 0 1 21 4c0 15-21 28-21 28z" />
const STAR = <polygon points={polygon(4, 0.4, 28)} />
const GEM = <path d="M22 10h20l12 16-22 30L10 26z" />
const FX: Record<string, [React.ReactNode, string[]]> = {
  guirlande: [<><path d="M4 14q28 26 56 0" fill="none" stroke="#443e7c" strokeWidth="4" /><circle cx="14" cy="26" r="7" fill="#ff9ebb" /><circle cx="32" cy="34" r="7" fill="#f2d36e" /><circle cx="50" cy="26" r="7" fill="#7ee0cf" /></>, []],
  neige: [<circle cx="32" cy="32" r="16" />, ['#ffffff', '#d5e6ff']],
  bulles: [<><circle cx="32" cy="32" r="22" fill="none" stroke="currentColor" strokeWidth="5" /><circle cx="24" cy="24" r="4" /></>, ['#8fd3f0', '#7ee0cf']],
  feuilles: [<path d="M54 10C24 10 10 24 12 50c24 4 42-10 42-40z" />, ['#94d6a0', '#e8a04f', '#d9743f']],
  petales: [<path d="M32 6c18 14 18 36 0 52C14 42 14 20 32 6z" />, ['#ffb8cd', '#ff9ebb', '#ffe0ea']],
  braises: [<circle cx="32" cy="32" r="12" />, ['#ff9d5c', '#f2d36e', '#ff6a4d']],
  filantes: [<><path d="M8 56L40 24" stroke="currentColor" strokeWidth="5" opacity=".5" /><polygon points={polygon(4, 0.4, 14, 0)} transform="translate(44 20)" /></>, ['#ffffff', '#f2d36e', '#b9a5ff']],
  fete: [<path d="M18 12h20v40H18z" />, ['#ff9ebb', '#f2d36e', '#7ee0cf', '#b9a5ff', '#8fb4f2']],
  etincelles: [STAR, ['#f2d36e', '#ffffff']], coeurs: [HEART, ['#ff6f95', '#ff9ebb']],
  confettis: [<path d="M18 12h20v40H18z" />, ['#ff9ebb', '#f2d36e', '#7ee0cf', '#b9a5ff']], cristaux: [GEM, ['#7ee0cf', '#8fb4f2', '#d9ccff']],
}
const Shape = ({ id, i }: { id: string; i: number }) => <svg viewBox="0 0 64 64" style={{ color: FX[id][1][i % FX[id][1].length] }}>{FX[id][0]}</svg>
export const FxIcon = ({ id }: { id: string }) => (FX[id] ? <Shape id={id} i={0} /> : <svg viewBox="0 0 64 64"><path d="M16 16l32 32M48 16L16 48" stroke="#a29bd6" strokeWidth="5" /></svg>)

const BULBS = ['#ff9ebb', '#f2d36e', '#7ee0cf', '#8fb4f2', '#b9a5ff', '#ff9d8a']
const Garland = () => (
  <div className="garland" aria-hidden="true">{Array.from({ length: 6 }, (_, k) => (
    <svg key={k} viewBox="0 0 120 34"><path d="M0 2q60 38 120 0" />{[[14, 11], [44, 20], [76, 20], [106, 11]].map(([x, y], i) => <circle key={i} cx={x} cy={y + 5} r="5" style={{ fill: BULBS[(k * 4 + i) % 6], animationDelay: `${(i % 3) * 0.5}s` }} />)}</svg>
  ))}</div>
)
export function Deco({ id }: { id: string }) {
  if (id === 'guirlande') return <Garland />
  if (!FX[id]) return null
  return <>
    {id === 'fete' && <Garland />}
    <div className={`fx fx-${id}`} aria-hidden="true">{Array.from({ length: 16 }, (_, i) => (
      <i key={i} style={{ left: `${(i * 61) % 100}%`, width: 9 + ((i * 7) % 11), animationDuration: `${8 + ((i * 5) % 9)}s`, animationDelay: `${-((i * 37) % 17)}s` }}><Shape id={id} i={i} /></i>
    ))}</div>
  </>
}
export function Burst({ id }: { id: string }) {
  if (!FX[id]) return null
  return <div className="burst" aria-hidden="true">{Array.from({ length: 18 }, (_, i) => {
    const a = i * 0.35 * Math.PI, d = 110 + ((i * 53) % 90)
    return <i key={i} style={{ '--dx': `${Math.cos(a) * d}px`, '--dy': `${Math.sin(a) * d}px`, width: 16 + ((i * 7) % 14) } as React.CSSProperties}><Shape id={id} i={i} /></i>
  })}</div>
}
