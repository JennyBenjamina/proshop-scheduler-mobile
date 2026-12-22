// One day: who's on each shift, and who's off.
import { useEffect, useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import Ionicons from '@expo/vector-icons/Ionicons'
import { useApp } from '../../src/data/AppContext'
import { Card, Loading, P, Screen, s } from '../../src/ui/ui'
import { C, kindBg } from '../../src/ui/theme'
import { addDays, clock, daysInMonth, fmtDayLong, monthOf, todayIso } from '../../src/lib/time'
import { shiftNeed } from '../../src/lib/fill'

export default function Day() {
  const { days, month, setMonth, staff, shifts, myStaffId, published, isManager } = useApp()
  const dates = daysInMonth(month)
  const [date, setDate] = useState(dates.includes(todayIso()) ? todayIso() : dates[0])
  useEffect(() => { if (!dates.includes(date)) setDate(dates.includes(todayIso()) ? todayIso() : dates[0]) }, [month]) // eslint-disable-line react-hooks/exhaustive-deps
  const go = (n) => { const d = addDays(date, n); if (monthOf(d) !== month) setMonth(monthOf(d)); setDate(d) }
  const a = days?.[date]?.assignments || {}
  const name = (id) => staff.find((p) => p.id === id)?.name || '?'
  const off = staff.filter((p) => !a[p.id])
  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: C.soft, borderRadius: 14, padding: 10, marginBottom: 14 }}>
        <Pressable accessibilityLabel="Previous day" onPress={() => go(-1)} hitSlop={10} style={{ padding: 6 }}><Ionicons name="chevron-back" size={22} color={C.ink} /></Pressable>
        <Text style={{ fontSize: 18, fontWeight: '700', color: C.ink }} accessibilityRole="header">{fmtDayLong(date)}</Text>
        <Pressable accessibilityLabel="Next day" onPress={() => go(1)} hitSlop={10} style={{ padding: 6 }}><Ionicons name="chevron-forward" size={22} color={C.ink} /></Pressable>
      </View>
      {days === null ? <Loading /> : !published && !isManager ? <P muted style={{ textAlign: 'center' }}>This month isn’t posted yet.</P>
        : days[date]?.closed ? <P muted style={{ textAlign: 'center' }}>Closed</P> : <>
          {(days[date]?.events || []).length > 0 && <P muted style={{ textAlign: 'center', marginBottom: 10 }}>{days[date].events.join(' · ')}</P>}
          {shifts.map((sh) => {
            const who = Object.entries(a).filter(([, x]) => x === sh.id).map(([id]) => id)
            const need = shiftNeed(sh, date)
            return (
              <Card key={sh.id} style={{ backgroundColor: kindBg(sh.kind) }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
                  <Text style={s.h2}>{sh.name} <Text style={[s.small, s.mut]}>· {who.length}{isManager && who.length < need ? ` of ${need}` : ''}</Text></Text>
                  <Text style={[s.small, s.mut]}>{clock(sh.start_time)} – {clock(sh.end_time)}</Text>
                </View>
                {who.length ? who.map((id) => (
                  <View key={id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 }}>
                    <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#fff', fontWeight: '700' }}>{name(id)[0]}</Text></View>
                    <Text style={[s.p, id === myStaffId && { fontWeight: '700' }]}>{name(id)}{id === myStaffId ? ' (you)' : ''}</Text>
                  </View>
                )) : <P muted small>Nobody</P>}
              </Card>
            )
          })}
          <P small muted>Off: {off.length ? off.map((p) => p.name).join(', ') : 'nobody'}</P>
        </>}
    </Screen>
  )
}
