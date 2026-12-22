// The real database (Supabase). Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY in
// .env (see README). Without them the app still runs in demo mode.
import { AppState } from 'react-native'
import { createClient } from '@supabase/supabase-js'
import { storage } from './storage'

const url = process.env.EXPO_PUBLIC_SUPABASE_URL
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY

export const hasDatabase = !!(url && key)

export const supabase = hasDatabase
  ? createClient(url, key, {
      auth: { storage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
    })
  : null

if (supabase) {
  // Refresh sign-ins only while the app is open (Supabase's advice for mobile).
  AppState.addEventListener('change', (s) => {
    if (s === 'active') supabase.auth.startAutoRefresh()
    else supabase.auth.stopAutoRefresh()
  })
}

// Turn a Supabase reply into data or a thrown error with a readable message.
export async function must(q) {
  const { data, error } = await q
  if (error) throw new Error(error.message)
  return data
}
