// Key-value storage in a web browser (used for testing the app in a browser).
export const storage = typeof window !== 'undefined' && window.localStorage ? window.localStorage : {
  _m: {}, getItem(k) { return this._m[k] ?? null }, setItem(k, v) { this._m[k] = String(v) }, removeItem(k) { delete this._m[k] },
}
