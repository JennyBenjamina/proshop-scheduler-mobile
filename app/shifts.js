// Change the course's shifts (managers). Removing a shift doesn't clear it from past days.
import { useState } from 'react'
import { router } from 'expo-router'
import { useApp } from '../src/data/AppContext'
import { Button, H1, P, Row, Screen } from '../src/ui/ui'
import { ShiftEditor, newShift, shiftProblems } from '../src/ui/ShiftEditor'
import { C } from '../src/ui/theme'

export default function Shifts() {
  const { api, courseId, shifts: saved, reloadCourse, setToast } = useApp()
  const [shifts, setShifts] = useState(saved.map((x) => ({ ...x, per_day: [...x.per_day] })))
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  async function save() {
    const p = shiftProblems(shifts); if (p.length) return setErr(p[0])
    setBusy(true)
    try {
      const removed = saved.filter((x) => !shifts.some((y) => y.id === x.id)).map((x) => x.id)
      await api.saveShifts(courseId, shifts, removed); await reloadCourse(); setToast('Shifts saved'); router.back()
    } catch (e) { setErr(e.message) } finally { setBusy(false) }
  }
  return (
    <Screen>
      <H1 style={{ marginTop: 8 }}>Shifts</H1>
      <P muted style={{ marginBottom: 14 }}>Changes apply to the whole schedule, including months already built.</P>
      <ShiftEditor shifts={shifts} onChange={setShifts} />
      <Button title="Add a shift" kind="ghost" onPress={() => setShifts([...shifts, newShift(shifts.length, shifts.length + 1)])} disabled={shifts.length >= 8} style={{ marginBottom: 14 }} />
      {err ? <P style={{ color: C.bad, marginBottom: 10 }}>{err}</P> : null}
      <Row><Button title="Cancel" kind="ghost" onPress={() => router.back()} style={{ flex: 1 }} /><Button title="Save shifts" onPress={save} busy={busy} style={{ flex: 2 }} /></Row>
    </Screen>
  )
}
