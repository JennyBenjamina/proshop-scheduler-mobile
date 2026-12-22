// Dates and times. Dates are 'YYYY-MM-DD' strings, times are 'HH:MM' (24-hour) strings, months 'YYYY-MM'.

export const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
export const DOWL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
export const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

export const pd = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12) }
export const iso = (x) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`
export const todayIso = () => iso(new Date())
export const addDays = (s, n) => { const x = pd(s); x.setDate(x.getDate() + n); return iso(x) }
export const dow = (s) => pd(s).getDay()

export const monthOf = (s) => s.slice(0, 7)
export const monthName = (m) => { const [y, mo] = m.split('-').map(Number); return `${MON[mo - 1]} ${y}` }
export const addMonths = (m, n) => { const [y, mo] = m.split('-').map(Number); const x = new Date(y, mo - 1 + n, 1); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}` }
export const daysInMonth = (m) => { const [y, mo] = m.split('-').map(Number); const n = new Date(y, mo, 0).getDate(); return Array.from({ length: n }, (_, i) => `${m}-${String(i + 1).padStart(2, '0')}`) }

// Weeks run Monday to Sunday; the key is the Monday's date.
export const weekKey = (s) => { const x = pd(s); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return iso(x) }

export const fmtDay = (s) => { const x = pd(s); return `${DOW[x.getDay()]} ${MON[x.getMonth()].slice(0, 3)} ${x.getDate()}` }
export const fmtDayLong = (s) => { const x = pd(s); return `${DOWL[x.getDay()]}, ${MON[x.getMonth()]} ${x.getDate()}` }

// '06:30' -> '6:30 AM'; short form '6:30a'.
export function clock(t) {
  if (!t) return ''
  const [h, m] = t.slice(0, 5).split(':').map(Number)
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`
}
export function clockShort(t) {
  if (!t) return ''
  const [h, m] = t.slice(0, 5).split(':').map(Number)
  return `${h % 12 || 12}${m ? ':' + String(m).padStart(2, '0') : ''}${h < 12 ? 'a' : 'p'}`
}
export const minutes = (t) => { const [h, m] = t.slice(0, 5).split(':').map(Number); return h * 60 + m }
// Length of a shift in hours (a shift may end after midnight).
export const hoursOf = (s) => { let d = minutes(s.end_time) - minutes(s.start_time); if (d <= 0) d += 1440; return d / 60 }
