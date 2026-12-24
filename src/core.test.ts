import { describe, expect, it } from 'vitest'
import { ALL, BY_ID, SETS, evolutionsOf, familyOf } from './data'
import { check, evoQuestion, hasEvoQuestion, hintOrder, nameScore, pick, slots, startingHints } from './quiz'
import { LEVELS, ZONES, bossTeam, isBoss, isOpen, levelPool, zonePool } from './adventure'
import { humanPace } from './cloud'
import { decide } from './update'
import { applyAnswer, cleanNick, coins, emptySave, publicStats, levelOf, merge } from './save'

describe('données', () => {
  it('151 premiers et ensembles non vides', () => {
    expect(SETS[0].pool.length).toBe(151)
    expect(SETS.every((s) => s.pool.length > 50)).toBe(true)
    expect(SETS.filter((s) => s.id !== 'all').reduce((n, s) => n + s.pool.length, 0)).toBe(ALL.length)
  })
  it('familles', () => expect(familyOf(26).map((st) => st.map((s) => s.fr))).toEqual([['Pichu'], ['Pikachu'], ['Raichu']]))
})
describe('nom', () => {
  it('tolère accents, casse, ponctuation', () => {
    expect(check('m mime', 'M. Mime')).toBe('ok')
    expect(check('EVOLI', 'Évoli')).toBe('ok')
    expect(check('nidoran', 'Nidoran♀')).toBe('ok')
    expect(check('bulbizare', 'Bulbizarre')).toBe('close')
    expect(check('', 'Mew')).toBe('no')
    expect(check('salameche', 'Mew')).toBe('no')
  })
  it('les indices vont jusqu’au nom complet, pour tous', () => {
    for (const s of ALL) for (const n of [s.fr, s.en]) {
      const o = hintOrder(n)
      expect(slots(n, o, startingHints(o.length)).some((x) => !x.shown)).toBe(true)
      expect(slots(n, o, o.length).every((x) => x.shown)).toBe(true)
      expect(nameScore(o.length, startingHints(o.length))).toBe(100)
      expect(nameScore(o.length, o.length)).toBe(0)
      expect(check(n, n)).toBe('ok')
    }
  })
})
describe('évolutions', () => {
  it('une seule bonne réponse parmi 4 choix différents', () => {
    for (const set of SETS) for (const s of set.pool.filter((p) => hasEvoQuestion(p, set.pool))) {
      const q = evoQuestion(s, set.pool)
      expect(q.choices.length).toBe(4)
      expect(new Set(q.choices).size).toBe(4)
      const good = q.choices.filter((c) => q.kind === 'prev' ? c?.id === s.from : c ? evolutionsOf(s.id).includes(c) : !evolutionsOf(s.id).length)
      expect(good).toEqual([q.answer])
    }
  })
  it('Raichu n’évolue pas', () => expect(evolutionsOf(26)).toEqual([]))
})
it('mise à jour de l’appli', () => {
  const r = { build: 12, native: 1, file: '', sha256: '' }
  expect(decide(r, 11, 1, [])).toBe('get')
  expect(decide(r, 12, 1, [])).toBe('none')
  expect(decide(r, 13, 1, [])).toBe('none')
  expect(decide(r, 11, 1, ['12'])).toBe('none') // version qui a planté : pas de boucle
  expect(decide({ ...r, native: 2 }, 11, 1, [])).toBe('apk')
})
it('classement : pseudo nettoyé, chiffres dans les limites des règles', () => {
  expect(cleanNick(' <Lioxys> é ')).toBe('Lioxyse')
  expect(humanPace({ known: 900, badges: 14 }, null, 0)).toEqual({ known: 150, badges: 2 })
  expect(humanPace({ known: 900, badges: 14 }, { known: 10, badges: 0 }, 90_000)).toEqual({ known: 25, badges: 1 })
  expect(cleanNick('x'.repeat(40)).length).toBe(16)
  const p = publicStats({ ...emptySave(), nick: 'Red', asked: 10, right: 10, mastery: { 1: { l: 4, t: 0 }, 2: { l: 3, t: 0 } } })
  expect(p).toMatchObject({ name: 'Red', known: 1, rate: 0, badges: 0 })
})
describe('aventure', () => {
  it('chaque Pokémon apparaît une seule fois, 8 ou 9 par niveau', () => {
    const pools = Array.from({ length: LEVELS }, (_, i) => i + 1).filter((n) => !isBoss(n)).map(levelPool)
    expect(new Set(pools.flat().map((s) => s.id)).size).toBe(1025)
    expect(pools.flat().length).toBe(1025)
    expect(pools.every((p) => p.length === 8 || p.length === 9)).toBe(true)
  })
  it('chaque arène aligne 6 Pokémon différents de sa zone', () => ZONES.forEach((_, z) => {
    const team = bossTeam(z), pool = new Set(zonePool(z))
    expect(new Set(team).size).toBe(6)
    expect(team.every((s) => pool.has(s))).toBe(true)
  }))
  it('déblocage, badges, pièces et fusion entre téléphones', () => {
    expect(isOpen({}, 1)).toBe(true)
    expect(isOpen({}, 2)).toBe(false)
    const a = { ...emptySave(), adventure: { 1: 3, 2: 1 } }, b = { ...emptySave(), adventure: { 1: 1, 2: 2, 10: 1 } }
    const m = merge(a, b)
    expect(m.adventure).toEqual({ 1: 3, 2: 2, 10: 1 })
    expect(coins(m)).toBe(100)
  })
})
it('remise à zéro : l’ancienne partie ne revient pas', () => {
  const old = { ...emptySave(), owner: 'u', xp: 480, earned: 900, nick: 'Lioxys', adventure: { 1: 3 }, lookAt: 9 }, fresh = { ...emptySave(), owner: 'u', epoch: 1 }
  for (const m of [merge(old, fresh), merge(fresh, old)]) expect(m).toEqual({ ...fresh, nick: 'Lioxys' })
})
describe('progression', () => {
  it('tirage sans doublon', () => expect(new Set(pick(SETS[0].pool, 151, () => 5)).size).toBe(151))
  it('niveaux', () => { expect(levelOf(0).level).toBe(1); expect(levelOf(100).level).toBe(2); expect(levelOf(299).into).toBe(199) })
  it('fusion : garde le meilleur et les achats', () => {
    const a = applyAnswer(emptySave(), { id: 1, points: 100, clean: true }, 10)
    const b = { ...emptySave(), earned: 200, owned: [...emptySave().owned, 'lagon'] }
    const m = merge(a, b)
    expect(m.xp).toBe(20); expect(coins(m)).toBe(50); expect(m.mastery[1].l).toBe(1)
  })
  it('espèces reliées', () => expect(ALL.every((s) => !s.from || BY_ID.has(s.from))).toBe(true))
})
