// Fill a month with any course's own shifts. Works with whatever shifts the course set up: names, time
// ranges, optional open/mid/close kinds and how many people each shift needs on each weekday.
//
// Rules it follows:
//   - nobody works more than `rules.max_days_week` days in a Monday–Sunday week (default 5), counting days
//     from the neighbouring month in a split week (`context`);
//   - nobody works their weekly days off, a day they asked off (`off`), or a shift they can't work;
//   - people scheduled by hand (equal_share = false) are never placed;
//   - shifts are shared out evenly: fewest days that week first, then fewest of that shift this month (so
//     everyone gets a fair mix of early and late shifts), then fewest days this month, then not working
//     the day before.
// Never changes a day before `from`, a closed day, or a cell that already has a shift.

import { addDays, dow, weekKey } from './time.js'

export const shiftNeed = (shift, date) => {
  const n = Array.isArray(shift.per_day) ? shift.per_day[dow(date)] : shift.per_day
  return Math.max(0, Number(n) || 0)
}

export function fillMonth({ dates, shifts, staff, days, context = {}, off = new Set(), from, rules = {}, shuffle = false, redo = false }) {
  const maxWeek = rules.max_days_week || 5
  const pool = staff.filter((p) => p.active !== false && p.equal_share !== false)
  const rank = Object.fromEntries(pool.map((p, i) => [p.id, shuffle ? Math.random() : i]))
  const byId = Object.fromEntries(shifts.map((s) => [s.id, s]))

  // Working copy of every day's assignments ({ staffId: shiftId }). Starting over clears the people Fill
  // manages from `from` on and keeps everyone scheduled by hand.
  const cur = {}
  for (const d of dates) {
    const a = { ...((days[d] || {}).assignments || {}) }
    if (redo && d >= from && !(days[d] || {}).closed) for (const p of pool) delete a[p.id]
    cur[d] = a
  }

  const week = {}, month = {}, perShift = {}
  const bump = (id, d, sid) => {
    week[weekKey(d) + id] = (week[weekKey(d) + id] || 0) + 1
    month[id] = (month[id] || 0) + 1
    perShift[id + sid] = (perShift[id + sid] || 0) + 1
  }
  for (const d of dates) for (const [id, sid] of Object.entries(cur[d])) bump(id, d, sid)
  for (const [d, x] of Object.entries(context)) {
    if (dates.includes(d)) continue
    for (const id of Object.keys(x.assignments || {})) week[weekKey(d) + id] = (week[weekKey(d) + id] || 0) + 1
  }

  const canWork = (p, d, sid) => !(p.days_off || []).includes(dow(d)) && !off.has(`${d}|${p.id}`) &&
    (!(p.shift_ids || []).length || p.shift_ids.includes(sid))
  const free = (p, d) => !cur[d][p.id] && (week[weekKey(d) + p.id] || 0) < maxWeek

  const todo = dates.filter((d) => d >= from && !(days[d] || {}).closed)
  // Hardest days first within each week (fewest people free for the shifts needed), so the people with
  // fewer available days aren't crowded out by the end of the week.
  const tight = (d) => pool.filter((p) => shifts.some((s) => canWork(p, d, s.id))).length - shifts.reduce((a, s) => a + shiftNeed(s, d), 0)
  todo.sort((a, b) => weekKey(a).localeCompare(weekKey(b)) || tight(a) - tight(b) || a.localeCompare(b))

  const short = []
  let filled = 0
  for (const d of todo) {
    // Open slots today, the hardest to staff first (fewest people who can work that shift).
    const slots = []
    for (const s of shifts) {
      const have = Object.values(cur[d]).filter((x) => x === s.id).length
      for (let i = have; i < shiftNeed(s, d); i++) slots.push(s)
    }
    const eligible = (s) => pool.filter((p) => free(p, d) && canWork(p, d, s.id))
    slots.sort((a, b) => eligible(a).length - eligible(b).length || (a.sort ?? 0) - (b.sort ?? 0))
    for (const s of slots) {
      const cands = eligible(s)
      if (!cands.length) { short.push({ date: d, shiftId: s.id }); continue }
      const yday = cur[addDays(d, -1)] || {}
      cands.sort((a, b) =>
        (week[weekKey(d) + a.id] || 0) - (week[weekKey(d) + b.id] || 0) ||
        (perShift[a.id + s.id] || 0) - (perShift[b.id + s.id] || 0) ||
        (month[a.id] || 0) - (month[b.id] || 0) ||
        (yday[a.id] ? 1 : 0) - (yday[b.id] ? 1 : 0) ||
        rank[a.id] - rank[b.id])
      const p = cands[0]
      cur[d][p.id] = s.id
      bump(p.id, d, s.id)
      filled++
    }
  }

  const changed = dates.filter((d) => JSON.stringify(cur[d]) !== JSON.stringify((days[d] || {}).assignments || {}))
    .map((d) => ({ date: d, assignments: cur[d] }))
  return { changed, short, filled, byId }
}

// Counts for the grid: per person per week and for the month, split by shift.
export function tally(dates, days, staff, shifts) {
  const weeks = {}, month = {}
  for (const p of staff) month[p.id] = { total: 0, by: {} }
  for (const d of dates) {
    const wk = weekKey(d)
    weeks[wk] = weeks[wk] || Object.fromEntries(staff.map((p) => [p.id, { total: 0, by: {} }]))
    for (const [id, sid] of Object.entries((days[d] || {}).assignments || {})) {
      if (!month[id]) continue
      for (const t of [weeks[wk][id], month[id]]) { t.total++; t.by[sid] = (t.by[sid] || 0) + 1 }
    }
  }
  return { weeks, month }
}
