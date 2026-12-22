// Key-value storage on phones (keeps the sign-in and the demo course between launches).
import 'expo-sqlite/localStorage/install'
export const storage = globalThis.localStorage
