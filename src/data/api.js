// One set of data functions with two backends:
//   live  – the real multi-course database (Supabase, with email sign-in);
//   demo  – a sample course kept on this device, so anyone can try the app without an account.
// Screens only call these functions, so they work the same in both modes.

import * as Linking from 'expo-linking'
import { supabase, must } from './supabase'
import { storage } from './storage'
import { addMonths, daysInMonth, monthOf, todayIso, weekKey, addDays } from '../lib/time'
import { fillMonth } from '../lib/fill'

// The links in Supabase's confirmation and password-reset emails open this app (its /auth screen), not a
// website: proshopscheduler://auth in the installed app, exp://…/--/auth in Expo Go.
const authLink = () => Linking.createURL('auth')

export const uid = () => 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
  const r = (Math.random() * 16) | 0
  return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16)
})

// Days from the neighbouring months that share a Monday–Sunday week with this month's first or last days.
export function edgeRange(month) {
  const ds = daysInMonth(month)
  return { from: weekKey(ds[0]), to: addDays(weekKey(ds[ds.length - 1]), 6) }
}

// ---------------------------------------------------------------------------------------------------
// Live (Supabase)
// ---------------------------------------------------------------------------------------------------
const live = {
  async session() { return (await supabase.auth.getSession()).data.session },
  onAuth(cb) { const { data } = supabase.auth.onAuthStateChange((_e, s) => cb(s)); return () => data.subscription.unsubscribe() },
  // Email + password with Supabase's standard confirmation email. After tapping the link in that email,
  // people land on a "you're confirmed" page and come back to the app to sign in.
  // Returns true when they're signed in straight away (only if email confirmation is turned off).
  async signUp(email, password) {
    const data = await must(supabase.auth.signUp({ email: email.trim().toLowerCase(), password, options: { emailRedirectTo: authLink() } }))
    return !!data.session
  },
  async signIn(email, password) { await must(supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password })) },
  async resendConfirmation(email) { await must(supabase.auth.resend({ type: 'signup', email: email.trim().toLowerCase(), options: { emailRedirectTo: authLink() } })) },
  async resetPassword(email) { await must(supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), { redirectTo: authLink() })) },
  // Finish a link from a Supabase email: sign in with the tokens it carries.
  async sessionFromLink(params) {
    if (params.code) { await must(supabase.auth.exchangeCodeForSession(params.code)); return }
    await must(supabase.auth.setSession({ access_token: params.access_token, refresh_token: params.refresh_token }))
  },
  async updatePassword(password) { await must(supabase.auth.updateUser({ password })) },
  async signOut() { await supabase.auth.signOut() },

  async myCourses() {
    const s = await this.session()
    if (!s) return []
    const rows = await must(supabase.from('members').select('role, staff_id, course:courses(*)').eq('user_id', s.user.id))
    return rows.filter((r) => r.course).map((r) => ({ course: r.course, role: r.role, staffId: r.staff_id }))
  },
  async createCourse(name) { return must(supabase.rpc('create_course', { p_name: name })) },
  async lookupCode(code) { return must(supabase.rpc('lookup_course', { p_code: code })) },
  async joinCourse(code, staffId) { return must(supabase.rpc('join_course', { p_code: code, p_staff_id: staffId })) },
  async updateCourse(id, patch) { await must(supabase.from('courses').update(patch).eq('id', id)) },

  async loadCourse(courseId) {
    const [shifts, staff, members] = await Promise.all([
      must(supabase.from('shifts').select('*').eq('course_id', courseId).order('sort')),
      must(supabase.from('staff').select('*').eq('course_id', courseId).order('sort').order('name')),
      must(supabase.from('members').select('user_id, role, staff_id').eq('course_id', courseId)),
    ])
    return { shifts: shifts.map(fromDbShift), staff, members }
  },
  async saveShifts(courseId, list, removedIds = []) {
    if (removedIds.length) await must(supabase.from('shifts').delete().in('id', removedIds))
    if (list.length) await must(supabase.from('shifts').upsert(list.map((s, i) => toDbShift(courseId, s, i))))
  },
  async saveStaff(courseId, list, removedIds = []) {
    if (removedIds.length) await must(supabase.from('staff').delete().in('id', removedIds))
    if (list.length) await must(supabase.from('staff').upsert(list.map((p, i) => ({
      id: p.id, course_id: courseId, name: p.name.trim(), active: p.active !== false, days_off: p.days_off || [],
      shift_ids: p.shift_ids || [], equal_share: p.equal_share !== false, sort: p.sort ?? i,
    }))))
  },

  async listMonths(courseId) { return must(supabase.from('months').select('*').eq('course_id', courseId).order('month')) },
  async loadMonth(courseId, month) {
    const { from, to } = edgeRange(month)
    const rows = await must(supabase.from('days').select('*').eq('course_id', courseId).gte('date', from).lte('date', to))
    return Object.fromEntries(rows.map((r) => [r.date, r]))
  },
  async createMonth(courseId, month) {
    await must(supabase.from('months').upsert({ course_id: courseId, month, published: false }, { onConflict: 'course_id,month', ignoreDuplicates: true }))
    await must(supabase.from('days').upsert(daysInMonth(month).map((date) => ({ course_id: courseId, date, month })), { onConflict: 'course_id,date', ignoreDuplicates: true }))
  },
  async saveDays(courseId, rows) {
    if (!rows.length) return
    await must(supabase.from('days').upsert(rows.map((r) => ({ course_id: courseId, date: r.date, month: monthOf(r.date), assignments: r.assignments,
      ...(r.events ? { events: r.events } : {}), ...(r.closed !== undefined ? { closed: r.closed } : {}), updated_at: new Date().toISOString() }))))
  },
  async setPublished(courseId, month, published) { await must(supabase.from('months').upsert({ course_id: courseId, month, published })) },

  async listRequests(courseId) { return must(supabase.from('requests').select('*').eq('course_id', courseId).order('created_at', { ascending: false }).limit(200)) },
  async addRequest(courseId, r) { await must(supabase.from('requests').insert({ ...r, course_id: courseId })) },
  async decideRequest(id, approve) { await must(supabase.rpc('decide_request', { p_id: id, p_approve: approve })) },
}

