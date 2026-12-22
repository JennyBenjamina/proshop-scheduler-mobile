// Run with: node test/fill.test.mjs
// Fills a month with several different course setups and checks the rules hold.
import { fillMonth, shiftNeed, tally } from '../src/lib/fill.js'
import { daysInMonth, dow, weekKey } from '../src/lib/time.js'

let failures = 0
const check = (ok, msg) => { if (!ok) { failures++; console.log('  FAIL', msg) } }

const setups = {
  'The Quarry style (open / mid / close)': {
    shifts: [
      { id: 'o', name: 'Open', kind: 'open', start_time: '06:00', end_time: '14:00', per_day: [4, 4, 4, 4, 4, 4, 4] },
      { id: 'm', name: 'Mid', kind: 'mid', start_time: '08:00', end_time: '16:00', per_day: [1, 1, 1, 1, 1, 1, 1] },
      { id: 'c', name: 'Close', kind: 'close', start_time: '09:00', end_time: '17:30', per_day: [4, 4, 4, 4, 4, 4, 4] },
    ],
    people: 14,
  },
  'Small muni (AM / PM, busier weekends)': {
    shifts: [
      { id: 'am', name: 'AM', start_time: '05:30', end_time: '13:00', per_day: [3, 2, 2, 2, 2, 3, 3] },
      { id: 'pm', name: 'PM', start_time: '13:00', end_time: '20:00', per_day: [2, 1, 1, 1, 1, 2, 2] },
    ],
    people: 7,
  },
  'Resort (5 shifts incl. starter and range)': {
    shifts: [
      { id: 's1', name: 'Shop open', kind: 'open', start_time: '06:00', end_time: '14:00', per_day: [2, 2, 2, 2, 2, 2, 2] },
      { id: 's2', name: 'Starter', start_time: '06:30', end_time: '14:30', per_day: [1, 1, 1, 1, 1, 1, 1] },
      { id: 's3', name: 'Range', start_time: '07:00', end_time: '15:00', per_day: [1, 1, 1, 1, 1, 1, 1] },
      { id: 's4', name: 'Shop close', kind: 'close', start_time: '12:00', end_time: '20:00', per_day: [2, 2, 2, 2, 2, 2, 2] },
      { id: 's5', name: 'Marshal', start_time: '10:00', end_time: '18:00', per_day: [0, 0, 0, 0, 1, 1, 1] },
    ],
    people: 12,
  },
}

for (const [name, setup] of Object.entries(setups)) {
  console.log(name)
  const staff = Array.from({ length: setup.people }, (_, i) => ({ id: `p${i}`, name: `P${i}`, active: true, equal_share: true, days_off: i === 0 ? [0] : [], shift_ids: i === 1 ? [setup.shifts[0].id] : [] }))
  staff.push({ id: 'boss', name: 'Boss', active: true, equal_share: false, days_off: [], shift_ids: [] })
  const dates = daysInMonth('2027-03')
  const off = new Set(['2027-03-10|p2', '2027-03-11|p2'])
  const res = fillMonth({ dates, shifts: setup.shifts, staff, days: {}, off, from: dates[0], shuffle: true })
  const days = Object.fromEntries(res.changed.map((c) => [c.date, { assignments: c.assignments }]))
  let over = 0, wrongDay = 0, wrongShift = 0, handPlaced = 0, overfill = 0
  const weekCount = {}
  for (const d of dates) {
    const a = days[d]?.assignments || {}
    for (const [id, sid] of Object.entries(a)) {
      weekCount[weekKey(d) + id] = (weekCount[weekKey(d) + id] || 0) + 1
      const p = staff.find((x) => x.id === id)
      if ((p.days_off || []).includes(dow(d)) || off.has(`${d}|${id}`)) wrongDay++
      if (p.shift_ids.length && !p.shift_ids.includes(sid)) wrongShift++
      if (!p.equal_share) handPlaced++
    }
    for (const s of setup.shifts) if (Object.values(a).filter((x) => x === s.id).length > shiftNeed(s, d)) overfill++
  }
  over = Object.values(weekCount).filter((n) => n > 5).length
  check(over === 0, `${over} person-weeks over 5 days`)
  check(wrongDay === 0, `${wrongDay} shifts on a day off`)
  check(wrongShift === 0, `${wrongShift} shifts someone can't work`)
  check(handPlaced === 0, `hand-scheduled person placed ${handPlaced} times`)
  check(overfill === 0, `${overfill} shifts over their count`)
  const t = tally(dates, days, staff.filter((p) => p.equal_share), setup.shifts)
  const totals = Object.values(t.month).map((x) => x.total).filter((_, i) => i > 1)
  const need = dates.reduce((a, d) => a + setup.shifts.reduce((b, s) => b + shiftNeed(s, d), 0), 0)
  console.log(`  slots ${need}, filled ${res.filled}, short ${res.short.length}; shifts per person ${Math.min(...totals)}–${Math.max(...totals)}`)
  check(Math.max(...totals) - Math.min(...totals) <= 3, 'shifts per person differ by more than 3')
  // Fair mix: everyone (who can work any shift) gets each shift type roughly as often.
  for (const s of setup.shifts) {
    const c = staff.filter((p) => p.equal_share && !p.shift_ids.length && p.id !== 'p0').map((p) => t.month[p.id].by[s.id] || 0)
    console.log(`  ${s.name}: ${Math.min(...c)}–${Math.max(...c)} each`)
  }
  // Starting over keeps hand-scheduled people.
  const hand = { [dates[5]]: { assignments: { boss: setup.shifts[0].id } } }
  const again = fillMonth({ dates, shifts: setup.shifts, staff, days: hand, from: dates[0], redo: true })
  const d5 = again.changed.find((c) => c.date === dates[5])
  check(d5 && d5.assignments.boss === setup.shifts[0].id, 'start over removed a hand-scheduled shift')
}
console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed')
process.exit(failures ? 1 : 0)
