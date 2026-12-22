// Month switcher: ‹ January 2027 ›, plus "Draft" for managers when the month isn't published.
import { Pressable, Text, View } from 'react-native'
import Ionicons from '@expo/vector-icons/Ionicons'
import { useApp } from '../data/AppContext'
import { addMonths, monthName } from '../lib/time'
import { C } from './theme'

export function MonthBar() {
  const { month, setMonth, isManager, months, published } = useApp()
  const exists = months.some((m) => m.month === month)
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
      <Pressable accessibilityLabel="Previous month" onPress={() => setMonth(addMonths(month, -1))} hitSlop={10} style={{ padding: 8 }}><Ionicons name="chevron-back" size={22} color={C.ink} /></Pressable>
      <View style={{ alignItems: 'center' }}>
        <Text style={{ fontSize: 22, fontWeight: '700', color: C.ink }} accessibilityRole="header">{monthName(month)}</Text>
        {isManager && <Text style={{ fontSize: 13, color: C.mut }}>{!exists ? 'Not started' : published ? 'Published · staff can see it' : 'Draft · staff can’t see it yet'}</Text>}
      </View>
      <Pressable accessibilityLabel="Next month" onPress={() => setMonth(addMonths(month, 1))} hitSlop={10} style={{ padding: 8 }}><Ionicons name="chevron-forward" size={22} color={C.ink} /></Pressable>
    </View>
  )
}
