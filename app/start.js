// Signed in but not part of a course yet: set one up (managers) or join one with a code (staff).
import { router } from 'expo-router'
import { View } from 'react-native'
import { useApp } from '../src/data/AppContext'
import { Button, Card, H1, H2, P, Screen } from '../src/ui/ui'

export default function Start() {
  const { signOut, courses } = useApp()
  return (
    <Screen>
      <H1 style={{ marginTop: 24 }}>Welcome</H1>
      <P muted style={{ marginBottom: 20 }}>{courses?.length ? 'Add another course.' : 'Are you setting up your course, or joining your team?'}</P>
      <Card>
        <H2>I manage a golf course</H2>
        <P muted style={{ marginBottom: 14 }}>Set up your shifts and team. Takes about 3 minutes.</P>
        <Button title="Set up my course" onPress={() => router.push('/setup')} />
      </Card>
      <Card>
        <H2>I work at a golf course</H2>
        <P muted style={{ marginBottom: 14 }}>Your manager gives you a 6-letter course code.</P>
        <Button title="Join with a code" kind="ghost" onPress={() => router.push('/join')} />
      </Card>
      <View style={{ marginTop: 10 }}>
        {courses?.length ? <Button title="Back" kind="ghost" onPress={() => router.back()} /> : <Button title="Sign out" kind="ghost" onPress={async () => { await signOut(); router.replace('/welcome') }} />}
      </View>
    </Screen>
  )
}
