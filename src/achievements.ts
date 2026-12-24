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

export interface Day { d: string; right: number; clean: number; rounds: number; levels: number; fresh: number; done: string[] }
export const emptyDay = (d = ''): Day => ({ d, right: 0, clean: 0, rounds: 0, levels: 0, fresh: 0, done: [] })
export interface Quest { id: string; text: string; goal: number; reward: number; mon: number; value: (d: Day) => number }
const QUESTS: Quest[] = [
  { id: 'q-right', text: 'Donne 20 bonnes réponses', goal: 20, reward: 30, mon: 25, value: (d) => d.right },
  { id: 'q-clean', text: 'Trouve 8 réponses sans aide', goal: 8, reward: 40, mon: 65, value: (d) => d.clean },
  { id: 'q-rounds', text: 'Finis 2 quiz', goal: 2, reward: 25, mon: 58, value: (d) => d.rounds },
  { id: 'q-levels', text: 'Réussis un niveau d’aventure', goal: 1, reward: 30, mon: 6, value: (d) => d.levels },
  { id: 'q-fresh', text: 'Découvre 5 nouveaux Pokémon', goal: 5, reward: 35, mon: 133, value: (d) => d.fresh },
  { id: 'q-more', text: 'Donne 40 bonnes réponses', goal: 40, reward: 60, mon: 143, value: (d) => d.right },
]
export const dayKey = (t: number) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
const dayNumber = (key: string) => { const [y, m, d] = key.split('-').map(Number); return Date.UTC(y, m - 1, d) / 864e5 }
/** Trois quêtes par jour, les mêmes pour tout le monde. */
export function questsOf(key: string): Quest[] {
  const n = dayNumber(key)
  return [[0, 5], [1, 4], [2, 3]].map((pair, i) => QUESTS[pair[(n >> i) % 2]])
}
export const today = (save: Save, now = Date.now()): Day => (save.day.d === dayKey(now) ? save.day : emptyDay(dayKey(now)))
export const streakNow = (save: Save, now = Date.now()) => (save.streak.last && dayNumber(dayKey(now)) - dayNumber(save.streak.last) <= 1 ? save.streak.n : 0)

/** Un quiz est fini : compteurs du jour et série. */
export function finishRound(save: Save, passed: boolean, now = Date.now()): Save {
  const day = today(save, now), k = day.d
  const n = save.streak.last === k ? save.streak.n : streakNow(save, now) + 1
  return { ...save, rounds: save.rounds + 1, day: { ...day, rounds: day.rounds + 1, levels: day.levels + (passed ? 1 : 0) }, streak: { n, last: k, best: Math.max(save.streak.best, n) } }
}
/** Valide les quêtes et succès atteints ; `won` sert au message affiché. */
export function settle(save: Save, now = Date.now()): { save: Save; won: { name: string; reward: number; mon: number }[] } {
  const won: { name: string; reward: number; mon: number }[] = []
  let next = save
  const day = today(save, now)
  const quests = questsOf(day.d).filter((q) => !day.done.includes(q.id) && q.value(day) >= q.goal)
  if (quests.length) {
    next = { ...next, earned: next.earned + quests.reduce((n, q) => n + q.reward, 0), day: { ...day, done: [...day.done, ...quests.map((q) => q.id)] } }
    won.push(...quests.map((q) => ({ name: 'Quête du jour réussie', reward: q.reward, mon: q.mon })))
  }
  const f = facts(next), fresh = ACHIEVEMENTS.filter((a) => !next.done.includes(a.id) && a.value(f) >= a.goal)
  if (fresh.length) { next = { ...next, done: [...next.done, ...fresh.map((a) => a.id)] }; won.push(...fresh) }
  return { save: next, won }
}
