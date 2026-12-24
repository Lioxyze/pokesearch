import type { Lang } from './data'
import { badgesOf, type Progress } from './adventure'

export interface Mastery { l: number; t: number } // niveau 0 à 5, date du dernier essai
export interface Save {
  epoch: number // +1 à chaque remise à zéro : la partie la plus récente remplace alors l'ancienne sur tous les appareils
  owner: string | null // compte Google auquel appartient cette progression
  xp: number
  earned: number // pièces gagnées au total ; le solde se déduit des achats
  owned: string[]
  rounds: number; right: number; asked: number
  best: Record<string, number>
  mastery: Record<string, Mastery>
  adventure: Progress
  theme: string; frame: string; avatar: string; back: string; deco: string; win: string; lang: Lang
  nick: string // pseudo du classement, unique et obligatoire après la connexion
  lookAt: number // date du dernier changement de réglage
}

export interface Item { id: string; kind: 'theme' | 'frame' | 'avatar' | 'back' | 'deco' | 'win'; name: string; price: number; look: string }
export const ITEMS: Item[] = [
  { id: 'nuit', kind: 'theme', name: 'Lavande', price: 0, look: '#b9a5ff' },
  { id: 'jour', kind: 'theme', name: 'Menthe', price: 0, look: '#7ee0cf' },
  { id: 'lagon', kind: 'theme', name: 'Ciel', price: 150, look: '#8fb4f2' },
  { id: 'braise', kind: 'theme', name: 'Corail', price: 300, look: '#ff9d8a' },
  { id: 'foret', kind: 'theme', name: 'Feuille', price: 300, look: '#94d6a0' },
  { id: 'bonbon', kind: 'theme', name: 'Bonbon', price: 500, look: '#ff9ebb' },
  { id: 'soleil', kind: 'theme', name: 'Soleil', price: 500, look: '#f2d36e' },
  { id: 'rubis', kind: 'theme', name: 'Rubis', price: 800, look: '#ff7f8f' },
  { id: 'uni', kind: 'back', name: 'Nuit calme', price: 0, look: '' },
  { id: 'etoiles', kind: 'back', name: 'Étoiles', price: 200, look: '' },
  { id: 'cartes', kind: 'back', name: 'Losanges', price: 300, look: '' },
  { id: 'ocean', kind: 'back', name: 'Grand bleu', price: 400, look: '' },
  { id: 'aurore', kind: 'back', name: 'Aurore', price: 700, look: '' },
  { id: 'aucune', kind: 'deco', name: 'Aucune', price: 0, look: '' },
  { id: 'guirlande', kind: 'deco', name: 'Guirlande', price: 250, look: '' },
  { id: 'neige', kind: 'deco', name: 'Neige', price: 250, look: '' },
  { id: 'bulles', kind: 'deco', name: 'Bulles', price: 300, look: '' },
  { id: 'feuilles', kind: 'deco', name: 'Feuilles', price: 350, look: '' },
  { id: 'petales', kind: 'deco', name: 'Pétales', price: 400, look: '' },
  { id: 'braises', kind: 'deco', name: 'Braises', price: 500, look: '' },
  { id: 'filantes', kind: 'deco', name: 'Étoiles filantes', price: 700, look: '' },
  { id: 'fete', kind: 'deco', name: 'Grande fête', price: 1200, look: '' },
  { id: 'aucun', kind: 'win', name: 'Aucun', price: 0, look: '' },
  { id: 'etincelles', kind: 'win', name: 'Étincelles', price: 150, look: '' },
  { id: 'coeurs', kind: 'win', name: 'Cœurs', price: 300, look: '' },
  { id: 'confettis', kind: 'win', name: 'Confettis', price: 400, look: '' },
  { id: 'cristaux', kind: 'win', name: 'Cristaux', price: 800, look: '' },
  { id: 'simple', kind: 'frame', name: 'Cadre simple', price: 0, look: '' },
  { id: 'pointille', kind: 'frame', name: 'Couture', price: 100, look: '' },
  { id: 'double', kind: 'frame', name: 'Double trait', price: 200, look: '' },
  { id: 'arcenciel', kind: 'frame', name: 'Arc-en-ciel', price: 600, look: '' },
  { id: 'givre', kind: 'frame', name: 'Givre', price: 350, look: '' },
  { id: 'magma', kind: 'frame', name: 'Magma', price: 450, look: '' },
  { id: 'galaxie', kind: 'frame', name: 'Galaxie', price: 900, look: '' },
  { id: 'or', kind: 'frame', name: 'Or massif', price: 1500, look: '' },
  { id: 'a-smile', kind: 'avatar', name: 'Étoile', price: 0, look: '' },
  { id: 'a-fox', kind: 'avatar', name: 'Flamme', price: 80, look: '' },
  { id: 'a-frog', kind: 'avatar', name: 'Feuille', price: 80, look: '' },
  { id: 'a-ghost', kind: 'avatar', name: 'Lune', price: 150, look: '' },
  { id: 'a-robot', kind: 'avatar', name: 'Éclair', price: 150, look: '' },
  { id: 'a-coeur', kind: 'avatar', name: 'Cœur', price: 100, look: '' },
  { id: 'a-vague', kind: 'avatar', name: 'Vague', price: 200, look: '' },
  { id: 'a-soleil', kind: 'avatar', name: 'Soleil', price: 250, look: '' },
  { id: 'a-planete', kind: 'avatar', name: 'Planète', price: 600, look: '' },
  { id: 'a-dragon', kind: 'avatar', name: 'Cristal', price: 400, look: '' },
  { id: 'p-25', kind: 'avatar', name: 'Pikachu', price: 200, look: '' },
  { id: 'p-133', kind: 'avatar', name: 'Évoli', price: 200, look: '' },
  { id: 'p-1', kind: 'avatar', name: 'Bulbizarre', price: 150, look: '' },
  { id: 'p-4', kind: 'avatar', name: 'Salamèche', price: 150, look: '' },
  { id: 'p-7', kind: 'avatar', name: 'Carapuce', price: 150, look: '' },
  { id: 'p-143', kind: 'avatar', name: 'Ronflex', price: 300, look: '' },
  { id: 'p-94', kind: 'avatar', name: 'Ectoplasma', price: 350, look: '' },
  { id: 'p-448', kind: 'avatar', name: 'Lucario', price: 400, look: '' },
  { id: 'p-6', kind: 'avatar', name: 'Dracaufeu', price: 600, look: '' },
  { id: 'p-384', kind: 'avatar', name: 'Rayquaza', price: 900, look: '' },
  { id: 'p-151', kind: 'avatar', name: 'Mew', price: 1200, look: '' },
  { id: 'p-150', kind: 'avatar', name: 'Mewtwo', price: 1500, look: '' },
  { id: 'a-crown', kind: 'avatar', name: 'Couronne', price: 1000, look: '' },
]
const PRICE = new Map(ITEMS.map((i) => [i.id, i.price]))

