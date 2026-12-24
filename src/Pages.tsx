import { useEffect, useRef, useState } from 'react'
import { ALL, SETS, TYPES, artUrl, familyOf, thumbUrl, type Species } from './data'
import { normalize } from './quiz'
import { coins, ITEMS, levelOf, type Item, type Save } from './save'
import type { Player } from './cloud'
import { BUILD } from './update'
import { ZONES, badgesOf } from './adventure'
import { Badge, Emblem } from './Emblem'
import { FxIcon } from './Fx'
import { Buddy, Card, Pic, typeColor } from './QuizScreen'

type Update = (fn: (s: Save) => Save) => void

export function Notebook({ save, update }: { save: Save; update: Update }) {
  const [setId, setSetId] = useState('g1')
  const [q, setQ] = useState('')
  const [open, setOpen] = useState<Species | null>(null)
  const pool = SETS.find((s) => s.id === setId)!.pool
  const n = normalize(q)
  const list = n ? ALL.filter((s) => normalize(s[save.lang]).includes(n) || String(s.id) === n) : pool
  return (
    <>
      <h1>Carnet</h1>
      <div className="filters">
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nom ou numéro" aria-label="Rechercher un Pokémon" />
        <select value={setId} onChange={(e) => { setSetId(e.target.value); setQ('') }} aria-label="Génération">
          {SETS.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
        </select>
      </div>
      {!list.length && <p>Aucun Pokémon ne correspond à «&nbsp;{q}&nbsp;».</p>}
      <ul className="grid">
        {list.map((s) => (
          <li key={s.id}><button style={typeColor(s)} className={save.mastery[s.id]?.l === 5 ? 'holo' : ''} onClick={() => setOpen(s)}>
            <Pic src={thumbUrl(s.id)} alt="" /><span>{s[save.lang]}</span><Dots level={save.mastery[s.id]?.l ?? 0} />
          </button></li>
        ))}
      </ul>
      {open && <Sheet species={open} save={save} update={update} onPick={setOpen} onClose={() => setOpen(null)} />}
    </>
  )
}

const Dots = ({ level }: { level: number }) =>
  <span className="dots" role="img" aria-label={`Maîtrise ${level} sur 5`}>{[1, 2, 3, 4, 5].map((i) => <i key={i} className={i <= level ? 'on' : ''} />)}</span>

export function Sheet({ species, save, update, onPick, onClose }: { species: Species; save: Save; update: Update; onPick: (s: Species) => void; onClose: () => void }) {
  const avatar = `p-${species.id}`
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { ref.current?.showModal() }, [])
  const family = familyOf(species.id)
  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current.close() }}>
      <div className="sheet">
        <Card save={save} species={species} small shine={save.mastery[species.id]?.l === 5}><Pic key={species.id} src={artUrl(species.id)} alt={species[save.lang]} /></Card>
        <h2>{species[save.lang]}</h2>
        <p>N° {species.id} · génération {species.gen} · {save.lang === 'fr' ? `en anglais : ${species.en}` : `en français : ${species.fr}`}</p>
        <p className="types">{species.types.map((t) => <span key={t} style={{ background: TYPES[t]?.[1] }}>{TYPES[t]?.[0] ?? t}</span>)}</p>
        {family.length > 1 ? (
          <div className="family">{family.map((stage, i) => (
            <div key={i}><small>{i === 0 ? 'Base' : `Évolution ${i}`}</small>
              <div>{stage.map((s) => <button key={s.id} aria-current={s.id === species.id || undefined} onClick={() => onPick(s)}><Pic src={thumbUrl(s.id)} alt="" />{s[save.lang]}</button>)}</div>
            </div>))}</div>
        ) : <p>Il n’a aucune évolution.</p>}
        {save.avatar === avatar ? <p>C’est ton avatar.</p> : (save.mastery[species.id]?.l ?? 0) >= 4 || save.owned.includes(avatar)
          ? <button className="ghost" onClick={() => update((s) => ({ ...s, avatar, lookAt: Date.now() }))}>Mettre en avatar</button>
          : <p>Apprends-le (4 points) pour le mettre en avatar.</p>}
        <button className="primary" onClick={() => ref.current?.close()}>Fermer</button>
      </div>
    </dialog>
  )
}

