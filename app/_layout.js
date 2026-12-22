// Root of the app: shared state, the screen stack and the status bar.
import { Stack } from 'expo-router/stack'
import { StatusBar } from 'expo-status-bar'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { AppProvider, useApp } from '../src/data/AppContext'
import { Toast } from '../src/ui/ui'

function Toaster() {
  const { toast, setToast } = useApp()
  return <Toast text={toast} onDone={() => setToast('')} />
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <StatusBar style="dark" />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#fff' } }}>
          <Stack.Screen name="cell" options={{ presentation: 'modal' }} />
          <Stack.Screen name="build" options={{ presentation: 'modal' }} />
          <Stack.Screen name="person" options={{ presentation: 'modal' }} />
          <Stack.Screen name="request-new" options={{ presentation: 'modal' }} />
        </Stack>
        <Toaster />
      </AppProvider>
    </SafeAreaProvider>
  )
}
