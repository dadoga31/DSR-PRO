import { initializeApp, type FirebaseApp } from 'firebase/app'
import { getAuth, type Auth } from 'firebase/auth'
import { initializeFirestore, type Firestore } from 'firebase/firestore'

/**
 * Configuración de Firebase. Estos valores son PÚBLICOS (van en el navegador,
 * igual que la clave anon de Supabase): la seguridad real la imponen las reglas
 * de Firestore (ver `firebase/firestore.rules`). Defínelos como variables de
 * entorno `VITE_FIREBASE_*` en `.env` y en Vercel.
 */
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY as string | undefined,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET as string | undefined,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID as string | undefined,
  appId: import.meta.env.VITE_FIREBASE_APP_ID as string | undefined,
}

/** True solo si las variables esenciales de Firebase están definidas. */
export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId,
)

const app: FirebaseApp | null = isFirebaseConfigured
  ? initializeApp(firebaseConfig as Record<string, string>)
  : null

/** Auth de Firebase (email + contraseña). `null` si falta configuración. */
export const auth: Auth | null = app ? getAuth(app) : null

/**
 * Firestore (datos por usuario). `ignoreUndefinedProperties` evita que los
 * campos opcionales del documento del plano (color, cones, labelX…) rompan la
 * escritura al venir como `undefined`. `null` si falta configuración.
 */
export const db: Firestore | null = app
  ? initializeFirestore(app, { ignoreUndefinedProperties: true })
  : null
