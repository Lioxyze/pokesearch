// Aventure : les 1025 Pokémon répartis en 14 zones de 10 niveaux, des plus connus aux moins connus. Le 10e niveau est une arène.
import { ALL, BY_ID, evolutionsOf, type Species } from './data'

/** Nom, couleur, puis forme du badge (branches, creux). Arènes et badges inventés pour PokéSearch. */
export const ZONES: [string, string, number, number][] = [
  ['Clairière', '#94d6a0', 5, 0.5], ['Rivage', '#8fb4f2', 4, 0.42], ['Volcan', '#ff9d8a', 3, 0.55], ['Orage', '#f2d36e', 8, 0.6], ['Marais', '#7ee0cf', 6, 0.87],
  ['Grotte', '#b9a5ff', 4, 0.71], ['Falaise', '#e8b98a', 7, 0.7], ['Glacier', '#a8def0', 6, 0.38], ['Ruines', '#d9c48f', 8, 0.85], ['Forêt noire', '#7fb58e', 3, 0.8],
  ['Dunes', '#f5b87a', 12, 0.75], ['Temple', '#ff9ebb', 5, 0.81], ['Nébuleuse', '#c59bf5', 10, 0.45], ['Sommet', '#f1efff', 16, 0.8],
]
export const PER_ZONE = 10
export const LEVELS = ZONES.length * PER_ZONE
export const isBoss = (n: number) => n % PER_ZONE === 0
export const zoneOf = (n: number) => Math.floor((n - 1) / PER_ZONE)

const STARS = [25, 6, 1, 4, 7, 133, 150, 151, 143, 39, 52, 54, 94, 149, 9, 3, 129, 130, 131, 132, 50, 58, 59, 37, 38, 104, 26, 2, 5, 8, 10, 12, 16, 18, 19, 23, 24, 27, 35, 36, 40, 41, 43, 53, 55, 60, 63, 65, 66, 68, 74, 77, 78, 79, 81, 92, 93, 95, 105, 106, 107, 113, 115, 116, 120, 123, 134, 135, 136, 144, 145, 146]
const KNOWN = [142, 147, 148, 152, 155, 158, 157, 160, 172, 175, 196, 197, 212, 243, 244, 245, 248, 249, 250, 251, 252, 254, 255, 257, 258, 260, 282, 302, 306, 330, 359, 373, 376, 380, 381, 382, 383, 384, 385, 386, 387, 389, 390, 392, 393, 395, 403, 405, 445, 447, 448, 470, 471, 483, 484, 487, 491, 493, 495, 498, 501, 570, 571, 609, 635, 643, 644, 646, 650, 653, 656, 658, 700, 716, 717, 722, 725, 728, 778, 791, 792, 800, 810, 813, 816, 849, 887, 888, 889, 906, 909, 912, 1007, 1008]
const noise = (id: number) => ((id * 7919) % 1031) / 1031 // mélange toujours identique : un niveau ne change pas d'un jour à l'autre
const first = new Set(STARS), known = new Set(KNOWN)
const rank = (id: number) => (first.has(id) ? noise(id) - 1 : id * (known.has(id) ? 0.35 : 1) + noise(id) * 160)
const ORDER = [...ALL].sort((a, b) => rank(a.id) - rank(b.id))
const NORMAL = ZONES.length * (PER_ZONE - 1)

/** Nouveaux Pokémon d'un niveau normal (8 ou 9). */
export function levelPool(n: number): Species[] {
  const i = n - 1 - zoneOf(n)
  return ORDER.slice(Math.round((i * ORDER.length) / NORMAL), Math.round(((i + 1) * ORDER.length) / NORMAL))
}
export const zonePool = (z: number) => Array.from({ length: PER_ZONE - 1 }, (_, i) => levelPool(z * PER_ZONE + i + 1)).flat()

const finals = (z: number) => zonePool(z).filter((s) => s.from && !evolutionsOf(s.id).length)
/** Champion de l'arène : toujours le même, et le dernier à combattre. */
const CHAMPS = [149, 130, 248, 373, 376, 257, 445, 448, 612, 635, 500, 530, 553, 571, 609, 637, 658, 663, 681, 706, 715, 748, 784, 768, 823, 839, 861, 887, 937, 959, 983, 998, 1000, 936, 923, 911]
export const champion = (z: number): Species => CHAMPS.map((id) => zonePool(z).find((s) => s.id === id)).find(Boolean) ?? finals(z).at(-1) ?? BY_ID.get(150)!
export function bossTeam(z: number, rnd = Math.random): Species[] {
  const champ = champion(z), rest = finals(z).filter((s) => s !== champ)
  const others = (rest.length >= 5 ? rest : zonePool(z).filter((s) => s !== champ)).map((s) => [rnd(), s] as const).sort((a, b) => a[0] - b[0]).map(([, s]) => s)
  return [...others.slice(0, 5), champ]
}

export type Progress = Record<string, number> // niveau → 1 à 3 étoiles
export const HEARTS = 5
export const levelStars = (percent: number) => (percent >= 95 ? 3 : percent >= 75 ? 2 : percent >= 50 ? 1 : 0)
export const bossStars = (hearts: number) => (hearts >= HEARTS ? 3 : hearts >= 3 ? 2 : 1)
export const isOpen = (p: Progress, n: number) => n === 1 || (p[n - 1] ?? 0) > 0
export const badgesOf = (p: Progress) => ZONES.map((_, z) => z).filter((z) => p[(z + 1) * PER_ZONE] > 0)
export function currentLevel(p: Progress) {
  let n = 1
  while (n < LEVELS && p[n] > 0) n++
  return n
}
