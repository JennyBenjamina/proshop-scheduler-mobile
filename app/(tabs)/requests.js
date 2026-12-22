// Requests: staff ask for a day off or a swap; managers approve or deny. Staff only see their own.
import { useState } from 'react'
import { Text, View } from 'react-native'
import { router } from 'expo-router'
import { useApp } from '../../src/data/AppContext'
import { Button, Card, H1, P, Row, Screen, s } from '../../src/ui/ui'
import { C } from '../../src/ui/theme'
import { fmtDay } from '../../src/lib/time'

export default function Requests() {
  const { api, requests, isManager, myStaffId, allStaff, shiftById, reload, setToast } = useApp()
  const [busy, setBusy] = useState('')
  const name = (id) => allStaff.find((p) => p.id === id)?.name || 'Someone'
  const mine = isManager ? requests : requests.filter((r) => r.staff_id === myStaffId || r.to_staff_id === myStaffId)
  const waiting = mine.filter((r) => r.status === 'pending'), done = mine.filter((r) => r.status !== 'pending').slice(0, 30)
  async function decide(r, ok) {
    setBusy(r.id)
    try { await api.decideRequest(r.id, ok); await reload(); setToast(ok ? 'Approved. The schedule is updated.' : 'Denied.') }
    catch (e) { setToast(e.message) } finally { setBusy('') }
  }
  const text = (r) => r.type === 'timeoff' ? `${name(r.staff_id)} asks for ${fmtDay(r.date)} off` : `${name(r.staff_id)} ⇄ ${name(r.to_staff_id)} on ${fmtDay(r.date)}`
  const Item = ({ r }) => (
    <View style={{ paddingVertical: 12, borderTopWidth: 1, borderTopColor: C.line }}>
      <Text style={s.p}>{text(r)}</Text>
      {r.note ? <Text style={[s.small, s.mut]}>“{r.note}”</Text> : null}
      {r.status === 'pending' && isManager ? (
        <Row style={{ marginTop: 8 }}>
          <Button small title="Approve" onPress={() => decide(r, true)} busy={busy === r.id} style={{ flex: 1 }} />
          <Button small kind="ghost" title="Deny" onPress={() => decide(r, false)} disabled={busy === r.id} style={{ flex: 1 }} />
        </Row>
      ) : <Text style={[s.small, { marginTop: 4, color: r.status === 'denied' ? C.bad : C.mut, fontWeight: '600' }]}>{r.status === 'pending' ? 'Waiting for a manager' : r.status}</Text>}
    </View>
  )
  return (
    <Screen>
      <H1 style={{ marginTop: 8 }}>Requests</H1>
      <P muted style={{ marginBottom: 14 }}>{isManager ? 'Approving a request updates the schedule right away.' : 'Ask for a day off or a swap. A manager approves it.'}</P>
      {myStaffId && <Button title="New request" onPress={() => router.push('/request-new')} style={{ marginBottom: 16 }} />}
      <Card><Text style={s.h2}>Waiting ({waiting.length})</Text>{waiting.length ? waiting.map((r) => <Item key={r.id} r={r} />) : <P muted>Nothing waiting.</P>}</Card>
      {done.length > 0 && <Card><Text style={s.h2}>Decided</Text>{done.map((r) => <Item key={r.id} r={r} />)}</Card>}
    </Screen>
  )
}