const fromDbShift = (s) => ({ ...s, start_time: (s.start_time || '').slice(0, 5), end_time: (s.end_time || '').slice(0, 5) })
const toDbShift = (courseId, s, i) => ({ id: s.id, course_id: courseId, name: s.name.trim(), code: (s.code || '').trim().slice(0, 4),
  kind: s.kind || null, start_time: s.start_time, end_time: s.end_time, per_day: s.per_day, sort: i })

// ---------------------------------------------------------------------------------------------------
// Demo (on this device)
// ---------------------------------------------------------------------------------------------------
const DEMO_KEY = 'pss-demo-v1'
const DEMO_USER = 'demo-user'
const load = () => { try { return JSON.parse(storage.getItem(DEMO_KEY) || 'null') } catch { return null } }
const save = (db) => storage.setItem(DEMO_KEY, JSON.stringify(db))

// A sample course with three shifts, ten people and this month already built and published.
export function seedDemo() {
  const courseId = uid()
  const shifts = [
    { id: uid(), name: 'Open', code: 'O', kind: 'open', start_time: '06:00', end_time: '14:00', per_day: [3, 2, 2, 2, 2, 3, 3], sort: 0 },
    { id: uid(), name: 'Mid', code: 'M', kind: 'mid', start_time: '08:00', end_time: '16:00', per_day: [1, 1, 1, 1, 1, 1, 1], sort: 1 },
    { id: uid(), name: 'Close', code: 'C', kind: 'close', start_time: '09:30', end_time: '18:00', per_day: [3, 2, 2, 2, 2, 3, 3], sort: 2 },
  ]
  const names = ['Alex', 'Brooke', 'Carlos', 'Dana', 'Eli', 'Faith', 'Gabe', 'Hana', 'Ivan', 'June']
  const staff = names.map((name, i) => ({ id: uid(), course_id: courseId, name, active: true, days_off: i === 3 ? [0] : [], shift_ids: [], equal_share: true, sort: i, user_id: null }))
  const month = monthOf(todayIso())
  const dates = daysInMonth(month)
  const res = fillMonth({ dates, shifts, staff, days: {}, from: dates[0] })
  const days = {}
  for (const d of dates) days[d] = { course_id: courseId, date: d, month, assignments: {}, events: [], closed: false }
  for (const c of res.changed) days[c.date].assignments = c.assignments
  const db = {
    courses: [{ id: courseId, name: 'Demo Golf Club', code: 'DEMO42', timezone: 'America/Los_Angeles', rules: { max_days_week: 5 } }],
    members: [{ course_id: courseId, user_id: DEMO_USER, role: 'manager', staff_id: null }],
    shifts: shifts.map((s) => ({ ...s, course_id: courseId })), staff, days, months: [{ course_id: courseId, month, published: true }],
    requests: [{ id: uid(), course_id: courseId, type: 'timeoff', date: addDays(todayIso(), 5), staff_id: staff[1].id, to_staff_id: null, note: 'Family visit', status: 'pending', created_at: new Date().toISOString() }],
  }
  save(db)
  return db
}

