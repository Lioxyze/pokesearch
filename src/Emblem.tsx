import { ITEMS } from './save'
import { ZONES } from './adventure'
import { artUrl } from './data'

/** Emblèmes et badges dessinés pour PokéSearch, dans le trait du logo. */
export function polygon(points: number, inner: number, r: number, c = 32) {
  return Array.from({ length: points * 2 }, (_, i) => {
    const a = (i * Math.PI) / points - Math.PI / 2, d = i % 2 ? r * inner : r
    return `${(c + d * Math.cos(a)).toFixed(1)},${(c + d * Math.sin(a)).toFixed(1)}`
  }).join(' ')
}
const ART: Record<string, [string, React.ReactNode]> = {
  'a-smile': ['#b9a5ff', <><polygon points={polygon(4, 0.42, 22)} fill="#f2d36e" /><circle className="hi" cx="32" cy="32" r="4" /></>],
  'a-fox': ['#ffb3a3', <><path d="M33 9c3 9 15 14 15 28a16 16 0 0 1-32 0c0-7 4-10 6-16 3 2 5 4 5 8 5-5 7-12 6-20z" fill="#f0654a" /><path className="flat" d="M32 32c2 5 8 7 8 13a8 8 0 0 1-16 0c0-5 5-7 8-13z" fill="#f2d36e" /></>],
  'a-frog': ['#c3ecc9', <><path d="M50 13C26 13 13 24 14 40c0 5 2 9 4 11 20 3 33-12 32-38z" fill="#4fb06a" /><path d="M13 54c7-13 15-22 27-30M24 39l1-9M31 32l10 1" fill="none" /></>],
  'a-ghost': ['#8f86d8', <><path d="M39 11a22 22 0 1 0 13 32A18 18 0 0 1 39 11z" fill="#f1efff" /><polygon points={polygon(4, 0.4, 7, 0)} transform="translate(46 22)" fill="#f2d36e" /></>],
  'a-robot': ['#fbe9ac', <path d="M36 8L15 36h14l-4 20 23-30H34z" fill="#f2b92e" />],
  'a-dragon': ['#a9ece0', <><path d="M22 13h20l11 14-21 27L11 27z" fill="#3fb9b1" /><path d="M11 27h42M22 13l10 41 10-41M22 13l3 14M42 13l-3 14" fill="none" /></>],
  'a-coeur': ['#ffd3de', <path d="M32 53S11 40 11 25a11 11 0 0 1 21-4 11 11 0 0 1 21 4c0 15-21 28-21 28z" fill="#ff6f95" />],
  'a-vague': ['#bcd6fb', <><path d="M7 45c9 0 12-6 14-14 3-11 15-17 24-9 5 5 3 13-4 13-4 0-5-3-4-6-7 3-4 16 9 16h11v9H7z" fill="#3f87e0" /></>],
  'a-soleil': ['#ffcf9e', <><polygon points={polygon(10, 0.68, 25)} fill="#f2b92e" /><circle cx="32" cy="32" r="10" fill="#ffe9a6" /></>],
  'a-planete': ['#5a529c', <><circle cx="32" cy="32" r="14" fill="#ff9ebb" /><path d="M20 38C9 44 6 49 9 51c5 3 21-5 33-15s16-19 12-22c-2-2-7 0-13 4" fill="none" stroke="#f2d36e" strokeWidth="4" /></>],
  'a-crown': ['#ffc4d4', <><path d="M12 47l-3-26 13 10 10-18 10 18 13-10-3 26z" fill="#f2c33f" /><path d="M12 47h40v6H12z" fill="#e59a2f" /><circle cx="32" cy="38" r="4" fill="#ff7fa3" /></>],
}
export function Emblem({ id }: { id: string }) {
  if (id.startsWith('p-')) return <img className="mon" src={artUrl(Number(id.slice(2)))} alt="" draggable={false} />
  const [bg, art] = ART[id] ?? ART['a-smile']
  return <svg className="emblem" viewBox="0 0 64 64" role="img" aria-label={ITEMS.find((i) => i.id === id)?.name}><circle className="flat" cx="32" cy="32" r="32" fill={bg} />{art}</svg>
}
export function Badge({ zone, won }: { zone: number; won: boolean }) {
  const [name, color, points, inner] = ZONES[zone]
  return (
    <svg className={`emblem badge ${won ? '' : 'off'}`} viewBox="0 0 64 64" role="img" aria-label={`Badge ${name}${won ? '' : ', à gagner'}`}>
      <polygon points={polygon(points, inner, 29)} fill={won ? color : '#363166'} />
      {won && <><polygon className="flat" points={polygon(points, inner, 17)} fill="#fff" opacity=".45" /><circle cx="32" cy="32" r="5" fill="#fff" /></>}
    </svg>
  )
}
