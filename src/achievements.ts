// Succès, quêtes du jour et série de jours. Les gains sont acquis une fois pour toutes (save.done, save.day.done).
import { ALL, REGIONS, TYPES } from './data'
import { badgesOf, isBoss } from './adventure'
import { ITEMS, levelOf, type Save } from './save'

interface Facts { known: number; gens: number[]; types: Record<string, number>; shiny: number; badges: number; stars: number; perfect: number; rounds: number; right: number; level: number; items: number; streak: number }
/** Seulement ce que le joueur a gagné lui-même : un cadeau de l'admin ne débloque aucun succès. */
export interface Achievement { id: string; name: string; text: string; goal: number; reward: number; mon: number; value: (f: Facts) => number }

export function facts(s: Save): Facts {
  const gens: number[] = [], types: Record<string, number> = {}
  let known = 0, shiny = 0
  for (const p of ALL) {
    const l = s.mastery[p.id]?.l ?? 0
    if (l === 5) shiny++
    if (l < 4) continue
    known++; gens[p.gen] = (gens[p.gen] ?? 0) + 1
    for (const t of p.types) types[t] = (types[t] ?? 0) + 1
  }
  const levels = Object.entries(s.adventure)
  return {
    known, gens, types, shiny, badges: badgesOf(s.adventure).length, stars: levels.reduce((n, [, v]) => n + v, 0), perfect: levels.filter(([n, v]) => isBoss(Number(n)) && v === 3).length,
    rounds: s.rounds, right: s.right, level: levelOf(s.xp).level, items: s.owned.filter((id) => ITEMS.some((i) => i.id === id && i.price)).length, streak: s.streak.best,
  }
}

type Tier = [goal: number, name: string, reward: number, mon: number]
const tiers = (key: string, text: (n: number) => string, value: Achievement['value'], list: Tier[]): Achievement[] =>
  list.map(([goal, name, reward, mon]) => ({ id: `${key}-${goal}`, name, text: text(goal), goal, reward, mon, value }))
const s = (n: number) => (n > 1 ? 's' : '')
const STARTER = [0, 3, 154, 254, 389, 497, 652, 724, 812, 908]
const TYPE_MON: Record<string, number> = { normal: 143, fire: 59, water: 131, grass: 470, electric: 135, ice: 471, fighting: 448, poison: 94, ground: 248, flying: 18, psychic: 65, bug: 212, rock: 142, ghost: 477, dragon: 149, dark: 197, steel: 376, fairy: 700 }

