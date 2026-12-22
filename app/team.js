// The team (managers): add people, and tap someone to set their days off and which shifts they work.
import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { router } from 'expo-router'
import { useApp } from '../src/data/AppContext'
import { uid } from '../src/data/api'
import { Button, Field, H1, P, Row, Screen, s } from '../src/ui/ui'
import { C } from '../src/ui/theme'
import { DOW } from '../src/lib/time'

export default function Team() {
  const { api, courseId, allStaff, shiftById, members, reloadCourse, setToast } = useApp()
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const joined = new Set(members.map((m) => m.staff_id).filter(Boolean))
  async function add() {
    const n = name.trim()
    if (!n) return
    if (allStaff.some((p) => p.name.toLowerCase() === n.toLowerCase())) return setToast(`${n} is already on the team`)
    setBusy(true)
    try { await api.saveStaff(courseId, [{ id: uid(), name: n, active: true, days_off: [], shift_ids: [], equal_share: true, sort: allStaff.length }]); setName(''); await reloadCourse() }
    catch (e) { setToast(e.message) } finally { setBusy(false) }
  }
  const sub = (p) => [p.active === false && 'Not on the schedule', p.equal_share === false && 'Scheduled by hand', (p.days_off || []).length && `Off ${p.days_off.map((d) => DOW[d]).join(', ')}`,
    (p.shift_ids || []).length && `Only ${p.shift_ids.map((id) => shiftById[id]?.name).filter(Boolean).join(', ')}`, joined.has(p.id) ? 'Joined the app' : 'Hasn’t joined yet'].filter(Boolean).join(' · ')
  return (
    <Screen>
      <H1 style={{ marginTop: 8 }}>Team</H1>
      <Row style={{ alignItems: 'flex-end', marginBottom: 6 }}>
        <Field label="Add a person" value={name} onChangeText={setName} placeholder="Name" style={{ flex: 1, marginBottom: 0 }} onSubmitEditing={add} />
        <Button small title="Add" onPress={add} busy={busy} disabled={!name.trim()} />
      </Row>
      <View style={{ marginTop: 14 }}>
        {allStaff.map((p) => (
          <Pressable key={p.id} onPress={() => router.push({ pathname: '/person', params: { id: p.id } })} accessibilityRole="button"
            style={{ paddingVertical: 12, borderTopWidth: 1, borderTopColor: C.line }}>
            <Text style={[s.p, { fontWeight: '600', color: p.active === false ? C.mut : C.ink }]}>{p.name}</Text>
            <Text style={[s.small, s.mut]}>{sub(p)}</Text>
          </Pressable>
        ))}
      </View>
      <Button title="Done" kind="ghost" onPress={() => router.back()} style={{ marginTop: 16 }} />
    </Screen>
  )
}
