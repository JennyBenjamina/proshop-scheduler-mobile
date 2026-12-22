// The month for everyone. Managers can start the month, fill it, publish it and tap any cell to change it.
import { useState } from 'react'
import { View } from 'react-native'
import { router } from 'expo-router'
import { useApp } from '../../src/data/AppContext'
import { Button, Loading, P, Row, Screen } from '../../src/ui/ui'
import { MonthBar } from '../../src/ui/MonthBar'
import { MonthGrid } from '../../src/ui/MonthGrid'
import { clock } from '../../src/lib/time'
import { shiftCode } from '../../src/ui/theme'

export default function Month() {
  const { api, courseId, month, months, published, days, staff, shifts, shiftById, isManager, myStaffId, reloadCourse, reloadMonth, setToast } = useApp()
  const [busy, setBusy] = useState(false)
  const exists = months.some((m) => m.month === month)
  const canSee = isManager || published

  async function start() {
    setBusy(true)
    try { await api.createMonth(courseId, month); await reloadCourse(); await reloadMonth(); router.push('/build') }
    catch (e) { setToast(e.message) } finally { setBusy(false) }
  }
  async function publish(v) {
    setBusy(true)
    try { await api.setPublished(courseId, month, v); await reloadCourse(); setToast(v ? 'Published. Your team can see this month.' : 'Hidden from your team.') }
    catch (e) { setToast(e.message) } finally { setBusy(false) }
  }

  return (
    <Screen scroll={false}>
      <MonthBar />
      {!shifts.length ? <P muted>No shifts set up yet. {isManager ? 'Add them under More → Shifts.' : ''}</P>
        : !exists || !canSee ? (
          <View style={{ paddingVertical: 30 }}>
            <P muted style={{ textAlign: 'center', marginBottom: 16 }}>{isManager ? 'This month hasn’t been started.' : 'This month isn’t posted yet.'}</P>
            {isManager && <Button title="Start this month" onPress={start} busy={busy} />}
          </View>
        ) : days === null ? <Loading /> : (
          <>
            {isManager && (
              <Row style={{ marginBottom: 10 }}>
                <Button small title="Fill or redo…" onPress={() => router.push('/build')} style={{ flex: 1 }} />
                <Button small kind="ghost" title={published ? 'Unpublish' : 'Publish'} busy={busy} onPress={() => publish(!published)} style={{ flex: 1 }} />
              </Row>
            )}
            <P small muted style={{ marginBottom: 8 }}>{shifts.map((s) => `${shiftCode(s)} ${s.name} ${clock(s.start_time)}–${clock(s.end_time)}`).join('  ·  ')}</P>
            <View style={{ flex: 1, marginBottom: 8 }}>
              <MonthGrid month={month} days={days} staff={staff} shifts={shifts} shiftById={shiftById} me={myStaffId}
                showCounts={isManager} onCell={isManager ? (date, staffId) => router.push({ pathname: '/cell', params: { date, staffId } }) : null} />
            </View>
          </>
        )}
    </Screen>
  )
}
