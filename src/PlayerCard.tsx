import { useEffect, useRef } from 'react'
import { achievement } from './achievements'
import { BY_ID, artUrl } from './data'
import type { PublicStats } from './save'
import { Emblem, polygon } from './Emblem'

const PETAL = 'M0-50c5 5 5 11 0 16c-5-5-5-11 0-16z', FLAME = 'M0-54c6 7 8 12 3 18h-7c-5-5 0-10 4-18z', HEART = 'M0-34s-8-6-8-11a4 4 0 0 1 8-2 4 4 0 0 1 8 2c0 5-8 11-8 11z'
const RINGS: Record<string, [string, string[], string, number]> = {
  'r-or': ['#f2d36e', [], '', 0], 'r-feuilles': ['#4fb06a', ['#94d6a0', '#4fb06a'], PETAL, 14], 'r-petales': ['#ff9ebb', ['#ffd3de', '#ff9ebb'], PETAL, 12],
  'r-flammes': ['#f0654a', ['#f2d36e', '#ff9d5c', '#f0654a'], FLAME, 12], 'r-coeurs': ['#ff6f95', ['#ff6f95', '#ffb8cd'], HEART, 8], 'r-etoiles': ['#b9a5ff', ['#f2d36e', '#fff'], 'star', 8],
  'r-givre': ['#8fd3f0', ['#eafaff', '#8fd3f0'], 'M0-54l5 13-5 9-5-9z', 12], 'r-soleil': ['#f2b92e', ['#f2d36e'], 'M0-54l7 17h-14z', 16],
}
/** Avatar entouré de l'ornement acheté en boutique. */
export function Avatar({ id, ring }: { id: string; ring?: string }) {
  const r = ring ? RINGS[ring] : undefined
  return (
    <span className="portrait"><span className="ava"><Emblem id={id} /></span>
      {r && <svg viewBox="-56 -56 112 112" aria-hidden="true"><circle r="38" fill="none" stroke={r[0]} strokeWidth="5" />
        {Array.from({ length: r[3] }, (_, i) => <g key={i} transform={`rotate(${(360 / r[3]) * i})`} fill={r[1][i % r[1].length]}>{r[2] === 'star' ? <polygon points={polygon(4, 0.4, 10, 0)} transform="translate(0 -42)" /> : <path d={r[2]} />}</g>)}
      </svg>}
    </span>
  )
}

export function PlayerCard({ who, children }: { who: PublicStats; children?: React.ReactNode }) {
  const fav = who.fav ? BY_ID.get(who.fav) : undefined
  const show = (Array.isArray(who.show) ? who.show : []).map(achievement).filter((a) => a !== undefined).slice(0, 3)
  return (
    <div className={`pcard ${/^b-[a-z]+$/.test(who.banner ?? '') ? who.banner : 'b-nuit'}`}>
      <div className="pid"><Avatar id={who.avatar} ring={who.ring} /><div><h1>{who.name}</h1><p>Niveau {who.lvl ?? 1}</p></div>{fav && <img src={artUrl(fav.id)} alt={`Préféré : ${fav.fr}`} title={fav.fr} />}</div>
      <dl><div><dt>Appris</dt><dd>{who.known}</dd></div><div><dt>Réussite</dt><dd>{who.rate ? `${who.rate} %` : '–'}</dd></div><div><dt>Badges</dt><dd>{who.badges}</dd></div><div><dt>Succès</dt><dd>{who.ach ?? 0}</dd></div></dl>
      {show.length > 0 && <div className="shown">{show.map((a) => <span key={a.id}><img src={artUrl(a.mon)} alt="" />{a.name}</span>)}</div>}
      {children}
    </div>
  )
}

export function PlayerSheet({ who, children, onClose }: { who: PublicStats; children?: React.ReactNode; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { ref.current?.showModal() }, [])
  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current.close() }}>
      <PlayerCard who={who} /><div className="sheet">{children}<button className="ghost" onClick={() => ref.current?.close()}>Fermer</button></div>
    </dialog>
  )
}
