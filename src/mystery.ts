// Pokémon mystère : le suivant est prêt deux heures après le dernier. Les rappels tombent à des heures au hasard.
import { ALL, SETS, type Species } from './data'
import { bump, dayKey, finishRound } from './achievements'
import { applyAnswer, type Answer, type Save } from './save'

const HOUR = 3600_000, WAIT = 2 * HOUR
/** Date du dernier mystère joué, en texte qui se trie : « 2026-12-24-10:35 ». La version 1.4 écrivait « 2026-12-24-09 ». */
export const stamp = (t: number) => `${dayKey(t)}-${[new Date(t).getHours(), new Date(t).getMinutes()].map((n) => String(n).padStart(2, '0')).join(':')}`
export function lastMystery(mystery: string): number {
  const m = /^(\d+)-(\d+)-(\d+)-(\d+)(?::(\d+))?$/.exec(mystery)
  return m ? new Date(+m[1], +m[2] - 1, +m[3], +m[4], +(m[5] ?? 0)).getTime() : 0
}
export const mysteryReady = (s: Save, now = Date.now()) => now >= lastMystery(s.mystery) + WAIT
export function nextTime(s: Save) {
  const d = new Date(lastMystery(s.mystery) + WAIT)
  return `${d.getHours()}\u00a0h\u00a0${String(d.getMinutes()).padStart(2, '0')}`
}
/** Heures au hasard, entre 9 h et 21 h : 2 h à 3 h 30 après la dernière ouverture, puis environ trois par jour.
 *  Après deux jours d'absence, un rappel par jour ; après une semaine, un tous les trois jours. */
export function reminderTimes(now: number, mystery: string, count: number, rand = Math.random): number[] {
  const start = Math.max(now, lastMystery(mystery)), out: number[] = []
  let t = start + WAIT + rand() * 1.5 * HOUR
  while (out.length < count) {
    const d = new Date(t), h = d.getHours()
    if (h < 9 || h >= 21) t = new Date(d.getFullYear(), d.getMonth(), d.getDate() + (h >= 21 ? 1 : 0), 9).getTime() + rand() * 2 * HOUR
    out.push(t)
    const away = (t - start) / HOUR
    t += (away < 48 ? 4 + rand() * 2.5 : away < 168 ? 20 + rand() * 8 : 68 + rand() * 8) * HOUR
  }
  return out
}
/** Parmi les 151 premiers et ceux déjà rencontrés, pour rester faisable. */
export function mysteryMon(s: Save): Species {
  const pool = [...SETS[0].pool, ...ALL.filter((p) => p.id > 151 && s.mastery[p.id])]
  let h = 7
  for (const c of `m${s.mystery}`) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return pool[h % pool.length]
}
/** En plus des gains normaux (5 pièces, 20 XP). Doublé en venant de la notification. */
export const mysteryGain = (points: number, fromNotif: boolean) => Math.round((points / 100) * (fromNotif ? 80 : 40))
export function answerMystery(s: Save, a: Answer, fromNotif: boolean, now = Date.now()): Save {
  if (!mysteryReady(s, now)) return s
  const gain = mysteryGain(a.points, fromNotif), next = finishRound(applyAnswer(s, a, now), false, now)
  return { ...(a.points ? bump(next, { mystery: 1 }, now) : next), mystery: stamp(now), earned: next.earned + gain, xp: next.xp + gain * 2 }
}
