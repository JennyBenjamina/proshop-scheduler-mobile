// Staff join their course: type the code from their manager, then pick their name from the team list.
import { useState } from 'react'
import { Pressable, Text } from 'react-native'
import { router } from 'expo-router'
import { useApp } from '../src/data/AppContext'
import { Button, Field, H1, P, Screen, s } from '../src/ui/ui'
import { C } from '../src/ui/theme'

export default function Join() {
  const { api, setCourseId, loadCourses } = useApp()
  const [code, setCode] = useState('')
  const [found, setFound] = useState(null)
  const [pick, setPick] = useState(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  async function look() {
    setErr(''); setBusy(true)
    try {
      const c = await api.lookupCode(code)
      if (!c) setErr('No course has that code. Check it with your manager.')
      else setFound(c)
    } catch (e) { setErr(e.message) } finally { setBusy(false) }
  }
  async function join() {
    setErr(''); setBusy(true)
    try { await api.joinCourse(code, pick); setCourseId(found.id); await loadCourses(); router.replace('/') }
    catch (e) { setErr(e.message) } finally { setBusy(false) }
  }

  return (
    <Screen>
      {!found ? <>
        <H1 style={{ marginTop: 24 }}>Join your course</H1>
        <P muted style={{ marginBottom: 18 }}>Enter the 6-letter code your manager gave you.</P>
        <Field label="Course code" value={code} onChangeText={(v) => setCode(v.toUpperCase())} placeholder="ABC234" autoCapitalize="characters" maxLength={6} autoFocus
          style={{ marginBottom: 18 }} />
        <Button title="Find my course" onPress={look} busy={busy} disabled={code.trim().length < 6} />
      </> : <>
        <H1 style={{ marginTop: 24 }}>{found.name}</H1>
        <P muted style={{ marginBottom: 16 }}>Which one is you?</P>
        {found.staff.length ? found.staff.map((p) => (
          <Pressable key={p.id} accessibilityRole="radio" accessibilityState={{ selected: pick === p.id }} onPress={() => setPick(p.id)}
            style={[s.card, { paddingVertical: 14, marginBottom: 8, borderColor: pick === p.id ? C.ink : C.line, borderWidth: pick === p.id ? 2 : 1 }]}>
            <Text style={[s.p, { fontWeight: pick === p.id ? '700' : '400' }]}>{p.name}</Text>
          </Pressable>
        )) : <P muted>Everyone on this team has already joined. Ask your manager to add you.</P>}
        <Button title="That's me" onPress={join} busy={busy} disabled={!pick} style={{ marginTop: 10 }} />
      </>}
      {err ? <P style={{ color: C.bad, marginTop: 12 }}>{err}</P> : null}
      <Button title="Back" kind="ghost" onPress={() => (found ? setFound(null) : router.back())} style={{ marginTop: 14 }} />
    </Screen>
  )
}
