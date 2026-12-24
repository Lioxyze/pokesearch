import { describe, expect, it } from 'vitest'
import { ALL, BY_ID, SETS, evolutionsOf, familyOf } from './data'
import { check, dueNames, evoQuestion, hasEvoQuestion, hintOrder, nameScore, pick, slots, startingHints } from './quiz'
import { LEVELS, ZONES, bossTeam, isBoss, isOpen, levelPool, zonePool } from './adventure'
import { humanPace } from './cloud'
import { wantsApk, wantsWeb } from './update'
import { ACHIEVEMENTS, DAILY, PERIODS, canClaim, claimDaily, current, finishRound, periodKey, questsOf, settle, streakNow } from './achievements'
import { answerMystery, lastMystery, mysteryMon, mysteryReady, reminderTimes } from './mystery'
import { type Save, ITEMS, hydrate, applyReset, emptyGift, giftNews, myBadges, owns, xpOf, applyAnswer, cleanNick, coins, emptySave, publicStats, levelOf, merge } from './save'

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
  expect([11, 12, 13].map((b) => wantsWeb(r, b, []))).toEqual([true, false, false])
  expect(wantsWeb(r, 11, ['12'])).toBe(false) // version qui a planté : pas de boucle
  const apk = { code: 10500, url: '', sha256: '' }
  expect([10300, 10400, 10500].map((c) => wantsApk({ ...r, apk }, c))).toEqual([true, true, false])
  expect(wantsApk(r, 10300)).toBe(false)
  expect(wantsWeb({ ...r, apk }, 11, [])).toBe(true) // une vieille APK reçoit quand même le jeu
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
  for (const m of [merge(old, fresh), merge(fresh, old)]) expect(m).toEqual(fresh)
})
it('cadeaux de l’admin : pièces, XP, objets gratuits, reprise', () => {
  const s = { ...emptySave(), earned: 100, xp: 50, owned: ['a-fox'] }
  expect(coins(s)).toBe(20)
  expect(owns(s, 'aurore')).toBe(false)
  const g = { ...s, gift: { ...emptyGift(), coins: 500, xp: 1000, shop: true, levels: true } }
  expect(coins(g)).toBe(600) // un objet offert n'est plus décompté
  expect(xpOf(g)).toBe(1050)
  expect(owns(g, 'aurore')).toBe(true)
  expect(coins({ ...s, gift: { ...emptyGift(), coins: -999 } })).toBe(0)
  expect(giftNews(s.gift, g.gift)).toBe('500 pièces, 1000 XP, toute la boutique, tous les niveaux')
  expect(giftNews(g.gift, g.gift)).toBe('')
  expect(giftNews(g.gift, emptyGift())).toBe('')
})
it('admin : badge offert, remise à zéro appliquée une seule fois partout', () => {
  const s = { ...emptySave(), owner: 'u', nick: 'Pote', xp: 900, done: ['known-1'], adventure: { 10: 2 } }
  expect(myBadges({ ...s, gift: { ...emptyGift(), badges: [0, 3] } })).toEqual([0, 3])
  const order = { ...emptyGift(), resets: 1 }, zero = applyReset(s, order)
  expect(zero).toMatchObject({ xp: 0, done: [], nick: 'Pote', owner: 'u', epoch: 1, resets: 1 })
  expect(applyReset({ ...zero, xp: 5 }, order).xp).toBe(5)
  expect(merge(s, zero).xp).toBe(0) // un autre téléphone ne ramène pas l'ancienne partie
  expect(applyReset(s, { ...order, keepNick: false }).nick).toBe('')
})
it('une sauvegarde ancienne ou incomplète s’ouvre toujours', () => {
  const { gift: _g, day: _d, streak: _s, done: _o, friends: _f, show: _h, ...v13 } = { ...emptySave(), xp: 480 }
  const half = { ...v13, gift: { coins: 5, xp: 0, shop: true, levels: false, items: [] } } as unknown as Save
  for (const raw of [v13, half, {}, null]) {
    const s = hydrate(raw as Partial<Save>)
    expect(myBadges(s)).toEqual([]); expect(coins(s)).toBeGreaterThanOrEqual(0)
    expect(settle(merge(s, emptySave())).won).toEqual([]); expect(publicStats(s).ach).toBe(0)
  }
  expect(hydrate(half)).toMatchObject({ xp: 480, gift: { coins: 5, shop: true, badges: [] } })
})
describe('succès et quêtes', () => {
  const T = new Date(2026, 5, 10, 12).getTime(), DAY = 864e5
  it('identifiants uniques, Pokémon réels, objectifs possibles', () => {
    expect(new Set(ACHIEVEMENTS.map((a) => a.id)).size).toBe(ACHIEVEMENTS.length)
    expect(ACHIEVEMENTS.every((a) => BY_ID.has(a.mon) && a.goal > 0 && a.reward > 0)).toBe(true)
    const all = { ...emptySave(), rounds: 1e5, right: 1e5, xp: 1e7, streak: { n: 200, last: '', best: 200 }, owned: ITEMS.map((i) => i.id),
      mastery: Object.fromEntries(ALL.map((p) => [p.id, { l: 5, t: 1 }])), adventure: Object.fromEntries(Array.from({ length: LEVELS }, (_, i) => [i + 1, 3])) }
    expect(settle(all, T).save.done.length).toBe(ACHIEVEMENTS.length)
  })
  it('trois missions différentes par période, identifiants uniques', () => {
    for (const p of PERIODS) for (let i = 0; i < 70; i++) expect(new Set(questsOf(p, T + i * DAY).map((q) => q.id)).size).toBe(3)
    expect(periodKey('week', new Date(2026, 5, 14, 23).getTime())).toBe('2026-06-08') // dimanche : semaine du lundi 8
    expect(periodKey('week', new Date(2026, 5, 15, 0).getTime())).toBe('2026-06-15')
  })
  it('semaine et mois continuent quand le jour change', () => {
    let s = finishRound(emptySave(), true, T)
    s = finishRound(finishRound(s, true, T + DAY), false, T + DAY)
    expect(current(s, 'day', T + DAY)).toMatchObject({ rounds: 2, days: 1 })
    expect(current(s, 'week', T + DAY)).toMatchObject({ rounds: 3, days: 2, levels: 2 })
    expect(current(s, 'month', T + DAY).days).toBe(2)
    expect(current(s, 'week', T + 7 * DAY).rounds).toBe(0)
  })
  it('récompense de connexion : une par jour, même avec deux téléphones', () => {
    let s = claimDaily(emptySave(), T)
    expect(s.earned).toBe(DAILY[0]); expect(claimDaily(s, T)).toBe(s); expect(canClaim(merge(emptySave(), s), T)).toBe(false)
    for (let i = 1; i <= 7; i++) s = claimDaily(s, T + i * 2 * DAY)
    expect(s.earned).toBe(DAILY.reduce((a, b) => a + b, 0) + DAILY[0])
  })
  it('Pokémon mystère : prêt deux heures après le dernier, doublé par la notification', () => {
    const s0 = emptySave(), a = { id: mysteryMon(s0).id, points: 100, clean: true }
    const app = answerMystery(s0, a, false, T), notif = answerMystery(s0, a, true, T)
    expect([app.earned, notif.earned]).toEqual([45, 85])
    expect(answerMystery(app, a, true, T)).toBe(app); expect(app.week.mystery).toBe(1)
    expect([mysteryReady(app, T + 1.9 * 3600_000), mysteryReady(app, T + 2 * 3600_000)]).toEqual([false, true])
    expect(lastMystery('2026-06-10-09')).toBe(new Date(2026, 5, 10, 9).getTime()) // sauvegarde de la 1.4
    expect(lastMystery('')).toBe(0)
    expect(answerMystery(s0, { ...a, points: 0, clean: false }, true, T)).toMatchObject({ earned: 0, day: { mystery: 0 } })
  })
  it('rappels : après la dernière ouverture, jamais la nuit, puis de plus en plus rares', () => {
    const H = 3600_000
    for (let h = 0; h < 24; h++) for (let k = 0; k < 50; k++) {
      const now = new Date(2026, 5, 10, h, 7).getTime(), r = reminderTimes(now, '', 16)
      for (const x of r) { const hour = new Date(x).getHours(); expect(hour).toBeGreaterThanOrEqual(9); expect(hour).toBeLessThan(21) }
      expect(r[0] - now).toBeGreaterThanOrEqual(2 * H)
      expect(r.slice(1).every((x, i) => x - r[i] >= 2 * H)).toBe(true) // chaque rappel trouve un mystère prêt
      if (h === 8) expect(r[0] - now).toBeLessThanOrEqual(3.5 * H)
      expect(r.some((x) => x - now > 48 * H && x - now < 84 * H)).toBe(true) // relance après deux jours
      expect(r.at(-1)! - now).toBeGreaterThan(9 * 24 * H)
    }
    const now = new Date(2026, 5, 10, 10).getTime()
    expect(reminderTimes(now, '2026-06-10-12:00', 1)[0]).toBeGreaterThanOrEqual(new Date(2026, 5, 10, 14).getTime())
  })
  it('révision : les noms reviennent de plus en plus tard', () => {
    const m = { 1: { l: 0, t: T }, 2: { l: 2, t: T - 3 * DAY }, 3: { l: 4, t: T - 3 * DAY }, 4: { l: 5, t: T - 30 * DAY } }
    expect(dueNames(m, T)).toEqual([4, 2, 1])
  })
  it('un gain n’est donné qu’une fois', () => {
    let s = emptySave()
    for (let i = 1; i <= 45; i++) s = applyAnswer(s, { id: i, points: 100, clean: true }, T)
    s = finishRound(finishRound(s, true, T), true, T)
    const a = settle(s, T), b = settle(a.save, T)
    expect(a.save.day.done.length).toBe(3)
    expect(coins(a.save) - coins(s)).toBe(a.won.reduce((n, w) => n + w.reward, 0))
    expect(b.won).toEqual([]); expect(b.save).toBe(a.save)
    expect(settle(merge(s, a.save), T).won).toEqual([]) // autre téléphone en retard
  })
  it('un cadeau d’XP ne donne pas de succès', () => expect(settle({ ...emptySave(), gift: { ...emptyGift(), xp: 1e6, badges: [0, 1, 2] } }, T).won).toEqual([]))
  it('série : continue le lendemain, repart après un trou, garde le record', () => {
    let s = finishRound(finishRound(emptySave(), false, T), false, T)
    expect(s.streak.n).toBe(1)
    s = finishRound(s, false, T + DAY); expect(s.streak.n).toBe(2)
    expect(streakNow(s, T + 3 * DAY)).toBe(0)
    s = finishRound(s, false, T + 5 * DAY); expect(s.streak).toMatchObject({ n: 1, best: 2 })
  })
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
