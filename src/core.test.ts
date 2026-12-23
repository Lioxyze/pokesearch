import { describe, expect, it } from 'vitest'
import { ALL, BY_ID, SETS, evolutionsOf, familyOf } from './data'
import { check, evoQuestion, hasEvoQuestion, hintOrder, nameScore, pick, slots, startingHints } from './quiz'
import { decide } from './update'
import { applyAnswer, coins, emptySave, levelOf, merge } from './save'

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