export const ACHIEVEMENTS: Achievement[] = [
  ...tiers('known', (n) => `Apprends ${n} Pokémon`, (f) => f.known, [[1, 'Premier pas', 20, 129], [10, 'Curieux', 30, 10], [25, 'Bonne mémoire', 50, 25], [50, 'Connaisseur', 100, 133], [100, 'Centurion', 150, 113], [151, 'Comme en 1996', 250, 151], [250, 'Érudit', 300, 65], [500, 'Encyclopédie', 600, 150], [750, 'Presque tous', 900, 384], [1025, 'Maître des noms', 3000, 493]]),
  ...REGIONS.map((r, i): Achievement => { const goal = ALL.filter((p) => p.gen === i + 1).length; return { id: `gen-${i + 1}`, name: `Maître de ${r}`, text: `Apprends les ${goal} Pokémon de ${r}`, goal, reward: 400, mon: STARTER[i + 1], value: (f) => f.gens[i + 1] ?? 0 } }),
  ...Object.keys(TYPES).map((t): Achievement => ({ id: `type-${t}`, name: `Expert ${TYPES[t][0]}`, text: `Apprends 15 Pokémon de type ${TYPES[t][0]}`, goal: 15, reward: 80, mon: TYPE_MON[t], value: (f) => f.types[t] ?? 0 })),
  ...tiers('shiny', (n) => `Obtiens ${n} carte${s(n)} brillante${s(n)}`, (f) => f.shiny, [[1, 'Ça brille', 30, 120], [10, 'Belle vitrine', 100, 121], [50, 'Collection en or', 300, 302], [151, 'Trésor', 800, 703]]),
  ...tiers('badges', (n) => `Gagne ${n} badge${s(n)}`, (f) => f.badges, [[1, 'Première arène', 50, 95], [3, 'Challenger', 100, 68], [7, 'Mi-parcours', 250, 445], [14, 'Champion', 1000, 6]]),
  ...tiers('stars', (n) => `Gagne ${n} étoiles dans l’aventure`, (f) => f.stars, [[10, 'Premières étoiles', 30, 173], [50, 'Ciel étoilé', 100, 35], [150, 'Constellation', 300, 338], [420, 'Galaxie parfaite', 2000, 791]]),
  ...tiers('perfect', (n) => `Gagne ${n} arène${s(n)} sans perdre un cœur`, (f) => f.perfect, [[1, 'Intouchable', 100, 242], [5, 'Invaincu', 400, 380], [14, 'Légende', 1500, 249]]),
  ...tiers('rounds', (n) => `Finis ${n} quiz`, (f) => f.rounds, [[1, 'C’est parti', 10, 172], [10, 'Habitué', 40, 16], [50, 'Accro', 120, 53], [200, 'Infatigable', 400, 289]]),
  ...tiers('right', (n) => `Donne ${n} bonnes réponses`, (f) => f.right, [[50, 'Échauffement', 30, 58], [500, 'En forme', 150, 78], [2000, 'Machine', 400, 101], [10000, 'Cerveau d’acier', 1500, 376]]),
  ...tiers('level', (n) => `Atteins le niveau ${n}`, (f) => f.level, [[5, 'Niveau 5', 40, 2], [10, 'Niveau 10', 100, 5], [25, 'Niveau 25', 300, 8], [50, 'Niveau 50', 1000, 130]]),
  ...tiers('items', (n) => `Achète ${n} objet${s(n)}`, (f) => f.items, [[1, 'Premier achat', 20, 52], [10, 'Fashion', 100, 676], [30, 'Collectionneur', 400, 441]]),
  ...tiers('streak', (n) => `Joue ${n} jours de suite`, (f) => f.streak, [[3, 'Trois jours', 60, 152], [7, 'Une semaine', 150, 175], [30, 'Un mois', 700, 143], [100, 'Cent jours', 2500, 251]]),
]
const BY = new Map(ACHIEVEMENTS.map((a) => [a.id, a]))
export const achievement = (id: string) => BY.get(id)
export const rewards = (ids: string[]) => ids.reduce((n, id) => n + (BY.get(id)?.reward ?? 0), 0)

