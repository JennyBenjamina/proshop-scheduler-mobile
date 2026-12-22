// Set up a course's shifts: a name, a time range, an optional kind (open / mid / close) and how many
// people each one needs every day, or per weekday. Used in onboarding and in Settings.
import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { C, kindBg } from './theme'
import { Chip, Field, Row, Stepper, s } from './ui'
import { TimeField } from './TimeField'
import { DOW, hoursOf } from '../lib/time'
import { uid } from '../data/api'

const SUGGEST = [
  { name: 'Open', kind: 'open', start_time: '06:00', end_time: '14:00' },
  { name: 'Close', kind: 'close', start_time: '12:00', end_time: '20:00' },
  { name: 'Mid', kind: 'mid', start_time: '09:00', end_time: '17:00' },
]
// A new shift, with a sensible name and times based on how many there already are.
export function newShift(i, total) {
  const base = total === 2 ? [SUGGEST[0], SUGGEST[1]][i] : total === 3 ? [SUGGEST[0], SUGGEST[2], SUGGEST[1]][i] : SUGGEST[i]
  return { id: uid(), name: base?.name || `Shift ${i + 1}`, code: '', kind: base?.kind || null, start_time: base?.start_time || '08:00', end_time: base?.end_time || '16:00', per_day: [1, 1, 1, 1, 1, 1, 1] }
}

export function ShiftEditor({ shifts, onChange, canRemove = true }) {
  const set = (i, patch) => onChange(shifts.map((x, j) => (j === i ? { ...x, ...patch } : x)))
  return (
    <View>
      {shifts.map((sh, i) => <ShiftCard key={sh.id} sh={sh} i={i} set={(p) => set(i, p)}
        onRemove={canRemove && shifts.length > 1 ? () => onChange(shifts.filter((_, j) => j !== i)) : null} />)}
    </View>
  )
}

function ShiftCard({ sh, i, set, onRemove }) {
  const sameEveryDay = sh.per_day.every((n) => n === sh.per_day[0])
  const [byDay, setByDay] = useState(!sameEveryDay)
  const hrs = sh.start_time && sh.end_time ? hoursOf(sh) : 0
  return (
    <View style={[s.card, { backgroundColor: kindBg(sh.kind) }]}>
      <Row style={{ justifyContent: 'space-between', marginBottom: 10 }}>
        <Text style={[s.h2, { marginBottom: 0 }]}>Shift {i + 1}</Text>
        {onRemove && <Pressable accessibilityRole="button" accessibilityLabel={`Remove shift ${i + 1}`} onPress={onRemove}><Text style={{ color: C.bad, fontSize: 15 }}>Remove</Text></Pressable>}
      </Row>
      <Row style={{ alignItems: 'flex-start' }}>
        <Field label="Name" value={sh.name} onChangeText={(v) => set({ name: v })} placeholder="e.g. Open" maxLength={40} style={{ flex: 3 }} />
        <Field label="Short" value={sh.code} onChangeText={(v) => set({ code: v.toUpperCase().slice(0, 4) })} placeholder={(sh.name || '?')[0]?.toUpperCase()} maxLength={4} autoCapitalize="characters" style={{ flex: 1.3 }} />
      </Row>
      <Row style={{ alignItems: 'flex-start', marginBottom: 6 }}>
        <TimeField label="Starts" value={sh.start_time} onChange={(v) => set({ start_time: v })} />
        <TimeField label="Ends" value={sh.end_time} onChange={(v) => set({ end_time: v })} />
      </Row>
      <Text style={[s.small, s.mut, { marginBottom: 12 }]}>{hrs ? `${hrs % 1 ? hrs.toFixed(2).replace(/0$/, '') : hrs} hours` : ''}</Text>
      <Text style={s.label}>Kind <Text style={[s.small, s.mut, { fontWeight: '400' }]}>(optional; helps balance early and late shifts)</Text></Text>
      <Row style={{ flexWrap: 'wrap', marginBottom: 14, gap: 8 }}>
        {[['open', 'Opening'], ['mid', 'Mid'], ['close', 'Closing'], [null, 'None']].map(([k, t]) => <Chip key={t} label={t} on={(sh.kind || null) === k} onPress={() => set({ kind: k })} />)}
      </Row>
      <Text style={s.label}>People needed</Text>
      {!byDay ? (
        <Row style={{ justifyContent: 'space-between' }}>
          <Text style={s.p}>Every day</Text>
          <Stepper label="people" value={sh.per_day[0]} min={0} max={20} onChange={(n) => set({ per_day: Array(7).fill(n) })} />
        </Row>
      ) : (
        <View style={{ gap: 6 }}>
          {[1, 2, 3, 4, 5, 6, 0].map((d) => (
            <Row key={d} style={{ justifyContent: 'space-between' }}>
              <Text style={s.p}>{DOW[d]}</Text>
              <Stepper label={`people on ${DOW[d]}`} value={sh.per_day[d]} min={0} max={20} onChange={(n) => set({ per_day: sh.per_day.map((x, j) => (j === d ? n : x)) })} />
            </Row>
          ))}
        </View>
      )}
      <Pressable accessibilityRole="button" onPress={() => { if (byDay) set({ per_day: Array(7).fill(sh.per_day[1]) }); setByDay(!byDay) }} style={{ marginTop: 10 }}>
        <Text style={{ textDecorationLine: 'underline', color: C.ink, fontSize: 15 }}>{byDay ? 'Same every day' : 'Different by day of the week'}</Text>
      </Pressable>
    </View>
  )
}

// Problems that stop the shifts being saved.
export function shiftProblems(shifts) {
  const out = []
  shifts.forEach((x, i) => {
    if (!x.name.trim()) out.push(`Shift ${i + 1} needs a name`)
    if (x.start_time === x.end_time) out.push(`${x.name || `Shift ${i + 1}`} starts and ends at the same time`)
  })
  const names = shifts.map((x) => x.name.trim().toLowerCase())
  if (new Set(names).size !== names.length) out.push('Two shifts have the same name')
  return out
}
