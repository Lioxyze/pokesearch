// Pokémon mystère : un par créneau de 5 heures (9 h, 14 h, 19 h), jamais la nuit.
import { ALL, SETS, type Species } from './data'
import { bump, dayKey, finishRound } from './achievements'
import { applyAnswer, type Answer, type Save } from './save'

export const SLOTS = [9, 14, 19]
const key = (t: number, h: number) => `${dayKey(t)}-${String(h).padStart(2, '0')}`
export function slotOf(now = Date.now()) {
  const d = new Date(now), h = SLOTS.filter((x) => x <= d.getHours()).at(-1)
  return h ? key(now, h) : key(new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1, 12).getTime(), 19)
}
export function upcomingSlots(now: number, count: number): number[] {
  const d = new Date(now), out: number[] = []
  for (let day = 0; out.length < count; day++) for (const h of SLOTS) {
    const t = new Date(d.getFullYear(), d.getMonth(), d.getDate() + day, h).getTime()
    if (t > now && out.length < count) out.push(t)
  }
  return out
}
export const mysteryReady = (s: Save, now = Date.now()) => s.mystery < slotOf(now)
export const nextHour = (now = Date.now()) => new Date(upcomingSlots(now, 1)[0]).getHours()
/** Parmi les 151 premiers et ceux déjà rencontrés, pour rester faisable. */
export function mysteryMon(s: Save, now = Date.now()): Species {
  const pool = [...SETS[0].pool, ...ALL.filter((p) => p.id > 151 && s.mastery[p.id])]
  let h = 7
  for (const c of slotOf(now)) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return pool[h % pool.length]
}
/** En plus des gains normaux (5 pièces, 20 XP). Doublé en venant de la notification. */
export const mysteryGain = (points: number, fromNotif: boolean) => Math.round((points / 100) * (fromNotif ? 80 : 40))
export function answerMystery(s: Save, a: Answer, fromNotif: boolean, now = Date.now()): Save {
  if (!mysteryReady(s, now)) return s
  const gain = mysteryGain(a.points, fromNotif), next = finishRound(applyAnswer(s, a, now), false, now)
  return { ...(a.points ? bump(next, { mystery: 1 }, now) : next), mystery: slotOf(now), earned: next.earned + gain, xp: next.xp + gain * 2 }
}
