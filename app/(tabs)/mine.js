// A staff member's own shifts: the next one up top, then the rest of the month.
import { Text, View } from 'react-native'
import { useApp } from '../../src/data/AppContext'
import { Card, H1, Loading, P, Screen, s } from '../../src/ui/ui'
import { MonthBar } from '../../src/ui/MonthBar'
import { C, kindBg } from '../../src/ui/theme'
import { DOW, MON, clock, daysInMonth, fmtDayLong, hoursOf, pd, todayIso } from '../../src/lib/time'

export default function Mine() {
  const { days, month, myStaffId, staff, shiftById, published, isManager, course } = useApp()
  const me = staff.find((p) => p.id === myStaffId)
  const T = todayIso()
  if (!me) return <Screen><P muted>You're not on this course's schedule.</P></Screen>
  const list = days ? daysInMonth(month).filter((d) => days[d]) : []
  const mine = list.map((d) => ({ d, sh: shiftById[days[d]?.assignments?.[me.id]], closed: days[d]?.closed }))
  const next = mine.find((x) => x.d >= T && x.sh)
  const hours = mine.filter((x) => x.sh).reduce((a, x) => a + hoursOf(x.sh), 0)
  return (
    <Screen>
      <P muted small style={{ marginTop: 4 }}>{course?.name} · {me.name}</P>
      <MonthBar />
      {days === null ? <Loading /> : !published && !isManager ? <P muted style={{ textAlign: 'center', marginTop: 20 }}>This month isn’t posted yet.</P> : <>
        {next && (
          <Card style={{ borderLeftWidth: 6, borderLeftColor: C.ink }}>
            <P small muted>{next.d === T ? 'Today' : 'Next shift'}</P>
            <H1 style={{ fontSize: 24, marginBottom: 2 }}>{fmtDayLong(next.d)}</H1>
            <P>{next.sh.name} · {clock(next.sh.start_time)} – {clock(next.sh.end_time)}</P>
          </Card>
        )}
        <P small muted style={{ marginBottom: 8 }}>{mine.filter((x) => x.sh).length} shifts · {Math.round(hours)} hours</P>
        {mine.map(({ d, sh, closed }) => {
          const x = pd(d)
          return (
            <View key={d} style={{ flexDirection: 'row', borderTopWidth: 1, borderTopColor: C.line, opacity: d < T ? 0.5 : 1 }}>
              <View style={{ width: 62, paddingVertical: 8, alignItems: 'center', backgroundColor: sh ? C.ink : C.soft }}>
                <Text style={{ fontSize: 11, color: sh ? '#fff' : C.mut }}>{DOW[x.getDay()].toUpperCase()}</Text>
                <Text style={{ fontSize: 20, fontWeight: '700', color: sh ? '#fff' : C.ink }}>{x.getDate()}</Text>
                <Text style={{ fontSize: 10, color: sh ? '#fff' : C.mut }}>{MON[x.getMonth()].slice(0, 3).toUpperCase()}</Text>
              </View>
              <View style={{ flex: 1, justifyContent: 'center', paddingHorizontal: 14, backgroundColor: sh ? kindBg(sh.kind) : '#fff' }}>
                <Text style={[s.p, { fontWeight: sh ? '700' : '400', color: sh ? C.ink : C.mut }]}>{closed ? 'Closed' : sh ? sh.name : 'Off'}</Text>
                {sh && <Text style={[s.small, s.mut]}>{clock(sh.start_time)} – {clock(sh.end_time)}</Text>}
              </View>
            </View>
          )
        })}
      </>}
    </Screen>
  )
}
