// Same neutral look as the web app: white, near-black text, light grays; red only when something's wrong.
export const C = {
  bg: '#ffffff', ink: '#1f1f1f', mut: '#6e6e6e', line: '#e4e4e4', soft: '#f5f5f5', card: '#ffffff',
  accent: '#262626', onAccent: '#ffffff', bad: '#c0392b', badBg: '#fcecea',
  kind: { open: '#fafafa', mid: '#f3f3f3', close: '#e9e9e9', none: '#f6f6f6' },
}
export const R = 12
export const kindBg = (k) => C.kind[k] || C.kind.none
export const shiftCode = (s) => (s?.code || s?.name || '?').trim().slice(0, s?.code ? 4 : 1).toUpperCase()
