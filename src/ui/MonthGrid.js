// The month as a grid: dates down the left (they stay put), people across (scroll sideways).
// Each week ends with a count row: days per person, split by shift. The last column shows each day's
// count per shift, e.g. "O3 M1 C3", and is marked when a day is short of what the shifts need.
import { Fragment } from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'
import { C, kindBg, shiftCode } from './theme'
import { DOW, daysInMonth, pd, weekKey } from '../lib/time'
import { shiftNeed, tally } from '../lib/fill'

const CW = 50, CH = 40, LW = 64, HH = 44

export function MonthGrid({ month, days, staff, shifts, shiftById, me, onCell, showCounts }) {
  const dates = daysInMonth(month)
  const t = tally(dates, days, staff, shifts)
  const rows = []
  dates.forEach((d, i) => {
    if (i === 0 || weekKey(d) !== weekKey(dates[i - 1])) rows.push({ band: weekKey(d) })
    rows.push({ d })
    if (showCounts && (i === dates.length - 1 || weekKey(d) !== weekKey(dates[i + 1]))) rows.push({ week: weekKey(d) })
  })
  const breakdown = (by) => shifts.filter((s) => by[s.id]).map((s) => `${shiftCode(s)}${by[s.id]}`).join(' ')
  const bandLabel = (wk) => { const a = pd(wk), b = pd(wk); b.setDate(b.getDate() + 6); const f = (x) => `${x.getDate()} ${x.toLocaleString('en-US', { month: 'short' }).toUpperCase()}`; return `${f(a)} – ${f(b)}` }

  return (
    <ScrollView style={{ borderWidth: 1, borderColor: C.line, borderRadius: 14 }} nestedScrollEnabled>
      <View style={{ flexDirection: 'row' }}>
        {/* Dates */}
        <View style={{ width: LW, borderRightWidth: 1, borderRightColor: C.line, backgroundColor: '#fff' }}>
          <View style={{ height: HH, justifyContent: 'flex-end', padding: 6, backgroundColor: C.soft }}><Text style={{ fontSize: 12, color: C.mut, fontWeight: '600' }}>Date</Text></View>
          {rows.map((r) => r.band ? <View key={'b' + r.band} style={{ height: 22, backgroundColor: C.soft, borderTopWidth: 2, borderTopColor: C.ink }} />
            : r.week ? <View key={'w' + r.week} style={{ height: 34, justifyContent: 'center', paddingHorizontal: 6, backgroundColor: C.soft }}><Text style={{ fontSize: 12, fontWeight: '700', color: C.ink }}>Week</Text></View>
            : (
              <View key={r.d} style={{ height: CH, justifyContent: 'center', paddingHorizontal: 6, borderTopWidth: 1, borderTopColor: C.line, opacity: days[r.d]?.closed ? 0.5 : 1 }}>
                <Text style={{ fontSize: 13, fontWeight: '600', color: C.ink }}>{DOW[pd(r.d).getDay()]} {pd(r.d).getDate()}</Text>
              </View>
            ))}
        </View>
        {/* People and counts */}
        <ScrollView horizontal nestedScrollEnabled showsHorizontalScrollIndicator>
          <View>
            <View style={{ flexDirection: 'row', height: HH, backgroundColor: C.soft }}>
              {staff.map((p) => (
                <View key={p.id} style={{ width: CW, justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 6, backgroundColor: p.id === me ? '#ececec' : C.soft }}>
                  <Text numberOfLines={1} style={{ fontSize: 12, fontWeight: '600', color: C.ink, maxWidth: CW - 4 }}>{p.name}</Text>
                </View>
              ))}
              {showCounts && <View style={{ width: 92, justifyContent: 'flex-end', padding: 6 }}><Text style={{ fontSize: 12, fontWeight: '600', color: C.ink }}>Day</Text></View>}
            </View>
            {rows.map((r) => {
              if (r.band) return <View key={'b' + r.band} style={{ height: 22, justifyContent: 'center', paddingLeft: 8, backgroundColor: C.soft, borderTopWidth: 2, borderTopColor: C.ink }}><Text style={{ fontSize: 11, fontWeight: '700', color: C.ink, letterSpacing: 0.5 }}>{bandLabel(r.band)}</Text></View>
              if (r.week) {
                const w = t.weeks[r.week] || {}
                return (
                  <View key={'w' + r.week} style={{ flexDirection: 'row', height: 34, backgroundColor: C.soft }}>
                    {staff.map((p) => (
                      <View key={p.id} style={{ width: CW, alignItems: 'center', justifyContent: 'center' }}>
                        <Text style={{ fontSize: 13, fontWeight: '700', color: (w[p.id]?.total || 0) > 5 ? C.bad : C.ink }}>{w[p.id]?.total || 0}</Text>
                        <Text style={{ fontSize: 9.5, color: C.mut }} numberOfLines={1}>{breakdown(w[p.id]?.by || {})}</Text>
                      </View>
                    ))}
                    {showCounts && <View style={{ width: 92 }} />}
                  </View>
                )
              }
              const a = days[r.d]?.assignments || {}
              const counts = {}
              for (const sid of Object.values(a)) counts[sid] = (counts[sid] || 0) + 1
              const short = shifts.some((s) => (counts[s.id] || 0) < shiftNeed(s, r.d))
              return (
                <View key={r.d} style={{ flexDirection: 'row', height: CH, borderTopWidth: 1, borderTopColor: C.line }}>
                  {days[r.d]?.closed ? <View style={{ width: CW * staff.length, justifyContent: 'center', paddingLeft: 10 }}><Text style={{ color: C.mut, fontStyle: 'italic' }}>Closed</Text></View>
                    : staff.map((p) => {
                      const sh = shiftById[a[p.id]]
                      return (
                        <Pressable key={p.id} disabled={!onCell} onPress={() => onCell?.(r.d, p.id)} accessibilityRole={onCell ? 'button' : undefined}
                          accessibilityLabel={`${p.name}, ${DOW[pd(r.d).getDay()]} ${pd(r.d).getDate()}: ${sh ? sh.name : 'off'}`}
                          style={{ width: CW, alignItems: 'center', justifyContent: 'center', backgroundColor: sh ? kindBg(sh.kind) : '#fff',
                            borderLeftWidth: p.id === me ? 2 : 0, borderRightWidth: p.id === me ? 2 : 0, borderColor: C.ink }}>
                          <Text style={{ fontSize: 15, fontWeight: sh ? '700' : '400', color: sh ? C.ink : '#b5b5b5' }}>{sh ? shiftCode(sh) : '·'}</Text>
                        </Pressable>
                      )
                    })}
                  {showCounts && (
                    <View style={{ width: 92, justifyContent: 'center', paddingHorizontal: 6 }}>
                      <Text style={{ fontSize: 12, color: short ? C.bad : C.ink, fontWeight: short ? '700' : '400' }}>
                        {shifts.map((s) => `${shiftCode(s)}${counts[s.id] || 0}`).join(' ')}
                      </Text>
                    </View>
                  )}
                </View>
              )
            })}
          </View>
        </ScrollView>
      </View>
    </ScrollView>
  )
}
