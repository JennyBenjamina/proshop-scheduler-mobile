// One person's preferences (managers): weekly days off, which shifts they can work, whether Fill schedules them.
import { useState } from 'react'
import { Switch, Text, View } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import { useApp } from '../src/data/AppContext'
import { Button, Chip, Field, H1, P, Row, Screen, s } from '../src/ui/ui'
import { C } from '../src/ui/theme'
import { DOW } from '../src/lib/time'

export default function Person() {
  const { id } = useLocalSearchParams()
  const { api, courseId, allStaff, shifts, reloadCourse, setToast } = useApp()
  const p0 = allStaff.find((x) => x.id === id)
  const [p, setP] = useState(p0 ? { ...p0 } : null)
  const [busy, setBusy] = useState(false)
  if (!p) return <Screen><P>Not found.</P></Screen>
  const toggle = (k, v) => setP((x) => ({ ...x, [k]: (x[k] || []).includes(v) ? x[k].filter((y) => y !== v) : [...(x[k] || []), v] }))
  async function save() {
    if (!p.name.trim()) return setToast('Enter a name')
    setBusy(true)
    try { await api.saveStaff(courseId, [p]); await reloadCourse(); router.back() } catch (e) { setToast(e.message) } finally { setBusy(false) }
  }
  return (
    <Screen>
      <H1 style={{ marginTop: 12 }}>{p0.name}</H1>
      <Field label="Name" value={p.name} onChangeText={(v) => setP({ ...p, name: v })} maxLength={40} />
      <Text style={s.label}>Days off every week</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
        {[1, 2, 3, 4, 5, 6, 0].map((d) => <Chip key={d} label={DOW[d]} on={(p.days_off || []).includes(d)} onPress={() => toggle('days_off', d)} />)}
      </View>
      <Text style={s.label}>Shifts they work <Text style={[s.small, s.mut, { fontWeight: '400' }]}>(none picked = any)</Text></Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
        {shifts.map((x) => <Chip key={x.id} label={x.name} on={(p.shift_ids || []).includes(x.id)} onPress={() => toggle('shift_ids', x.id)} />)}
      </View>
      <Row style={{ justifyContent: 'space-between', marginBottom: 12 }}>
        <View style={{ flex: 1 }}><Text style={s.p}>Fill schedules them</Text><Text style={[s.small, s.mut]}>Off = you schedule them by hand</Text></View>
        <Switch value={p.equal_share !== false} onValueChange={(v) => setP({ ...p, equal_share: v })} accessibilityLabel="Fill schedules them" trackColor={{ true: C.ink }} />
      </Row>
      <Row style={{ justifyContent: 'space-between', marginBottom: 20 }}>
        <View style={{ flex: 1 }}><Text style={s.p}>On the schedule</Text><Text style={[s.small, s.mut]}>Off = hidden from the month (e.g. left the team)</Text></View>
        <Switch value={p.active !== false} onValueChange={(v) => setP({ ...p, active: v })} accessibilityLabel="On the schedule" trackColor={{ true: C.ink }} />
      </Row>
      <Row><Button title="Cancel" kind="ghost" onPress={() => router.back()} style={{ flex: 1 }} /><Button title="Save" onPress={save} busy={busy} style={{ flex: 2 }} /></Row>
    </Screen>
  )
}
