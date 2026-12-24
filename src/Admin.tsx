import { useCallback, useEffect, useState } from 'react'
import { allPlayers, ban, bannedPlayers, erase, readGift, writeGift, type Player, type Rank } from './cloud'
import { ITEMS, emptyGift, type Gift, type Item } from './save'
import { ZONES } from './adventure'
import { Badge, Emblem } from './Emblem'

const KIND: Record<Item['kind'], string> = { theme: 'Couleur', frame: 'Cadre', avatar: 'Avatar', back: 'Décor', deco: 'Ambiance', win: 'Effet', ring: 'Ornement', banner: 'Bannière' }
const clamp = (n: number) => Math.max(-1_000_000, Math.min(1_000_000, Math.round(n) || 0))
type Danger = 'ban' | 'reset' | 'erase'
const DANGER: Record<Danger, [string, string]> = {
  ban: ['Bannir', 'Il ne pourra plus jouer avec ce compte et quittera le classement. Tu pourras le débannir.'],
  reset: ['Remettre à zéro', 'Toute sa progression sera perdue pour toujours. Il garde son pseudo et tes cadeaux.'],
  erase: ['Supprimer le compte', 'Sa sauvegarde, son pseudo et tes cadeaux seront effacés pour toujours. Il pourra se réinscrire.'],
}