// Compteurs du jour, de la semaine et du mois : même forme, remis à zéro quand la clé `d` change.
export interface Day { d: string; right: number; clean: number; rounds: number; levels: number; fresh: number; mystery: number; days: number; done: string[] }
export const emptyDay = (d = ''): Day => ({ d, right: 0, clean: 0, rounds: 0, levels: 0, fresh: 0, mystery: 0, days: 0, done: [] })
type Counter = Exclude<keyof Day, 'd' | 'done'>
export type Period = 'day' | 'week' | 'month'
export interface Quest { id: string; text: string; goal: number; reward: number; mon: number; value: (d: Day) => number }
const TEXT: Record<Counter, [(n: number) => string, number]> = {
  right: [(n) => `Donne ${n} bonnes réponses`, 25], clean: [(n) => `Trouve ${n} réponses sans aide`, 65], rounds: [(n) => `Finis ${n} quiz`, 58],
  levels: [(n) => (n > 1 ? `Réussis ${n} niveaux d’aventure` : 'Réussis un niveau d’aventure'), 6], fresh: [(n) => `Découvre ${n} nouveaux Pokémon`, 133],
  mystery: [(n) => (n > 1 ? `Trouve ${n} Pokémon mystère` : 'Trouve un Pokémon mystère'), 132], days: [(n) => `Joue ${n} jours`, 143],
}
const quest = (id: string, k: Counter, goal: number, reward: number): Quest => ({ id, text: TEXT[k][0](goal), goal, reward, mon: TEXT[k][1], value: (d) => d[k] })
// Trois missions par période ; chaque paire alterne.
const QUESTS: Record<Period, [Quest, Quest][]> = {
  day: [[quest('q-right', 'right', 20, 30), quest('q-more', 'right', 40, 60)], [quest('q-clean', 'clean', 8, 40), quest('q-fresh', 'fresh', 5, 35)], [quest('q-mystery', 'mystery', 1, 30), quest('q-levels', 'levels', 1, 30)]],
  week: [[quest('w-days', 'days', 5, 150), quest('w-right', 'right', 150, 150)], [quest('w-levels', 'levels', 8, 150), quest('w-fresh', 'fresh', 30, 150)], [quest('w-mystery', 'mystery', 7, 200), quest('w-clean', 'clean', 60, 150)]],
  month: [[quest('m-days', 'days', 20, 600), quest('m-right', 'right', 600, 500)], [quest('m-levels', 'levels', 30, 500), quest('m-fresh', 'fresh', 100, 500)], [quest('m-mystery', 'mystery', 30, 600), quest('m-clean', 'clean', 250, 500)]],
}
const LABEL: Record<Period, string> = { day: 'du jour', week: 'de la semaine', month: 'du mois' }
export const PERIODS: Period[] = ['day', 'week', 'month']
export const dayKey = (t: number) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
const dayNumber = (key: string) => { const [y, m, d] = key.split('-').map(Number); return Date.UTC(y, m - 1, d) / 864e5 }
/** Jour, lundi de la semaine, ou mois. */
export function periodKey(p: Period, now: number) {
  const d = new Date(now)
  return p === 'day' ? dayKey(now) : p === 'month' ? dayKey(now).slice(0, 7) : dayKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7), 12).getTime())
}
const turnOf = (p: Period, now: number) => { const d = new Date(now), n = dayNumber(periodKey('week', now)); return p === 'day' ? dayNumber(dayKey(now)) : p === 'week' ? Math.floor(n / 7) : d.getFullYear() * 12 + d.getMonth() }
/** Trois missions, les mêmes pour tout le monde. */
export const questsOf = (p: Period, now = Date.now()): Quest[] => QUESTS[p].map((pair, i) => pair[(turnOf(p, now) >> i) % 2])
export const current = (save: Save, p: Period, now = Date.now()): Day => { const k = periodKey(p, now); return save[p].d === k ? save[p] : emptyDay(k) }
/** Ajoute aux trois compteurs à la fois. */
export function bump(save: Save, add: Partial<Record<Counter, number>>, now = Date.now()): Save {
  const next = { ...save }
  for (const p of PERIODS) {
    const c = { ...current(save, p, now) }
    for (const k of Object.keys(add) as Counter[]) c[k] += add[k]!
    next[p] = c
  }
  return next
}
export const streakNow = (save: Save, now = Date.now()) => (save.streak.last && dayNumber(dayKey(now)) - dayNumber(save.streak.last) <= 1 ? save.streak.n : 0)

/** Un quiz est fini : compteurs et série. */
export function finishRound(save: Save, passed: boolean, now = Date.now()): Save {
  const k = dayKey(now), first = save.streak.last !== k, n = first ? streakNow(save, now) + 1 : save.streak.n
  return { ...bump(save, { rounds: 1, levels: passed ? 1 : 0, days: first ? 1 : 0 }, now), rounds: save.rounds + 1, streak: { n, last: k, best: Math.max(save.streak.best, n) } }
}

/** Récompense de connexion : sept cases, puis on recommence. Un jour manqué ne fait rien perdre. */
export const DAILY = [20, 30, 40, 50, 60, 80, 200]
export const canClaim = (save: Save, now = Date.now()) => save.daily.last < dayKey(now)
export const claimDaily = (save: Save, now = Date.now()): Save => (canClaim(save, now) ? { ...save, earned: save.earned + DAILY[save.daily.n % 7], daily: { n: save.daily.n + 1, last: dayKey(now) } } : save)

export interface Won { name: string; reward: number; mon: number }
/** Valide les missions et succès atteints ; `won` sert au message affiché. */
export function settle(save: Save, now = Date.now()): { save: Save; won: Won[] } {
  const won: Won[] = []
  let next = save
  for (const p of PERIODS) {
    const c = current(save, p, now), hit = questsOf(p, now).filter((q) => !c.done.includes(q.id) && q.value(c) >= q.goal)
    if (!hit.length) continue
    next = { ...next, earned: next.earned + hit.reduce((n, q) => n + q.reward, 0), [p]: { ...c, done: [...c.done, ...hit.map((q) => q.id)] } }
    won.push(...hit.map((q) => ({ name: `Mission ${LABEL[p]} réussie`, reward: q.reward, mon: q.mon })))
  }
  const f = facts(next), fresh = ACHIEVEMENTS.filter((a) => !next.done.includes(a.id) && a.value(f) >= a.goal)
  if (fresh.length) { next = { ...next, done: [...next.done, ...fresh.map((a) => a.id)] }; won.push(...fresh) }
  return { save: next, won }
}
