// Links in Supabase's emails open this screen inside the app (proshopscheduler://auth):
//   - "Confirm your signup": signs the person in and carries on to set up or join a course.
//   - "Reset password": asks for a new password, then carries on.
// If the link has expired or was already used, it says so and offers the sign-in screen.
import { useEffect, useState } from 'react'
import { Platform, View } from 'react-native'
import * as Linking from 'expo-linking'
import { router } from 'expo-router'
import { useApp } from '../src/data/AppContext'
import { apis } from '../src/data/api'
import { Button, Field, H1, Loading, P, Screen } from '../src/ui/ui'
import { C } from '../src/ui/theme'

// Supabase puts its values after "#" (and sometimes "?"); read both.
function paramsOf(url) {
  const out = {}
  if (!url) return out
  const [beforeHash, hash = ''] = url.split('#')
  const query = beforeHash.includes('?') ? beforeHash.split('?')[1] : ''
  for (const part of [query, hash]) {
    for (const [k, v] of new URLSearchParams(part)) out[k] = v
  }
  return out
}

export default function AuthLink() {
  const { setMode } = useApp()
  const linkUrl = Linking.useURL()
  const url = Platform.OS === 'web' && typeof window !== 'undefined' ? window.location.href : linkUrl
  const [state, setState] = useState('working') // working | newPassword | done | bad
  const [why, setWhy] = useState('')
  const [pw, setPw] = useState('')
  const [pw2, setPw2] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  useEffect(() => {
    if (!url) return
    const p = paramsOf(url)
    if (p.error || p.error_code) { setWhy((p.error_description || '').replace(/\+/g, ' ')); setState('bad'); return }
    if (!p.access_token && !p.code) { setState('bad'); return }
    apis.live.sessionFromLink(p)
      .then(() => {
        setMode('live')
        if (p.type === 'recovery') setState('newPassword')
        else router.replace('/')
      })
      .catch((e) => { setWhy(e.message); setState('bad') })
  }, [url]) // eslint-disable-line react-hooks/exhaustive-deps

  async function savePassword() {
    setErr('')
    if (pw.length < 8) return setErr('Use at least 8 characters')
    if (pw !== pw2) return setErr('The two passwords don’t match')
    setBusy(true)
    try { await apis.live.updatePassword(pw); router.replace('/') } catch (e) { setErr(e.message) } finally { setBusy(false) }
  }

  if (state === 'working') return <Loading />
  return (
    <Screen>
      <View style={{ marginTop: 40 }}>
        {state === 'newPassword' ? <>
          <H1>Set a new password</H1>
          <P muted style={{ marginBottom: 16 }}>You’ll use it to sign in from now on.</P>
          <Field label="New password" value={pw} onChangeText={setPw} secureTextEntry autoCapitalize="none" autoComplete="new-password" textContentType="newPassword" hint="At least 8 characters" />
          <Field label="New password again" value={pw2} onChangeText={setPw2} secureTextEntry autoCapitalize="none" autoComplete="new-password" textContentType="newPassword" />
          {err ? <P style={{ color: C.bad, marginBottom: 12 }}>{err}</P> : null}
          <Button title="Save password" onPress={savePassword} busy={busy} disabled={!pw || !pw2} />
        </> : <>
          <H1>That link didn’t work</H1>
          <P muted style={{ marginBottom: 6 }}>{why ? why.replace(/\.?$/, '.') : 'It may have expired or already been used.'}</P>
          <P muted style={{ marginBottom: 20 }}>Sign in below. If your email isn’t confirmed yet, you can send the confirmation email again from there.</P>
          <Button title="Go to sign in" onPress={() => router.replace('/welcome')} />
        </>}
      </View>
    </Screen>
  )
}
