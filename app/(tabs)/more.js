// More: the course code to share, shifts and team (managers), switching courses, demo view, sign out.
import { Share, Text, View } from 'react-native'
import { router } from 'expo-router'
import { useApp } from '../../src/data/AppContext'
import { Button, Card, Chip, H1, P, Screen, s } from '../../src/ui/ui'
import { C } from '../../src/ui/theme'
import { clock } from '../../src/lib/time'

export default function More() {
  const { course, courses, courseId, setCourseId, isManager, shifts, staff, mode, api, myStaffId, reload, signOut, reloadCourse } = useApp()
  if (!course) return <Screen><P muted>No course open.</P></Screen>
  async function viewAs(id) { await api.demoViewAs(courseId, id); await reload(); router.replace(id ? '/mine' : '/month') }
  return (
    <Screen>
      <H1 style={{ marginTop: 8 }}>{course.name}</H1>
      <P muted style={{ marginBottom: 14 }}>{isManager ? 'Manager' : 'Staff'}{mode === 'demo' ? ' · demo' : ''}</P>
      <Card>
        <P small muted>Course code</P>
        <Text style={{ fontSize: 30, fontWeight: '700', letterSpacing: 5, color: C.ink }}>{course.code}</Text>
        <P small muted style={{ marginBottom: 10 }}>Staff join the app with this code, then pick their name.</P>
        <Button small kind="ghost" title="Share the code" onPress={() => Share.share({ message: `Join ${course.name} on Pro Shop Scheduler with the course code ${course.code}` })} />
      </Card>
      {isManager && <>
        <Card>
          <Text style={s.h2}>Shifts</Text>
          {shifts.map((x) => <P key={x.id} small>{x.name}: {clock(x.start_time)}–{clock(x.end_time)}</P>)}
          <Button small kind="ghost" title="Change shifts" onPress={() => router.push('/shifts')} style={{ marginTop: 10 }} />
        </Card>
        <Card>
          <Text style={s.h2}>Team</Text>
          <P small muted>{staff.length} {staff.length === 1 ? 'person' : 'people'}</P>
          <Button small kind="ghost" title="Team and preferences" onPress={() => router.push('/team')} style={{ marginTop: 10 }} />
        </Card>
      </>}
      {mode === 'demo' && (
        <Card>
          <Text style={s.h2}>See the app as…</Text>
          <P small muted style={{ marginBottom: 10 }}>Demo only: switch between the manager and a staff member's view.</P>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <Chip label="Manager" on={!myStaffId} onPress={() => viewAs(null)} />
            {staff.slice(0, 6).map((p) => <Chip key={p.id} label={p.name} on={myStaffId === p.id} onPress={() => viewAs(p.id)} />)}
          </View>
        </Card>
      )}
      {courses?.length > 1 && (
        <Card>
          <Text style={s.h2}>Your courses</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {courses.map((x) => <Chip key={x.course.id} label={x.course.name} on={x.course.id === courseId} onPress={() => { setCourseId(x.course.id); router.replace('/') }} />)}
          </View>
        </Card>
      )}
      {mode === 'live' && <Button kind="ghost" title="Set up or join another course" onPress={() => router.push('/start')} style={{ marginBottom: 10 }} />}
      <Button kind="danger" title={mode === 'demo' ? 'Leave the demo' : 'Sign out'} onPress={async () => { await signOut(); router.replace('/welcome') }} />
    </Screen>
  )
}
