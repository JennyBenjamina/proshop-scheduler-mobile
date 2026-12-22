// Small building blocks used on every screen.
import { useEffect } from 'react'
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { C, R } from './theme'

export function Screen({ children, scroll = true, pad = true, edges = ['top'] }) {
  const inner = <View style={[pad && s.pad, !scroll && { flex: 1 }]}>{children}</View>
  return (
    <SafeAreaView style={s.screen} edges={edges}>
      {scroll ? <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 40 }}>{inner}</ScrollView> : inner}
    </SafeAreaView>
  )
}

export const H1 = ({ children, style }) => <Text style={[s.h1, style]} accessibilityRole="header">{children}</Text>
export const H2 = ({ children, style }) => <Text style={[s.h2, style]} accessibilityRole="header">{children}</Text>
export const P = ({ children, style, muted, small }) => <Text style={[s.p, muted && s.mut, small && s.small, style]}>{children}</Text>

export function Button({ title, onPress, kind = 'primary', disabled, busy, style, small }) {
  return (
    <Pressable onPress={onPress} disabled={disabled || busy} accessibilityRole="button" accessibilityLabel={title}
      style={({ pressed }) => [s.btn, small && s.btnSm, kind === 'primary' ? s.btnPri : kind === 'danger' ? s.btnDanger : s.btnGhost,
        (disabled || busy) && { opacity: 0.45 }, pressed && { opacity: 0.8 }, style]}>
      {busy ? <ActivityIndicator color={kind === 'primary' ? C.onAccent : C.ink} />
        : <Text style={[s.btnText, small && { fontSize: 15 }, kind === 'primary' ? { color: C.onAccent } : kind === 'danger' ? { color: C.bad } : { color: C.ink }]}>{title}</Text>}
    </Pressable>
  )
}

export function Field({ label, hint, style, ...props }) {
  return (
    <View style={[{ marginBottom: 14 }, style]}>
      {label ? <Text style={s.label}>{label}</Text> : null}
      <TextInput placeholderTextColor="#9a9a9a" style={s.input} accessibilityLabel={label} {...props} />
      {hint ? <Text style={[s.small, s.mut, { marginTop: 4 }]}>{hint}</Text> : null}
    </View>
  )
}

export const Card = ({ children, style }) => <View style={[s.card, style]}>{children}</View>
export const Row = ({ children, style }) => <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 10 }, style]}>{children}</View>

export function Chip({ label, on, onPress, style }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: !!on }}
      style={[s.chip, on && s.chipOn, style]}>
      <Text style={[s.chipText, on && { color: C.onAccent }]}>{label}</Text>
    </Pressable>
  )
}

// A number with − and + buttons.
export function Stepper({ value, onChange, min = 0, max = 99, label }) {
  return (
    <Row style={{ gap: 0 }}>
      <Pressable accessibilityLabel={`Fewer ${label || ''}`} onPress={() => onChange(Math.max(min, value - 1))} style={s.step}><Text style={s.stepT}>−</Text></Pressable>
      <Text style={s.stepV} accessibilityLabel={`${label || 'Value'} ${value}`}>{value}</Text>
      <Pressable accessibilityLabel={`More ${label || ''}`} onPress={() => onChange(Math.min(max, value + 1))} style={s.step}><Text style={s.stepT}>+</Text></Pressable>
    </Row>
  )
}

export function Toast({ text, onDone }) {
  useEffect(() => { if (!text) return; const t = setTimeout(onDone, 3500); return () => clearTimeout(t) }, [text, onDone])
  if (!text) return null
  return <View style={s.toast} pointerEvents="none"><Text style={{ color: '#fff', fontSize: 15 }}>{text}</Text></View>
}

export const Loading = () => <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 }}><ActivityIndicator color={C.ink} /></View>

export const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg, overflow: 'hidden' },
  pad: { paddingHorizontal: 20, paddingTop: 12 },
  h1: { fontSize: 30, fontWeight: '700', color: C.ink, letterSpacing: -0.4, marginBottom: 6 },
  h2: { fontSize: 19, fontWeight: '700', color: C.ink, marginBottom: 8 },
  p: { fontSize: 16, color: C.ink, lineHeight: 22 },
  mut: { color: C.mut },
  small: { fontSize: 13.5, lineHeight: 18 },
  label: { fontSize: 15, fontWeight: '600', color: C.ink, marginBottom: 6 },
  input: { borderWidth: 1, borderColor: C.line, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 11, fontSize: 16, color: C.ink, backgroundColor: '#fff' },
  btn: { borderRadius: 999, paddingVertical: 14, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center', minHeight: 50 },
  btnSm: { paddingVertical: 8, paddingHorizontal: 14, minHeight: 38 },
  btnPri: { backgroundColor: C.accent },
  btnGhost: { backgroundColor: '#fff', borderWidth: 1, borderColor: C.line },
  btnDanger: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#f1c7c2' },
  btnText: { fontSize: 16.5, fontWeight: '600' },
  card: { borderWidth: 1, borderColor: C.line, borderRadius: R + 2, padding: 16, backgroundColor: C.card, marginBottom: 12 },
  chip: { borderWidth: 1, borderColor: C.line, borderRadius: 999, paddingVertical: 8, paddingHorizontal: 14, backgroundColor: '#fff' },
  chipOn: { backgroundColor: C.accent, borderColor: C.accent },
  chipText: { fontSize: 15, color: C.ink, fontWeight: '500' },
  step: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  stepT: { fontSize: 22, color: C.ink, lineHeight: 24 },
  stepV: { minWidth: 36, textAlign: 'center', fontSize: 18, fontWeight: '600', color: C.ink },
  toast: { position: 'absolute', left: 16, right: 16, bottom: 24, backgroundColor: C.ink, borderRadius: 12, padding: 14 },
})
