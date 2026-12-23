// Génère src/species.json depuis PokéAPI : uniquement des faits (noms, génération, types, évolutions).
import { writeFileSync } from 'node:fs'
const query = `{ pokemonspecies(order_by:{id:asc}) { id generation_id evolves_from_species_id
  pokemonspeciesnames(where:{language:{name:{_in:["fr","en"]}}}) { name language { name } }
  pokemons(where:{is_default:{_eq:true}}) { pokemontypes(order_by:{slot:asc}) { type { name } } } } }`
const res = await fetch('https://graphql.pokeapi.co/v1beta2', {
  method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query }),
})
const { data, errors } = await res.json()
if (errors) throw new Error(JSON.stringify(errors))
const out = data.pokemonspecies.map((s) => {
  const name = (l) => s.pokemonspeciesnames.find((n) => n.language.name === l)?.name
  if (!name('fr') || !name('en')) throw new Error(`Nom manquant : ${s.id}`)
  return { id: s.id, fr: name('fr'), en: name('en'), gen: s.generation_id, from: s.evolves_from_species_id,
    types: s.pokemons[0].pokemontypes.map((t) => t.type.name) }
})
writeFileSync(new URL('../src/species.json', import.meta.url), '[\n' + out.map((s) => JSON.stringify(s)).join(',\n') + '\n]\n')
console.log(out.length, 'espèces')
