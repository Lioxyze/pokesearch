import raw from './species.json'

export type Lang = 'fr' | 'en'
export interface Species { id: number; fr: string; en: string; gen: number; from: number | null; types: string[] }

export const ALL = raw as Species[]
export const BY_ID = new Map(ALL.map((s) => [s.id, s]))
const NEXT = new Map<number, Species[]>()
for (const s of ALL) if (s.from) NEXT.set(s.from, [...(NEXT.get(s.from) ?? []), s])
export const evolutionsOf = (id: number) => NEXT.get(id) ?? []

/** Famille d'évolution rangée par étape. */
export function familyOf(id: number): Species[][] {
  let root = BY_ID.get(id)!
  while (root.from) root = BY_ID.get(root.from)!
  const stages: Species[][] = []
  for (let stage = [root]; stage.length; stage = stage.flatMap((s) => evolutionsOf(s.id))) stages.push(stage)
  return stages
}

export const REGIONS = ['Kanto', 'Johto', 'Hoenn', 'Sinnoh', 'Unys', 'Kalos', 'Alola', 'Galar', 'Paldea']
export interface QuizSet { id: string; title: string; sub: string; pool: Species[] }
const lastGen = Math.max(...ALL.map((s) => s.gen))
const ofGen = (g: number) => ALL.filter((s) => s.gen === g)
export const SETS: QuizSet[] = [
  { id: 'g1', title: 'Les 151 premiers', sub: 'Génération 1 · Kanto', pool: ofGen(1) },
  { id: 'new', title: 'Les tout nouveaux', sub: `Génération ${lastGen} · ${REGIONS[lastGen - 1]}`, pool: ofGen(lastGen) },
  ...REGIONS.slice(1, lastGen - 1).map((r, i) => ({ id: `g${i + 2}`, title: `Génération ${i + 2}`, sub: r, pool: ofGen(i + 2) })),
  { id: 'all', title: 'Tous les Pokémon', sub: 'Toutes les générations', pool: ALL },
]

export const TYPES: Record<string, [string, string]> = {
  normal: ['Normal', '#8b8d98'], fire: ['Feu', '#e8643c'], water: ['Eau', '#3f87e0'], grass: ['Plante', '#3f9e54'],
  electric: ['Électrik', '#c99700'], ice: ['Glace', '#3aa5b0'], fighting: ['Combat', '#c43d57'], poison: ['Poison', '#9a4fc0'],
  ground: ['Sol', '#b0703a'], flying: ['Vol', '#6d86cf'], psychic: ['Psy', '#e0557f'], bug: ['Insecte', '#7c9420'],
  rock: ['Roche', '#94815a'], ghost: ['Spectre', '#5e5aa8'], dragon: ['Dragon', '#4a5fd0'], dark: ['Ténèbres', '#55505f'],
  steel: ['Acier', '#557f92'], fairy: ['Fée', '#cf62b4'],
}

// Les images ne sont pas embarquées : elles sont chargées depuis PokéAPI à l'affichage.
const IMG = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon'
export const artUrl = (id: number) => `${IMG}/other/official-artwork/${id}.png`
export const thumbUrl = (id: number) => `${IMG}/${id}.png`
