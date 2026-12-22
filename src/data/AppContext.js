// App-wide state: demo or live mode, who is signed in, which course is open, its shifts and team, and
// the month being looked at. Screens read it with useApp().
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { apis, seedDemo } from './api'
import { hasDatabase } from './supabase'
import { storage } from './storage'
import { monthOf, todayIso } from '../lib/time'

const Ctx = createContext(null)
export const useApp = () => useContext(Ctx)

export function AppProvider({ children }) {
  const [mode, setModeState] = useState(() => storage.getItem('pss-mode') || null) // 'demo' | 'live' | null
  const api = mode ? apis[mode] : null
  const [session, setSession] = useState(undefined) // undefined = still checking
  const [courses, setCourses] = useState(null)       // [{ course, role, staffId }]
  const [courseId, setCourseIdState] = useState(() => storage.getItem('pss-course'))
  const [data, setData] = useState(null)             // { shifts, staff, members }
  const [month, setMonth] = useState(monthOf(todayIso()))
  const [months, setMonths] = useState([])
  const [days, setDays] = useState(null)             // { date: row } incl. neighbouring weeks
  const [requests, setRequests] = useState([])
  const [toast, setToast] = useState('')

  const setMode = (m) => { if (m) storage.setItem('pss-mode', m); else storage.removeItem('pss-mode'); setModeState(m) }
  const setCourseId = (id) => { if (id) storage.setItem('pss-course', id); else storage.removeItem('pss-course'); setCourseIdState(id) }

  // Sign-in state.
  useEffect(() => {
    if (!api) { setSession(null); return }
    let live = true
    api.session().then((s) => live && setSession(s ?? null))
    const off = api.onAuth((s) => setSession(s ?? null))
    return () => { live = false; off() }
  }, [api])

  const loadCourses = useCallback(async () => {
    if (!api || !session) { setCourses(null); return }
    const list = await api.myCourses()
    setCourses(list)
    if (list.length && !list.some((x) => x.course.id === courseId)) setCourseId(list[0].course.id)
    if (!list.length) setCourseId(null)
  }, [api, session, courseId])
  useEffect(() => { loadCourses().catch((e) => setToast(e.message)) }, [api, session]) // eslint-disable-line react-hooks/exhaustive-deps

  const membership = courses?.find((x) => x.course.id === courseId) || null
  const isManager = membership?.role === 'manager'

  const reloadCourse = useCallback(async () => {
    if (!api || !membership) { setData(null); return }
    const [d, ms, rq] = await Promise.all([api.loadCourse(courseId), api.listMonths(courseId), api.listRequests(courseId)])
    setData(d); setMonths(ms); setRequests(rq)
  }, [api, membership, courseId])
  useEffect(() => { reloadCourse().catch((e) => setToast(e.message)) }, [reloadCourse])

  const reloadMonth = useCallback(async () => {
    if (!api || !membership) { setDays(null); return }
    setDays(await api.loadMonth(courseId, month))
  }, [api, membership, courseId, month])
  useEffect(() => { setDays(null); reloadMonth().catch((e) => setToast(e.message)) }, [reloadMonth])

  const reload = useCallback(async () => {
    await loadCourses(); await reloadCourse(); await reloadMonth()
  }, [loadCourses, reloadCourse, reloadMonth])

  const startDemo = async () => { seedDemo(); storage.setItem('pss-course', ''); setCourseIdState(null); setMode('demo') }
  const signOut = async () => {
    if (api) await api.signOut()
    setMode(null); setCourses(null); setCourseId(null); setData(null); setDays(null)
  }

  const value = useMemo(() => {
    const published = months.find((m) => m.month === month)?.published || false
    const shifts = data?.shifts || []
    const staff = (data?.staff || []).filter((p) => p.active !== false)
    return {
      mode, setMode, api, hasDatabase, session, courses, courseId, setCourseId, membership, isManager,
      course: membership?.course || null, myStaffId: membership?.staffId || null,
      shifts, staff, allStaff: data?.staff || [], members: data?.members || [], shiftById: Object.fromEntries(shifts.map((s) => [s.id, s])),
      month, setMonth, months, published, days, requests,
      reload, reloadCourse, reloadMonth, loadCourses, startDemo, signOut,
      toast, setToast,
    }
  }, [mode, api, session, courses, courseId, membership, isManager, data, month, months, days, requests, reload, reloadCourse, reloadMonth, loadCourses, toast]) // eslint-disable-line react-hooks/exhaustive-deps

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
