import type { Lang } from './data'

export interface Mastery { l: number; t: number } // niveau 0 à 5, date du dernier essai
export interface Save {
  owner: string | null // compte Google auquel appartient cette progression
  xp: number
  earned: number // pièces gagnées au total ; le solde se déduit des achats
  owned: string[]
  rounds: number; right: number; asked: number
  best: Record<string, number>
  mastery: Record<string, Mastery>
  theme: string; frame: string; avatar: string; lang: Lang
  lookAt: number // date du dernier changement de réglage
}

export interface Item { id: string; kind: 'theme' | 'frame' | 'avatar'; name: string; price: number; look: string }
export const ITEMS: Item[] = [
  { id: 'nuit', kind: 'theme', name: 'Nuit violette', price: 0, look: '#ffb52e' },
  { id: 'jour', kind: 'theme', name: 'Plein jour', price: 0, look: '#f5f0e4' },
  { id: 'lagon', kind: 'theme', name: 'Lagon', price: 150, look: '#2ed3c6' },
  { id: 'braise', kind: 'theme', name: 'Braise', price: 300, look: '#ff6a3d' },
  { id: 'foret', kind: 'theme', name: 'Sous-bois', price: 300, look: '#8fd14f' },
  { id: 'bonbon', kind: 'theme', name: 'Bonbon', price: 500, look: '#ff7ac0' },
  { id: 'simple', kind: 'frame', name: 'Cadre simple', price: 0, look: '' },
  { id: 'pointille', kind: 'frame', name: 'Couture', price: 100, look: '' },
  { id: 'double', kind: 'frame', name: 'Double trait', price: 200, look: '' },
  { id: 'arcenciel', kind: 'frame', name: 'Arc-en-ciel', price: 600, look: '' },
  { id: 'a-smile', kind: 'avatar', name: 'Curieux', price: 0, look: '🙂' },
  { id: 'a-fox', kind: 'avatar', name: 'Renard', price: 80, look: '🦊' },
  { id: 'a-frog', kind: 'avatar', name: 'Grenouille', price: 80, look: '🐸' },
  { id: 'a-ghost', kind: 'avatar', name: 'Fantôme', price: 150, look: '👻' },
  { id: 'a-robot', kind: 'avatar', name: 'Robot', price: 150, look: '🤖' },
  { id: 'a-dragon', kind: 'avatar', name: 'Dragon', price: 400, look: '🐲' },
  { id: 'a-crown', kind: 'avatar', name: 'Couronne', price: 1000, look: '👑' },
]
const PRICE = new Map(ITEMS.map((i) => [i.id, i.price]))

export const emptySave = (): Save => ({
  owner: null, xp: 0, earned: 0, owned: ITEMS.filter((i) => !i.price).map((i) => i.id), rounds: 0, right: 0, asked: 0,
  best: {}, mastery: {}, theme: 'nuit', frame: 'simple', avatar: 'a-smile', lang: 'fr', lookAt: 0,
})

export const coins = (s: Save) => Math.max(0, s.earned - s.owned.reduce((sum, id) => sum + (PRICE.get(id) ?? 0), 0))

const xpFor = (level: number) => 50 * level * (level - 1) // niv. 2 : 100, niv. 3 : 300, niv. 4 : 600…
export function levelOf(xp: number) {
  let level = 1
  while (xp >= xpFor(level + 1)) level++
  return { level, into: xp - xpFor(level), need: xpFor(level + 1) - xpFor(level) }
}

/** Fusionne deux appareils sans jamais faire reculer la progression. */
export function merge(a: Save, b: Save): Save {
  const recent = a.lookAt >= b.lookAt ? a : b
  const best = { ...a.best }
  for (const [k, v] of Object.entries(b.best)) best[k] = Math.max(best[k] ?? 0, v)
  const mastery = { ...a.mastery }
  for (const [k, v] of Object.entries(b.mastery)) if (!mastery[k] || v.t > mastery[k].t) mastery[k] = v
  return {
    owner: a.owner ?? b.owner, xp: Math.max(a.xp, b.xp), earned: Math.max(a.earned, b.earned),
    owned: [...new Set([...a.owned, ...b.owned])], rounds: Math.max(a.rounds, b.rounds),
    right: Math.max(a.right, b.right), asked: Math.max(a.asked, b.asked), best, mastery,
    theme: recent.theme, frame: recent.frame, avatar: recent.avatar, lang: recent.lang, lookAt: recent.lookAt,
  }
}

export interface Answer { id: number; points: number; clean: boolean }
/** Applique une réponse : juste sans aide +1, juste avec aide = stable (au moins 1), raté −2. */
export function applyAnswer(s: Save, a: Answer, now = Date.now()): Save {
  const l = s.mastery[a.id]?.l ?? 0
  const next = a.points === 0 ? Math.max(0, l - 2) : a.clean ? Math.min(5, l + 1) : Math.max(1, l)
  return {
    ...s, xp: s.xp + Math.round(a.points / 5), earned: s.earned + Math.round(a.points / 20),
    asked: s.asked + 1, right: s.right + (a.points > 0 ? 1 : 0), mastery: { ...s.mastery, [a.id]: { l: next, t: now } },
  }
}

const KEY = 'pokesearch:save'
const OLD_KEY = 'kileki:save' // premier nom de l’appli : la progression déjà faite est reprise
export function load(): Save {
  try { return { ...emptySave(), ...JSON.parse(localStorage.getItem(KEY) ?? localStorage.getItem(OLD_KEY) ?? '{}') } } catch { return emptySave() }
}
export function store(s: Save) { try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* stockage plein ou bloqué */ } }