const KINDS: [Item['kind'], string][] = [['theme', 'Couleurs'], ['deco', 'Ambiances'], ['win', 'Effets de victoire'], ['back', 'Décors'], ['frame', 'Cadres de cartes'], ['avatar', 'Avatars']]
export function Shop({ save, update }: { save: Save; update: Update }) {
  const purse = coins(save)
  return (
    <>
      <div className="banner"><div><h1>Boutique</h1><p>{purse} pièces</p></div><Buddy id={52} /></div>
      {KINDS.map(([kind, title]) => (
        <section key={kind}><h2>{title}</h2><div className="shop">
          {ITEMS.filter((i) => i.kind === kind).map((i) => {
            const owned = !i.price || save.owned.includes(i.id), used = save[kind] === i.id
            return (
              <button key={i.id} disabled={used || (!owned && purse < i.price)} className={used ? 'used' : ''}
                onClick={() => update((s) => {
                  if (i.price && !s.owned.includes(i.id) && coins(s) < i.price) return s
                  return { ...s, owned: [...new Set([...s.owned, i.id])], [kind]: i.id, lookAt: Date.now() }
                })}>
                {kind === 'theme' ? <span className="swatch" style={{ background: i.look }} /> : kind === 'deco' || kind === 'win' ? <span className="fxicon"><FxIcon id={i.id} /></span> : kind === 'back' ? <span className={`swatch back-${i.id}`} /> : kind === 'frame' ? <span className={`swatch frame-${i.id}`} /> : <span className="emoji"><Emblem id={i.id} /></span>}
                <b>{i.name}</b><span>{used ? 'Utilisé' : owned ? 'Utiliser' : `${i.price} pièces`}</span>
              </button>
            )
          })}
        </div></section>
      ))}
    </>
  )
}

interface ProfileProps { save: Save; update: Update; player: Player | null; cloudReady: boolean; cloudMsg: string; onSignIn: () => void; onSignOut: () => void; onRanking: () => void }
export function Profile({ save, update, player, cloudReady, cloudMsg, onSignIn, onSignOut, onRanking }: ProfileProps) {
  const l = levelOf(save.xp)
  const badges = badgesOf(save.adventure)
  const known = Object.values(save.mastery).filter((m) => m.l >= 4).length
  return (
    <>
      <div className="me"><span className="ava"><Emblem id={save.avatar} /></span><div><h1>{save.nick || player?.name || 'Joueur invité'}</h1><p>Niveau {l.level}</p></div><Buddy id={143} /></div>
      <i className="bar thick"><i style={{ width: `${(100 * l.into) / l.need}%` }} /></i>
      <p className="soft">{l.into} / {l.need} XP</p>
      <dl className="stats">
        <div><dt>Appris</dt><dd>{known} / {ALL.length}</dd></div><div><dt>Quiz finis</dt><dd>{save.rounds}</dd></div>
        <div><dt>Réussite</dt><dd>{save.asked ? `${Math.round((100 * save.right) / save.asked)} %` : '–'}</dd></div>
      </dl>
      <button className="ghost" onClick={onRanking}>Classement des joueurs</button>
      <h2>Badges <small className="soft">{badges.length} / {ZONES.length}</small></h2>
      <div className="badges">{ZONES.map((_, z) => <Badge key={z} zone={z} won={badges.includes(z)} />)}</div>
      <h2>Compte</h2>
      {player ? <button className="ghost" onClick={onSignOut}>Se déconnecter</button>
        : <><p className="soft">Garde ta progression partout.</p>
          <button className="primary" disabled={!cloudReady} onClick={onSignIn}>Continuer avec Google</button>
          {!cloudReady && <p className="msg">La connexion Google arrive bientôt. En attendant, tout est enregistré sur cet appareil.</p>}</>}
      <p className="msg" role="status">{cloudMsg}</p>
      <h2>Langue des noms</h2>
      <div className="seg">{(['fr', 'en'] as const).map((x) => <button key={x} aria-pressed={save.lang === x} onClick={() => update((s) => ({ ...s, lang: x, lookAt: Date.now() }))}>{x === 'fr' ? 'Français' : 'Anglais'}</button>)}</div>
      <p className="legal">PokéSearch est un projet de fan, gratuit et non officiel, sans lien avec Nintendo, Creatures, GAME FREAK ou The Pokémon Company. Pokémon et les noms des Pokémon sont leurs marques. Données et images fournies par PokéAPI. Version {BUILD}.</p>
    </>
  )
}
