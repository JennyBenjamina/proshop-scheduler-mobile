// Fill the month (managers): fill the empty slots, or start over. Uses the course's own shifts and counts.
import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { router } from 'expo-router'
import { useApp } from '../src/data/AppContext'
import { Button, Card, H1, P, Screen, s } from '../src/ui/ui'
import { C } from '../src/ui/theme'
import { fillMonth, shiftNeed } from '../src/lib/fill'
import { daysInMonth, fmtDay, monthName, todayIso } from '../src/lib/time'

export default function Build() {
  const { api, courseId, course, month, days, staff, shifts, shiftById, requests, reloadMonth, setToast } = useApp()
  const [mode, setMode] = useState('empty')
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState(null)
  const dates = daysInMonth(month)
  const from = dates[0] > todayIso() ? dates[0] : todayIso()
  const inShare = staff.filter((p) => p.equal_share !== false)
  const slots = dates.filter((d) => d >= from).reduce((a, d) => a + shifts.reduce((b, sh) => b + shiftNeed(sh, d), 0), 0)

  async function run() {
    setBusy(true)
    try {
      // Approved days off are never scheduled.
      const off = new Set(requests.filter((r) => r.type === 'timeoff' && r.status === 'approved').map((r) => `${r.date}|${r.staff_id}`))
      const context = Object.fromEntries(Object.entries(days || {}).filter(([d]) => !dates.includes(d)))
      const res = fillMonth({ dates, shifts, staff, days: days || {}, context, off, from, rules: course?.rules || {}, shuffle: mode === 'redo', redo: mode === 'redo' })
      await api.saveDays(courseId, res.changed)
      await reloadMonth()
      setResult(res)
    } catch (e) { setToast(e.message) } finally { setBusy(false) }
  }

  if (result) {
    return (
      <Screen>
        <H1 style={{ marginTop: 12 }}>{result.filled ? `Filled ${result.filled} shifts` : 'Nothing to fill'}</H1>
        {result.short.length ? <>
          <P style={{ marginBottom: 8 }}>{result.short.length} {result.short.length === 1 ? 'shift' : 'shifts'} couldn’t be filled. Nobody was free (5-day limit, days off or requests):</P>
          <Card>{result.short.slice(0, 12).map((x, i) => <P key={i} small>{fmtDay(x.date)} · {shiftById[x.shiftId]?.name}</P>)}{result.short.length > 12 && <P small muted>…and {result.short.length - 12} more</P>}</Card>
        </> : <P muted>Every shift is covered.</P>}
        <P muted small style={{ marginVertical: 10 }}>Review the month, change anything by tapping a cell, then publish it for your team.</P>
        <Button title="Review the month" onPress={() => router.back()} />
      </Screen>
    )
  }

  const Opt = ({ v, title, sub }) => (
    <Pressable onPress={() => setMode(v)} accessibilityRole="radio" accessibilityState={{ selected: mode === v }}
      style={[s.card, { borderColor: mode === v ? C.ink : C.line, borderWidth: mode === v ? 2 : 1 }]}>
      <Text style={[s.p, { fontWeight: '700' }]}>{title}</Text><Text style={[s.small, s.mut]}>{sub}</Text>
    </Pressable>
  )
  return (
    <Screen>
      <H1 style={{ marginTop: 12 }}>Fill {monthName(month)}</H1>
      <P muted style={{ marginBottom: 16 }}>{slots} shifts from {fmtDay(from)} on, shared evenly among {inShare.length} {inShare.length === 1 ? 'person' : 'people'}. Nobody gets more than {course?.rules?.max_days_week || 5} days a week, and everyone gets a fair mix of shifts.</P>
      <Opt v="empty" title="Fill empty slots" sub="Keeps every shift already on the schedule." />
      <Opt v="redo" title="Start over" sub="Clears and refills everyone Fill schedules, from today on. Each run comes out different." />
      {inShare.length < staff.length && <P small muted style={{ marginBottom: 10 }}>{staff.filter((p) => p.equal_share === false).map((p) => p.name).join(', ')} {staff.length - inShare.length === 1 ? 'is' : 'are'} scheduled by hand and won't be changed.</P>}
      <Button title={mode === 'redo' ? 'Start over' : 'Fill empty slots'} onPress={run} busy={busy} disabled={!shifts.length || !inShare.length} />
      <Button title="Cancel" kind="ghost" onPress={() => router.back()} style={{ marginTop: 10 }} />
    </Screen>
  )
}