export const emptySave = (): Save => ({
  epoch: 0, owner: null, xp: 0, earned: 0, owned: ITEMS.filter((i) => !i.price).map((i) => i.id), rounds: 0, right: 0, asked: 0,
  best: {}, mastery: {}, adventure: {}, theme: 'nuit', frame: 'simple', avatar: 'a-smile', back: 'uni', deco: 'aucune', win: 'aucun', nick: '', lang: 'fr', lookAt: 0,
})

export const coins = (s: Save) => Math.max(0, s.earned + 100 * badgesOf(s.adventure).length - s.owned.reduce((sum, id) => sum + (PRICE.get(id) ?? 0), 0))

const xpFor = (level: number) => 50 * level * (level - 1) // niv. 2 : 100, niv. 3 : 300, niv. 4 : 600…
export function levelOf(xp: number) {
  let level = 1
  while (xp >= xpFor(level + 1)) level++
  return { level, into: xp - xpFor(level), need: xpFor(level + 1) - xpFor(level) }
}

/** Fusionne deux appareils sans jamais faire reculer la progression. */
export function merge(a: Save, b: Save): Save {
  if (a.epoch !== b.epoch) {
    const [now, old] = a.epoch > b.epoch ? [a, b] : [b, a]
    return { ...now, owner: a.owner ?? b.owner, nick: now.nick || old.nick }
  }
  const recent = a.lookAt >= b.lookAt ? a : b
  const best = { ...a.best }
  for (const [k, v] of Object.entries(b.best)) best[k] = Math.max(best[k] ?? 0, v)
  const mastery = { ...a.mastery }
  for (const [k, v] of Object.entries(b.mastery)) if (!mastery[k] || v.t > mastery[k].t) mastery[k] = v
  const adventure = { ...a.adventure }
  for (const [k, v] of Object.entries(b.adventure)) adventure[k] = Math.max(adventure[k] ?? 0, v)
  return {
    ...b, ...a, // un champ ajouté par une version plus récente n'est pas perdu
    owner: a.owner ?? b.owner, xp: Math.max(a.xp, b.xp), earned: Math.max(a.earned, b.earned),
    owned: [...new Set([...a.owned, ...b.owned])], rounds: Math.max(a.rounds, b.rounds),
    right: Math.max(a.right, b.right), asked: Math.max(a.asked, b.asked), best, mastery, adventure,
    theme: recent.theme, frame: recent.frame, avatar: recent.avatar, back: recent.back, deco: recent.deco, win: recent.win, nick: recent.nick || a.nick || b.nick, lang: recent.lang, lookAt: recent.lookAt,
  }
}

/** Chiffres publics du classement. La réussite compte à partir de 50 réponses. */
export function publicStats(s: Save) {
  return {
    name: s.nick, avatar: s.avatar, known: Object.values(s.mastery).filter((m) => m.l >= 4).length, badges: badgesOf(s.adventure).length,
    rate: s.asked >= 50 ? Math.round((100 * s.right) / s.asked) : 0,
  }
}
export const cleanNick = (v: string) => v.normalize('NFD').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 16)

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