const demo = {
  async session() { return { user: { id: DEMO_USER, email: 'demo' } } },
  onAuth() { return () => {} },
  async signUp() { return true }, async signIn() {}, async resendConfirmation() {}, async resetPassword() {}, async sessionFromLink() {}, async updatePassword() {},
  async signOut() { storage.removeItem(DEMO_KEY) },

  async myCourses() {
    const db = load() || seedDemo()
    return db.members.filter((m) => m.user_id === DEMO_USER).map((m) => ({ course: db.courses.find((c) => c.id === m.course_id), role: m.role, staffId: m.staff_id }))
  },
  async createCourse(name) {
    const db = load() || seedDemo()
    const c = { id: uid(), name, code: Math.random().toString(36).slice(2, 8).toUpperCase(), timezone: 'America/Los_Angeles', rules: { max_days_week: 5 } }
    db.courses.push(c); db.members.push({ course_id: c.id, user_id: DEMO_USER, role: 'manager', staff_id: null }); save(db)
    return c
  },
  async lookupCode(code) {
    const db = load() || seedDemo()
    const c = db.courses.find((x) => x.code === code.trim().toUpperCase())
    if (!c) return null
    return { id: c.id, name: c.name, staff: db.staff.filter((s) => s.course_id === c.id && s.active && !s.user_id).map((s) => ({ id: s.id, name: s.name })) }
  },
  async joinCourse(code, staffId) {
    const db = load(); const c = db.courses.find((x) => x.code === code.trim().toUpperCase())
    if (!c) throw new Error('No course with that code')
    const m = db.members.find((x) => x.course_id === c.id && x.user_id === DEMO_USER)
    if (m) m.staff_id = staffId; else db.members.push({ course_id: c.id, user_id: DEMO_USER, role: 'staff', staff_id: staffId })
    save(db); return c.id
  },
  async updateCourse(id, patch) { const db = load(); Object.assign(db.courses.find((c) => c.id === id), patch); save(db) },

  async loadCourse(courseId) {
    const db = load()
    return {
      shifts: db.shifts.filter((s) => s.course_id === courseId).sort((a, b) => a.sort - b.sort),
      staff: db.staff.filter((s) => s.course_id === courseId).sort((a, b) => a.sort - b.sort),
      members: db.members.filter((m) => m.course_id === courseId),
    }
  },
  async saveShifts(courseId, list, removedIds = []) {
    const db = load()
    db.shifts = db.shifts.filter((s) => !(s.course_id === courseId && (removedIds.includes(s.id) || list.some((x) => x.id === s.id))))
    db.shifts.push(...list.map((s, i) => ({ ...s, course_id: courseId, sort: i })))
    save(db)
  },
  async saveStaff(courseId, list, removedIds = []) {
    const db = load()
    const keep = Object.fromEntries(db.staff.filter((s) => s.course_id === courseId).map((s) => [s.id, s]))
    db.staff = db.staff.filter((s) => !(s.course_id === courseId && (removedIds.includes(s.id) || list.some((x) => x.id === s.id))))
    db.staff.push(...list.map((p, i) => ({ ...(keep[p.id] || {}), ...p, course_id: courseId, sort: p.sort ?? i })))
    save(db)
  },

  async listMonths(courseId) { return load().months.filter((m) => m.course_id === courseId).sort((a, b) => a.month.localeCompare(b.month)) },
  async loadMonth(courseId, month) {
    const { from, to } = edgeRange(month)
    return Object.fromEntries(Object.values(load().days).filter((d) => d.course_id === courseId && d.date >= from && d.date <= to).map((d) => [d.date, d]))
  },
  async createMonth(courseId, month) {
    const db = load()
    if (!db.months.some((m) => m.course_id === courseId && m.month === month)) db.months.push({ course_id: courseId, month, published: false })
    for (const date of daysInMonth(month)) {
      const k = Object.keys(db.days).find((x) => db.days[x].course_id === courseId && db.days[x].date === date)
      if (!k) db.days[`${courseId}|${date}`] = { course_id: courseId, date, month, assignments: {}, events: [], closed: false }
    }
    save(db)
  },
  async saveDays(courseId, rows) {
    const db = load()
    for (const r of rows) {
      const k = Object.keys(db.days).find((x) => db.days[x].course_id === courseId && db.days[x].date === r.date) || `${courseId}|${r.date}`
      db.days[k] = { course_id: courseId, date: r.date, month: monthOf(r.date), events: [], closed: false, ...(db.days[k] || {}), ...r }
    }
    save(db)
  },
  async setPublished(courseId, month, published) {
    const db = load(); const m = db.months.find((x) => x.course_id === courseId && x.month === month)
    if (m) m.published = published; else db.months.push({ course_id: courseId, month, published })
    save(db)
  },

  async listRequests(courseId) { return load().requests.filter((r) => r.course_id === courseId).sort((a, b) => b.created_at.localeCompare(a.created_at)) },
  async addRequest(courseId, r) { const db = load(); db.requests.push({ id: uid(), status: 'pending', created_at: new Date().toISOString(), ...r, course_id: courseId }); save(db) },
  async decideRequest(id, approve) {
    const db = load(); const r = db.requests.find((x) => x.id === id)
    if (!r || r.status !== 'pending') throw new Error('That request is no longer waiting')
    if (approve) {
      const k = Object.keys(db.days).find((x) => db.days[x].course_id === r.course_id && db.days[x].date === r.date)
      if (k) {
        const a = { ...db.days[k].assignments }, mine = a[r.staff_id]
        if (r.type === 'timeoff') delete a[r.staff_id]
        else { const theirs = a[r.to_staff_id]; delete a[r.staff_id]; delete a[r.to_staff_id]; if (theirs) a[r.staff_id] = theirs; if (mine) a[r.to_staff_id] = mine }
        db.days[k].assignments = a
      }
    }
    r.status = approve ? 'approved' : 'denied'
    save(db)
  },
  // Demo only: look at the app as one of the staff, or back as the manager.
  async demoViewAs(courseId, staffId) {
    const db = load(); const m = db.members.find((x) => x.course_id === courseId && x.user_id === DEMO_USER)
    m.role = staffId ? 'staff' : 'manager'; m.staff_id = staffId || null; save(db)
  },
}

export const apis = { live, demo }
export { addMonths }
