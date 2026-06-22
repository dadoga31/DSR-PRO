import { create } from 'zustand'
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  type User as FirebaseUser,
} from 'firebase/auth'
import { auth, isFirebaseConfigured } from '@/lib/firebase'

/** Usuario normalizado (id + email) para desacoplar la UI del SDK. */
export interface AuthUser {
  id: string
  email: string | null
}

interface AuthState {
  user: AuthUser | null
  /** Comprobación inicial de sesión en curso. */
  loading: boolean

  signIn: (email: string, password: string) => Promise<{ error?: string }>
  signUp: (email: string, password: string) => Promise<{ error?: string }>
  signOut: () => Promise<void>
  resetPassword: (email: string) => Promise<{ error?: string }>
}

const toUser = (u: FirebaseUser | null): AuthUser | null =>
  u ? { id: u.uid, email: u.email } : null

/** Extrae el código de error de Firebase (p. ej. "auth/invalid-credential"). */
function errorCode(e: unknown): string {
  return (e as { code?: string })?.code || (e as Error)?.message || 'auth/unknown'
}

export const useAuthStore = create<AuthState>(() => ({
  user: null,
  loading: isFirebaseConfigured, // si no está configurado, no hay nada que cargar

  signIn: async (email, password) => {
    if (!auth) return { error: 'Firebase no está configurado.' }
    try {
      await signInWithEmailAndPassword(auth, email, password)
      return {}
    } catch (e) {
      return { error: errorCode(e) }
    }
  },

  signUp: async (email, password) => {
    if (!auth) return { error: 'Firebase no está configurado.' }
    try {
      // Firebase inicia sesión automáticamente tras crear la cuenta.
      await createUserWithEmailAndPassword(auth, email, password)
      return {}
    } catch (e) {
      return { error: errorCode(e) }
    }
  },

  signOut: async () => {
    if (auth) await firebaseSignOut(auth)
  },

  resetPassword: async (email) => {
    if (!auth) return { error: 'Firebase no está configurado.' }
    try {
      await sendPasswordResetEmail(auth, email)
      return {}
    } catch (e) {
      return { error: errorCode(e) }
    }
  },
}))

// Inicialización: escucha los cambios de sesión de Firebase.
if (auth) {
  onAuthStateChanged(auth, (u) => {
    useAuthStore.setState({ user: toUser(u), loading: false })
  })
}
