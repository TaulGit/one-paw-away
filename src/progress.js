import { levels } from './levels.js'
import { trace, starsCount, LIMIT } from './physics.js'
import { trails } from './session.js'

export const fresh = () => ({
  version: 1,
  records: {},
  daily: null,
  seals: 0,
  settings: { music: true, sound: true, ghost: true, reduced: false, slow: false, trail: 0 },
})
export const earned = (profile) => Object.values(profile.records).reduce((sum, r) => sum + r.stars, 0)
export const finished = (profile) => Object.keys(profile.records).length
export function nextStage(profile) {
  const id = levels.findIndex((l) => !profile.records[l.id])
  return id < 0 ? levels.length : id
}
export const chapterDone = (profile, c) => levels.slice(c * 8, c * 8 + 8).every((l) => profile.records[l.id])
export function best(a, b) {
  if (!a) return b
  if (!b) return a
  return b.stars > a.stars || (b.stars === a.stars && b.tick < a.tick) ? b : a
}
export function record(profile, flight) {
  if (flight.p.end !== 'win' || flight.replay || !flight.practice) return false
  const id = flight.level.id
  if (id > nextStage(profile)) return false
  const p = flight.p
  const rec = { stars: starsCount(p.collected), tick: p.tick, grasp: p.grasp, move: flight.actions.slice() }
  const old = profile.records[id]
  if (best(old, rec) === old) return false
  profile.records[id] = rec
  return true
}
export function dailyBest(profile, day, score) {
  if (
    !profile.daily ||
    profile.daily.day < day ||
    (profile.daily.day === day && score > profile.daily.score)
  ) {
    profile.daily = { day, score }
    return true
  }
  return false
}
function validMove(a) {
  return (
    Array.isArray(a) &&
    (a.length === 1 || (a.length === 3 && Number.isInteger(a[1]) && a[1] >= 0 && a[1] < LIMIT)) &&
    a.every(Number.isFinite)
  )
}
// Saves contain only personal facts. Rebuild the playable flight from the current
// rules. If a later physics revision invalidates its replay, retain earned stars.
export function restore(value) {
  const profile = fresh()
  if (value === null) return profile
  if (!value || value.version !== 1 || !value.records || typeof value.records !== 'object')
    throw Error('save-version')
  for (const level of levels) {
    const r = value.records[level.id]
    if (!r) continue
    if (!Number.isInteger(r.stars) || r.stars < 0 || r.stars > 3) throw Error('save-value')
    const rec = { stars: r.stars, tick: LIMIT + 1 }
    if (validMove(r.move)) {
      const { p } = trace(level, r.move, !!r.grasp)
      if (p.end === 'win' && starsCount(p.collected) === r.stars)
        Object.assign(rec, { move: r.move.slice(), grasp: p.grasp, tick: p.tick })
    }
    profile.records[level.id] = rec
  }
  for (const key of Object.keys(profile.settings)) {
    const v = value.settings?.[key]
    if (key === 'trail') {
      if (Number.isInteger(v) && trails[v] && trails[v].need <= earned(profile)) profile.settings.trail = v
    } else if (typeof v === 'boolean') profile.settings[key] = v
  }
  if (Number.isInteger(value.seals)) profile.seals = value.seals & 15
  const d = value.daily
  if (d && /^\d{4}-\d{2}-\d{2}$/.test(d.day) && Number.isInteger(d.score) && d.score >= 0 && d.score <= 60000)
    dailyBest(profile, d.day, d.score)
  return profile
}

export function mergeProgress(saved, recent, changedKeys) {
  saved.seals |= recent.seals
  for (const [id, r] of Object.entries(recent.records)) saved.records[id] = best(saved.records[id], r)
  if (recent.daily) dailyBest(saved, recent.daily.day, recent.daily.score)
  for (const k of changedKeys) saved.settings[k] = recent.settings[k]
  return saved
}
