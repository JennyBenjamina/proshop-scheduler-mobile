// Pick a time without the keyboard: hour, minutes (15-minute steps) and AM/PM. Value is 'HH:MM' (24-hour).
import { useState } from 'react'
import { Modal, Pressable, Text, View } from 'react-native'
import { C } from './theme'
import { Button, Chip, H2, s } from './ui'
import { clock } from '../lib/time'

export function TimeField({ label, value, onChange }) {
  const [open, setOpen] = useState(false)
  const [h, m] = (value || '06:00').split(':').map(Number)
  const [hour, setHour] = useState(h % 12 || 12)
  const [min, setMin] = useState(m - (m % 5))
  const [pm, setPm] = useState(h >= 12)
  const apply = () => {
    const H = (hour % 12) + (pm ? 12 : 0)
    onChange(`${String(H).padStart(2, '0')}:${String(min).padStart(2, '0')}`)
    setOpen(false)
  }
  return (
    <View style={{ flex: 1 }}>
      {label ? <Text style={s.label}>{label}</Text> : null}
      <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${clock(value)}. Change`} onPress={() => setOpen(true)} style={[s.input, { paddingVertical: 12 }]}>
        <Text style={{ fontSize: 16, color: C.ink }}>{clock(value)}</Text>
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,.3)', justifyContent: 'flex-end' }} onPress={() => setOpen(false)}>
          <Pressable style={{ backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, paddingBottom: 36 }}>
            <H2>{label}</H2>
            <Text style={[s.label, { marginTop: 4 }]}>Hour</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {[12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((x) => <Chip key={x} label={String(x)} on={hour === x} onPress={() => setHour(x)} style={{ minWidth: 48, alignItems: 'center' }} />)}
            </View>
            <Text style={[s.label, { marginTop: 14 }]}>Minutes</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {[0, 15, 30, 45].concat([5, 10, 20, 25, 35, 40, 50, 55].includes(min) ? [min] : []).map((x) => <Chip key={x} label={`:${String(x).padStart(2, '0')}`} on={min === x} onPress={() => setMin(x)} />)}
            </View>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
              <Chip label="AM" on={!pm} onPress={() => setPm(false)} /><Chip label="PM" on={pm} onPress={() => setPm(true)} />
            </View>
            <Button title={`Set ${hour}:${String(min).padStart(2, '0')} ${pm ? 'PM' : 'AM'}`} onPress={apply} style={{ marginTop: 20 }} />
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  )
}