/** Page du propriétaire. Le bouton est caché aux autres, mais c'est firestore.rules qui protège vraiment. */
export function Admin({ player, onSent }: { player: Player; onSent: (uid: string) => void }) {
  const [rows, setRows] = useState<Rank[]>([])
  const [banned, setBanned] = useState<{ uid: string; name: string }[]>([])
  const [q, setQ] = useState('')
  const [who, setWho] = useState<{ uid: string; name: string }>({ uid: player.uid, name: 'Moi' })
  const [gift, setGift] = useState<Gift | null>(null)
  const [coins, setCoins] = useState('')
  const [xp, setXp] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const [ask, setAsk] = useState<Danger | null>(null)
  const me = who.uid === player.uid
  const refresh = useCallback(() => Promise.all([allPlayers().then(setRows), bannedPlayers().then(setBanned)]).catch(() => setMsg('Liste des joueurs indisponible.')), [])
  useEffect(() => { void refresh() }, [refresh])
  useEffect(() => {
    let live = true
    setGift(null); setCoins(''); setXp(''); setAsk(null)
    readGift(who.uid).then((g) => { if (live) setGift(g) }).catch(() => { if (live) setMsg('Joueur illisible, réessaie.') })
    return () => { live = false }
  }, [who.uid])

  const run = async (job: () => Promise<Gift>, done: string) => {
    setBusy(true); setMsg('')
    try {
      setGift(await job()); setCoins(''); setXp(''); setAsk(null); setMsg(done)
      onSent(who.uid); void refresh()
    } catch { setMsg('Refusé ou pas de réseau. Rien n’a changé.') }
    setBusy(false)
  }
  const send = (g: Gift) => run(async () => {
    const next = { ...g, coins: clamp(g.coins + Number(coins)), xp: clamp(g.xp + Number(xp)) }
    await writeGift(who.uid, next)
    return next
  }, me ? 'C’est fait !' : `Envoyé à ${who.name} ! Il le verra à sa prochaine synchronisation.`)
  // Ces actions repartent de ce qui est enregistré en ligne, sans les réglages non validés.
  const danger = (d: Danger) => run(async () => {
    const g = await readGift(who.uid)
    if (d === 'erase') { await erase(who.uid, who.name, g.resets); return readGift(who.uid) }
    const next = d === 'ban' ? { ...g, banned: true, name: who.name } : { ...g, resets: g.resets + 1, keepNick: true }
    await (d === 'ban' ? ban(who.uid, next) : writeGift(who.uid, next))
    return next
  }, d === 'ban' ? `${who.name} est banni.` : d === 'reset' ? `${who.name} repartira de zéro à sa prochaine synchronisation.` : `Le compte de ${who.name} est supprimé.`)
  const unban = () => run(async () => {
    const next = { ...(await readGift(who.uid)), banned: false }
    await writeGift(who.uid, next)
    return next
  }, `${who.name} peut rejouer.`)

  const choose = (w: { uid: string; name: string }) => { setMsg(''); setWho({ uid: w.uid, name: w.name }) }
  const list = rows.filter((r) => r.uid !== player.uid && r.name.toLowerCase().includes(q.toLowerCase()))
  const flip = (z: number) => setGift((g) => g && { ...g, badges: g.badges.includes(z) ? g.badges.filter((x) => x !== z) : [...g.badges, z] })
  const amount = (label: string, value: string, set: (v: string) => void, total: number) => (
    <div className="amount">
      <label><b>{label}</b><span className="soft">Déjà donné : {total}</span>
        <input type="number" inputMode="numeric" value={value} placeholder="0" onChange={(e) => set(e.target.value)} /></label>
      <div className="seg">{[100, 1000, 10000].map((n) => <button key={n} onClick={() => set(String(Number(value) + n))}>+{n}</button>)}</div>
    </div>
  )
  return (
    <>
      <h1>Admin</h1>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Chercher un joueur" aria-label="Chercher un joueur" />
      <ul className="ranks people">
        <li className={me ? 'mine' : ''}><button onClick={() => choose({ uid: player.uid, name: 'Moi' })}><strong>Moi</strong></button></li>
        {list.map((r) => <li key={r.uid} className={who.uid === r.uid ? 'mine' : ''}><button onClick={() => choose(r)}><span className="ava"><Emblem id={r.avatar} /></span><strong>{r.name}</strong><span>{r.known} appris</span></button></li>)}
        {banned.map((r) => <li key={r.uid} className={who.uid === r.uid ? 'mine' : ''}><button onClick={() => choose(r)}><strong>{r.name}</strong><span>Banni</span></button></li>)}
      </ul>
      <h2>{who.name}</h2>
      {!gift ? <p className="soft">Chargement…</p> : gift.banned ? <><p className="soft">Ce joueur est banni.</p><button className="primary" disabled={busy} onClick={() => void unban()}>Débannir</button></> : <>
        {amount('Pièces', coins, setCoins, gift.coins)}
        {amount('XP', xp, setXp, gift.xp)}
        <p className="soft">Un nombre négatif reprend.</p>
        <label className="toggle"><input type="checkbox" checked={gift.shop} onChange={(e) => setGift({ ...gift, shop: e.target.checked })} />Toute la boutique gratuite</label>
        <label className="toggle"><input type="checkbox" checked={gift.levels} onChange={(e) => setGift({ ...gift, levels: e.target.checked })} />Tous les niveaux ouverts</label>
        <select value="" aria-label="Offrir un objet" onChange={(e) => setGift({ ...gift, items: [...gift.items, e.target.value] })}>
          <option value="">Offrir un objet…</option>
          {ITEMS.filter((i) => i.price && !gift.items.includes(i.id)).map((i) => <option key={i.id} value={i.id}>{KIND[i.kind]} : {i.name}</option>)}
        </select>
        {gift.items.length > 0 && <div className="chips">{gift.items.map((id) => <button key={id} aria-label={`Retirer ${ITEMS.find((i) => i.id === id)?.name ?? id}`} onClick={() => setGift({ ...gift, items: gift.items.filter((x) => x !== id) })}>{ITEMS.find((i) => i.id === id)?.name ?? id} ×</button>)}</div>}
        <b>Badges offerts</b>
        <div className="badges">{ZONES.map((z, i) => <button key={i} aria-pressed={gift.badges.includes(i)} aria-label={`Badge ${z[0]}`} onClick={() => flip(i)}><Badge zone={i} won={gift.badges.includes(i)} /></button>)}</div>
        <button className="primary" disabled={busy} onClick={() => void send(gift)}>Valider</button>
        <button className="ghost" disabled={busy} onClick={() => { setCoins(String(-gift.coins)); setXp(String(-gift.xp)); setGift({ ...emptyGift(), coins: gift.coins, xp: gift.xp, resets: gift.resets, keepNick: gift.keepNick, name: gift.name }) }}>Reprendre tous les cadeaux</button>
        <p className="msg" role="status">{msg}</p>
        <h2>Compte</h2>
        {ask ? <div className="confirm" role="alertdialog" aria-label={DANGER[ask][0]}><b>{DANGER[ask][0]} : {who.name} ?</b><p>{DANGER[ask][1]}</p>
          <div className="pair"><button className="ghost" disabled={busy} onClick={() => setAsk(null)}>Annuler</button><button className="primary danger" disabled={busy} onClick={() => void danger(ask)}>Oui</button></div></div>
          : <div className="chips">{(Object.keys(DANGER) as Danger[]).filter((d) => !me || d === 'reset').map((d) => <button key={d} onClick={() => setAsk(d)}>{DANGER[d][0]}</button>)}</div>}
      </>}
      {(!gift || gift.banned) && <p className="msg" role="status">{msg}</p>}
    </>
  )
}
