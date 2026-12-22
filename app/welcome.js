// First screen: sign in or create an account (email + password, with Supabase's standard confirmation
// email), or try the demo course.
import { useState } from 'react'
import { Text, View } from 'react-native'
import { router } from 'expo-router'
import { useApp } from '../src/data/AppContext'
import { apis } from '../src/data/api'
import { Button, Chip, Field, H1, P, Row, Screen } from '../src/ui/ui'
import { C } from '../src/ui/theme'

export default function Welcome() {
  const { setMode, startDemo, hasDatabase, loadCourses } = useApp()
  const [tab, setTab] = useState('signin') // 'signin' | 'signup'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [password2, setPassword2] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [note, setNote] = useState('')        // e.g. "Check your email…"
  const [unconfirmed, setUnconfirmed] = useState(false)

  const okEmail = /^\S+@\S+\.\S+$/.test(email.trim())
  const run = async (fn) => { setErr(''); setNote(''); setBusy(true); try { await fn() } catch (e) { setErr(e.message) } finally { setBusy(false) } }

  const signIn = () => run(async () => {
    if (!okEmail) throw new Error('Enter your email address')
    try { await apis.live.signIn(email, password) } catch (e) {
      if (/not confirmed/i.test(e.message)) { setUnconfirmed(true); throw new Error('Confirm your email first: tap the link in the email we sent you.') }
      if (/invalid login/i.test(e.message)) throw new Error('That email and password don’t match.')
      throw e
    }
    setMode('live'); router.replace('/')
  })
  const signUp = () => run(async () => {
    if (!okEmail) throw new Error('Enter your email address')
    if (password.length < 8) throw new Error('Use at least 8 characters for your password')
    if (password !== password2) throw new Error('The two passwords don’t match')
    const signedIn = await apis.live.signUp(email, password)
    if (signedIn) { setMode('live'); router.replace('/'); return }
    setTab('signin'); setPassword2(''); setUnconfirmed(true)
    setNote(`We sent a confirmation email to ${email.trim()}. Open it on this phone and tap the link: it brings you back to the app, signed in.`)
  })
  const resend = () => run(async () => { await apis.live.resendConfirmation(email); setNote(`Sent again to ${email.trim()}. Check your spam folder too.`) })
  const forgot = () => run(async () => {
    if (!okEmail) throw new Error('Enter your email address first')
    await apis.live.resetPassword(email); setNote(`If ${email.trim()} has an account, we sent a link to set a new password.`)
  })
  async function demo() { await startDemo(); await loadCourses?.(); router.replace('/') }

  return (
    <Screen>
      <View style={{ marginTop: 40, marginBottom: 24 }}>
        <H1 style={{ fontSize: 34 }}>Pro Shop Scheduler</H1>
        <P muted>Build a fair schedule for your golf staff in minutes. Your shifts, your rules.</P>
      </View>
      {hasDatabase ? <>
        <Row style={{ marginBottom: 16 }}>
          <Chip label="Sign in" on={tab === 'signin'} onPress={() => { setTab('signin'); setErr('') }} />
          <Chip label="Create account" on={tab === 'signup'} onPress={() => { setTab('signup'); setErr(''); setNote('') }} />
        </Row>
        <Field label="Email" value={email} onChangeText={setEmail} placeholder="you@yourcourse.com" keyboardType="email-address" autoCapitalize="none" autoComplete="email" textContentType="emailAddress" />
        <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none"
          autoComplete={tab === 'signup' ? 'new-password' : 'current-password'} textContentType={tab === 'signup' ? 'newPassword' : 'password'}
          hint={tab === 'signup' ? 'At least 8 characters' : undefined} />
        {tab === 'signup' && <Field label="Password again" value={password2} onChangeText={setPassword2} secureTextEntry autoCapitalize="none" autoComplete="new-password" textContentType="newPassword" />}
        {note ? <P style={{ marginBottom: 12 }}>{note}</P> : null}
        {err ? <P style={{ color: C.bad, marginBottom: 12 }}>{err}</P> : null}
        {tab === 'signin'
          ? <Button title="Sign in" onPress={signIn} busy={busy} disabled={!email || !password} />
          : <Button title="Create account" onPress={signUp} busy={busy} disabled={!email || !password || !password2} />}
        {tab === 'signup' && <P small muted style={{ marginTop: 8 }}>We’ll email you a link to confirm your address. Managers and staff both create an account here.</P>}
        {tab === 'signin' && (
          <View style={{ marginTop: 14, gap: 10 }}>
            <Text onPress={forgot} accessibilityRole="button" style={{ color: C.ink, textDecorationLine: 'underline', fontSize: 15 }}>Forgot your password?</Text>
            {unconfirmed && <Text onPress={resend} accessibilityRole="button" style={{ color: C.ink, textDecorationLine: 'underline', fontSize: 15 }}>Send the confirmation email again</Text>}
          </View>
        )}
      </> : (
        <P small muted style={{ marginBottom: 12 }}>Sign-in is off until the database is connected (see README). You can try the demo now.</P>
      )}
      <View style={{ height: 1, backgroundColor: C.line, marginVertical: 26 }} />
      <Button title="Try the demo course" kind="ghost" onPress={demo} />
      <P small muted style={{ marginTop: 8 }}>A sample golf club with ten staff and this month already built. Nothing leaves this phone.</P>
    </Screen>
  )
}
