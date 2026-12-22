// Onboarding for a new course, one question at a time:
//   1. course name  2. how many shifts a day  3. each shift's name, time range, kind and people needed
//   4. the team  5. done: the join code to share with staff.
import { useState } from 'react'
import { Share, Text, TextInput, View } from 'react-native'
import { router } from 'expo-router'
import { useApp } from '../src/data/AppContext'
import { uid } from '../src/data/api'
import { Button, Card, Field, H1, P, Row, Screen, Stepper, s } from '../src/ui/ui'
import { ShiftEditor, newShift, shiftProblems } from '../src/ui/ShiftEditor'
import { C } from '../src/ui/theme'
import { clock, monthOf, todayIso } from '../src/lib/time'

const STEPS = 4

export default function Setup() {
  const { api, setCourseId, loadCourses, setToast } = useApp()
  const [step, setStep] = useState(0)
  const [name, setName] = useState('')
  const [count, setCount] = useState(3)
  const [shifts, setShifts] = useState(() => Array.from({ length: 3 }, (_, i) => newShift(i, 3)))
  const [team, setTeam] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [made, setMade] = useState(null)

  // Changing the number of shifts adds suggested ones or drops the last ones.
  // Until the shifts have been edited, they're re-suggested to fit the count (2 = Open and Close).
  const [touched, setTouched] = useState(false)
  const setShiftCount = (n) => {
    setCount(n)
    setShifts((cur) => (!touched ? Array.from({ length: n }, (_, i) => newShift(i, n))
      : n > cur.length ? [...cur, ...Array.from({ length: n - cur.length }, (_, i) => newShift(cur.length + i, n))] : cur.slice(0, n)))
  }
  const names = team.split(/\n|,/).map((x) => x.trim()).filter(Boolean)

  function next() {
    setErr('')
    if (step === 0 && !name.trim()) return setErr('Enter your course name')
    if (step === 2) { const p = shiftProblems(shifts); if (p.length) return setErr(p[0]) }
    setStep(step + 1)
  }

  async function finish() {
    setErr('')
    const dup = names.find((n, i) => names.findIndex((m) => m.toLowerCase() === n.toLowerCase()) !== i)
    if (dup) return setErr(`${dup} is listed twice`)
    setBusy(true)
    try {
      const course = await api.createCourse(name.trim())
      await api.saveShifts(course.id, shifts)
      await api.saveStaff(course.id, names.map((n, i) => ({ id: uid(), name: n, active: true, days_off: [], shift_ids: [], equal_share: true, sort: i })))
      await api.createMonth(course.id, monthOf(todayIso()))
      setCourseId(course.id)
      await loadCourses()
      setMade(course)
    } catch (e) { setErr(e.message) } finally { setBusy(false) }
  }

  if (made) {
    return (
      <Screen>
        <H1 style={{ marginTop: 24 }}>You're set up</H1>
        <P muted style={{ marginBottom: 18 }}>{made.name} is ready. Share this code with your staff so they can join and see their shifts.</P>
        <Card style={{ alignItems: 'center', paddingVertical: 24 }}>
          <P small muted>Course code</P>
          <Text style={{ fontSize: 40, fontWeight: '700', letterSpacing: 6, color: C.ink, marginTop: 4 }} accessibilityLabel={`Course code ${made.code.split('').join(' ')}`}>{made.code}</Text>
        </Card>
        <Button title="Share the code" kind="ghost" onPress={() => Share.share({ message: `Join ${made.name} on Pro Shop Scheduler with the course code ${made.code}` })} style={{ marginBottom: 10 }} />
        <Button title="Build my first month" onPress={() => { router.replace('/month'); setTimeout(() => router.push('/build'), 50) }} />
      </Screen>
    )
  }

  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between', marginTop: 8, marginBottom: 18 }}>
        <Text style={[s.small, s.mut]}>Step {step + 1} of {STEPS}</Text>
        <View style={{ flexDirection: 'row', gap: 4 }}>
          {Array.from({ length: STEPS }, (_, i) => <View key={i} style={{ width: 28, height: 4, borderRadius: 2, backgroundColor: i <= step ? C.ink : C.line }} />)}
        </View>
      </Row>

      {step === 0 && <>
        <H1>What's your course called?</H1>
        <P muted style={{ marginBottom: 18 }}>This is what your staff will see.</P>
        <Field label="Course name" value={name} onChangeText={setName} placeholder="e.g. The Quarry Golf Club" maxLength={80} autoFocus />
      </>}

      {step === 1 && <>
        <H1>How many shifts do you run each day?</H1>
        <P muted style={{ marginBottom: 22 }}>For example, 3 if you have an opening, a mid and a closing shift. You can change this later.</P>
        <Card style={{ alignItems: 'center', paddingVertical: 22 }}>
          <Stepper label="shifts" value={count} min={1} max={8} onChange={setShiftCount} />
          <P muted small style={{ marginTop: 10 }}>{count === 1 ? '1 shift' : `${count} shifts`} a day</P>
        </Card>
      </>}

      {step === 2 && <>
        <H1>Set up your shifts</H1>
        <P muted style={{ marginBottom: 16 }}>Give each shift a name and its time range, and how many people it needs.</P>
        <ShiftEditor shifts={shifts} onChange={(x) => { setShifts(x); setCount(x.length); setTouched(true) }} />
        <Button title="Add another shift" kind="ghost" onPress={() => setShiftCount(count + 1)} disabled={count >= 8} />
      </>}

      {step === 3 && <>
        <H1>Who's on your team?</H1>
        <P muted style={{ marginBottom: 16 }}>One name per line, as it should appear on the schedule. You can add days off and other details later.</P>
        <TextInput multiline value={team} onChangeText={setTeam} placeholder={'Alex\nBrooke\nCarlos'} placeholderTextColor="#9a9a9a" accessibilityLabel="Team names, one per line"
          style={[s.input, { minHeight: 180, textAlignVertical: 'top' }]} />
        <P small muted style={{ marginTop: 6 }}>{names.length ? `${names.length} ${names.length === 1 ? 'person' : 'people'}` : 'You can also skip this and add people later.'}</P>
        <Card style={{ marginTop: 16 }}>
          <P small muted>Your shifts</P>
          {shifts.map((x) => <P key={x.id} small>{x.name}: {clock(x.start_time)}–{clock(x.end_time)} · {x.per_day.every((n) => n === x.per_day[0]) ? `${x.per_day[0]} a day` : 'varies by day'}</P>)}
        </Card>
      </>}

      {err ? <P style={{ color: C.bad, marginVertical: 8 }}>{err}</P> : null}
      <Row style={{ marginTop: 14 }}>
        <Button title="Back" kind="ghost" onPress={() => (step ? setStep(step - 1) : router.back())} style={{ flex: 1 }} />
        {step < STEPS - 1
          ? <Button title="Next" onPress={next} style={{ flex: 2 }} />
          : <Button title="Create my course" onPress={finish} busy={busy} style={{ flex: 2 }} />}
      </Row>
    </Screen>
  )
}
