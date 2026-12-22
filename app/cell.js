// Change one person's shift on one day (managers).
import { Pressable, Text, View } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import { useApp } from '../src/data/AppContext'
import { Button, H1, P, Screen, s } from '../src/ui/ui'
import { C, kindBg } from '../src/ui/theme'
import { clock, fmtDayLong, monthOf } from '../src/lib/time'
import { shiftNeed } from '../src/lib/fill'

export default function Cell() {
  const { date, staffId } = useLocalSearchParams()
  const { api, courseId, days, staff, shifts, reloadMonth, setToast } = useApp()
  const p = staff.find((x) => x.id === staffId)
  const a = days?.[date]?.assignments || {}
  const cur = a[staffId]
  async function setTo(sid) {
    const next = { ...a }
    if (sid) next[staffId] = sid; else delete next[staffId]
    try { await api.saveDays(courseId, [{ date, month: monthOf(date), assignments: next }]); await reloadMonth(); router.back() }
    catch (e) { setToast(e.message) }
  }
  if (!p) return <Screen><P>Not found.</P></Screen>
  return (
    <Screen>
      <H1 style={{ marginTop: 12 }}>{p.name}</H1>
      <P muted style={{ marginBottom: 16 }}>{fmtDayLong(date)}</P>
      {shifts.map((sh) => {
        const n = Object.values(a).filter((x) => x === sh.id).length
        const need = shiftNeed(sh, date)
        return (
          <Pressable key={sh.id} onPress={() => setTo(sh.id)} accessibilityRole="radio" accessibilityState={{ selected: cur === sh.id }}
            style={[s.card, { backgroundColor: kindBg(sh.kind), borderColor: cur === sh.id ? C.ink : C.line, borderWidth: cur === sh.id ? 2 : 1, paddingVertical: 14 }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={[s.p, { fontWeight: '700' }]}>{sh.name}</Text>
              <Text style={[s.small, { color: n - (cur === sh.id ? 1 : 0) >= need ? C.mut : C.ink }]}>{n}/{need} filled</Text>
            </View>
            <Text style={[s.small, s.mut]}>{clock(sh.start_time)} – {clock(sh.end_time)}</Text>
          </Pressable>
        )
      })}
      <Button title="Off" kind={cur ? 'ghost' : 'primary'} onPress={() => setTo(null)} style={{ marginTop: 6 }} />
      <Button title="Cancel" kind="ghost" onPress={() => router.back()} style={{ marginTop: 10 }} />
    </Screen>
  )
}
