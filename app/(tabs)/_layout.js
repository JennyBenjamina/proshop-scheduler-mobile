// The tabs at the bottom. "My shifts" only shows for people on the schedule; "More" holds settings.
import { Tabs } from 'expo-router/js-tabs'
import { Redirect } from 'expo-router'
import Ionicons from '@expo/vector-icons/Ionicons'
import { useApp } from '../../src/data/AppContext'
import { C } from '../../src/ui/theme'

export default function TabLayout() {
  const { membership, session, requests, isManager, myStaffId } = useApp()
  if (session === null) return <Redirect href="/welcome" />
  const waiting = requests.filter((r) => r.status === 'pending' && (isManager || r.staff_id === myStaffId || r.to_staff_id === myStaffId)).length
  const icon = (name) => ({ color, size }) => <Ionicons name={name} size={size} color={color} />
  return (
    <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: C.ink, tabBarInactiveTintColor: '#9a9a9a',
      tabBarStyle: { borderTopColor: C.line, backgroundColor: '#fff' }, tabBarLabelStyle: { fontSize: 12, fontWeight: '600' } }}>
      <Tabs.Screen name="mine" options={{ title: 'My shifts', tabBarIcon: icon('person-outline'), href: membership?.staffId ? '/mine' : null }} />
      <Tabs.Screen name="month" options={{ title: 'Month', tabBarIcon: icon('calendar-outline') }} />
      <Tabs.Screen name="day" options={{ title: 'Day', tabBarIcon: icon('today-outline') }} />
      <Tabs.Screen name="requests" options={{ title: 'Requests', tabBarIcon: icon('swap-horizontal-outline'), tabBarBadge: waiting || undefined,
        tabBarBadgeStyle: { backgroundColor: C.ink, color: '#fff', fontSize: 11 } }} />
      <Tabs.Screen name="more" options={{ title: 'More', tabBarIcon: icon('ellipsis-horizontal') }} />
    </Tabs>
  )
}
