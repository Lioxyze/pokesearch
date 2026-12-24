import { BY_ID, evolutionsOf, type Species } from './data'

export type Rng = () => number
const isLetter = (c: string) => /[\p{L}\p{N}]/u.test(c)

/** « M. Mime », « m mime » et « MMIME » sont la même réponse. ♀ et ♂ sont facultatifs. */
export const normalize = (s: string) =>
  s.toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').normalize('NFD').replace(/[^a-z0-9]/g, '')

export function shuffle<T>(list: T[], rng: Rng = Math.random): T[] {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
  return a
}

function distance(a: string, b: string) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    row = next
  }
  return row[b.length]
}

export type Verdict = 'ok' | 'close' | 'no'
export function check(guess: string, name: string): Verdict {
  const g = normalize(guess), n = normalize(name)
  if (g === n) return 'ok'
  return g && distance(g, n) <= (n.length >= 8 ? 2 : 1) ? 'close' : 'no'
}

/** Ordre de révélation : la première lettre, puis les autres au hasard. */
export function hintOrder(name: string, rng: Rng = Math.random): number[] {
  const letters = [...name].flatMap((c, i) => (isLetter(c) ? [i] : []))
  return [letters[0], ...shuffle(letters.slice(1), rng)]
}
export const startingHints = (letters: number) => Math.max(1, Math.round(letters * 0.25))

export interface Slot { char: string; shown: boolean }
export function slots(name: string, order: number[], revealed: number): Slot[] {
  const open = new Set(order.slice(0, revealed))
  return [...name].map((char, i) => ({ char, shown: !isLetter(char) || open.has(i) }))
}

/** 100 points sans aide ; chaque lettre demandée en retire, avec un minimum de 10. */
export function nameScore(letters: number, revealed: number) {
  const start = startingHints(letters)
  if (revealed >= letters) return 0
  const part = (revealed - start) / Math.max(1, letters - start)
  return Math.max(10, Math.round((100 * (1 - part)) / 5) * 5)
}

export interface EvoQuestion {
  kind: 'next' | 'prev'
  subject: Species
  answer: Species | null // null = « Il n'évolue pas »
  choices: (Species | null)[]
}

/** Questions possibles pour une espèce, en restant dans la sélection choisie. */
function evoOptions(s: Species, inPool: Set<number>): { kind: 'next' | 'prev'; answer: Species | null }[] {
  const next = evolutionsOf(s.id)
  const out: { kind: 'next' | 'prev'; answer: Species | null }[] =
    next.filter((n) => inPool.has(n.id)).map((answer) => ({ kind: 'next', answer }))
  if (s.from && inPool.has(s.from)) out.push({ kind: 'prev', answer: BY_ID.get(s.from)! })
  if (!next.length) out.push({ kind: 'next', answer: null })
  return out
}
export const hasEvoQuestion = (s: Species, pool: Species[]) => evoOptions(s, new Set(pool.map((p) => p.id))).length > 0

export function evoQuestion(subject: Species, pool: Species[], rng: Rng = Math.random): EvoQuestion {
  const options = evoOptions(subject, new Set(pool.map((p) => p.id)))
  const { kind, answer } = options[Math.floor(rng() * options.length)]
  const banned = new Set([subject.id, subject.from, ...evolutionsOf(subject.id).map((n) => n.id)])
  const candidates = shuffle(pool.filter((p) => !banned.has(p.id)), rng)
  const similar = candidates.filter((c) => c.types.some((t) => subject.types.includes(t)))
  const wrong = [...new Set([...similar.slice(0, 2), ...candidates])]
  const real = answer ? [answer, ...wrong.slice(0, kind === 'next' ? 2 : 3)] : wrong.slice(0, 3)
  const choices: (Species | null)[] = shuffle(real, rng)
  if (kind === 'next') choices.push(null)
  return { kind, subject, answer, choices }
}

/** Tirage sans doublon : moins un Pokémon est maîtrisé (0 à 5), plus il a de chances de sortir. */
/** Révision espacée : plus un nom est maîtrisé, plus il revient tard (en jours, par niveau 0 à 5). */
const REST = [0, 1, 2, 4, 7, 21]
export function dueNames(mastery: Record<string, { l: number; t: number }>, now = Date.now()): number[] {
  return Object.entries(mastery).map(([id, m]) => [Number(id), (now - m.t) / 864e5 - REST[m.l]] as const).filter(([, late]) => late >= 0).sort((a, b) => b[1] - a[1]).map(([id]) => id)
}
export function pick(pool: Species[], count: number, mastery: (id: number) => number, rng: Rng = Math.random): Species[] {
  return pool
    .map((s) => ({ s, key: Math.pow(rng(), 1 / (6 - mastery(s.id))) }))
    .sort((a, b) => b.key - a.key).slice(0, count).map((x) => x.s)
}
