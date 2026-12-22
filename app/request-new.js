// A staff member asks for one of their upcoming shifts off, or to swap it with a teammate.
import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { router } from 'expo-router'
import { useApp } from '../src/data/AppContext'
import { Button, Chip, Field, H1, P, Row, Screen, s } from '../src/ui/ui'
import { C } from '../src/ui/theme'
import { fmtDay, todayIso } from '../src/lib/time'

export default function NewRequest() {
  const { api, courseId, days, myStaffId, staff, shiftById, reload, setToast } = useApp()
  const T = todayIso()
  const mine = Object.values(days || {}).filter((d) => d.date >= T && d.assignments?.[myStaffId]).sort((a, b) => a.date.localeCompare(b.date))
  const [type, setType] = useState('timeoff')
  const [date, setDate] = useState(mine[0]?.date || '')
  const [to, setTo] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  async function send() {
    if (type === 'swap' && !to) return setToast('Pick who to swap with')
    setBusy(true)
    try { await api.addRequest(courseId, { type, date, staff_id: myStaffId, to_staff_id: type === 'swap' ? to : null, note: note.trim() }); await reload(); setToast('Sent to your manager'); router.back() }
    catch (e) { setToast(e.message) } finally { setBusy(false) }
  }
  const a = days?.[date]?.assignments || {}
  return (
    <Screen>
      <H1 style={{ marginTop: 12 }}>New request</H1>
      {!mine.length ? <P muted>You have no upcoming shifts in this month.</P> : <>
        <Row style={{ marginVertical: 12 }}><Chip label="Day off" on={type === 'timeoff'} onPress={() => setType('timeoff')} /><Chip label="Swap" on={type === 'swap'} onPress={() => setType('swap')} /></Row>
        <Text style={s.label}>Which shift</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
          {mine.map((d) => <Chip key={d.date} label={`${fmtDay(d.date)} · ${shiftById[d.assignments[myStaffId]]?.name}`} on={date === d.date} onPress={() => setDate(d.date)} />)}
        </View>
        {type === 'swap' && <>
          <Text style={s.label}>Swap with</Text>
          {staff.filter((p) => p.id !== myStaffId).map((p) => (
            <Pressable key={p.id} onPress={() => setTo(p.id)} accessibilityRole="radio" accessibilityState={{ selected: to === p.id }}
              style={[s.card, { paddingVertical: 10, marginBottom: 6, borderColor: to === p.id ? C.ink : C.line, borderWidth: to === p.id ? 2 : 1 }]}>
              <Text style={s.p}>{p.name} <Text style={s.mut}>· {shiftById[a[p.id]]?.name || 'off that day'}</Text></Text>
            </Pressable>
          ))}
        </>}
        <Field label="Note (optional)" value={note} onChangeText={setNote} maxLength={200} placeholder="e.g. Already talked to them" style={{ marginTop: 8 }} />
        <Button title="Send request" onPress={send} busy={busy} />
      </>}
      <Button title="Cancel" kind="ghost" onPress={() => router.back()} style={{ marginTop: 10 }} />
    </Screen>
  )
}
