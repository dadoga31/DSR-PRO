import { useEffect } from 'react'
import { Dashboard } from '@/components/dashboard/Dashboard'
import { Editor } from '@/components/Editor'
import { AuthScreen } from '@/components/auth/AuthScreen'
import { useLibraryStore } from '@/store/useLibraryStore'
import { useAuthStore } from '@/store/useAuthStore'
import { isFirebaseConfigured } from '@/lib/firebase'

function Splash({ text }: { text: string }) {
  return (
    <div className="flex h-screen w-screen items-center justify-center bg-canvas text-sm text-zinc-500">
      {text}
    </div>
  )
}

function ConfigNeeded() {
  return (
    <div className="flex h-screen w-screen items-center justify-center bg-canvas px-6 text-zinc-300">
      <div className="max-w-md text-center">
        <div className="text-base font-semibold text-zinc-100">Configura Firebase</div>
        <p className="mt-2 text-sm leading-relaxed text-zinc-400">
          Define las variables de entorno{' '}
          <code className="rounded bg-panelHi px-1 text-zinc-200">VITE_FIREBASE_API_KEY</code>,{' '}
          <code className="rounded bg-panelHi px-1 text-zinc-200">VITE_FIREBASE_PROJECT_ID</code>,{' '}
          <code className="rounded bg-panelHi px-1 text-zinc-200">VITE_FIREBASE_APP_ID</code> (y el
          resto de <code className="text-zinc-200">VITE_FIREBASE_*</code>, en{' '}
          <code className="text-zinc-200">.env</code> y en Vercel) para activar el inicio de sesión.
          Consulta <code className="text-zinc-200">.env.example</code> y el README.
        </p>
      </div>
    </div>
  )
}

export default function App() {
  const authLoading = useAuthStore((s) => s.loading)
  const userId = useAuthStore((s) => s.user?.id ?? null)
  const hydrated = useLibraryStore((s) => s._hydrated)
  const loadingPlan = useLibraryStore((s) => s.loadingPlan)
  const currentPlanId = useLibraryStore((s) => s.currentPlanId)

  // Al iniciar/cerrar sesión, carga o limpia la biblioteca del usuario.
  useEffect(() => {
    if (userId) useLibraryStore.getState().loadFromCloud()
    else useLibraryStore.getState().reset()
  }, [userId])

  if (!isFirebaseConfigured) return <ConfigNeeded />
  if (authLoading) return <Splash text="Cargando…" />
  if (!userId) return <AuthScreen />
  if (!hydrated) return <Splash text="Cargando tu biblioteca…" />
  if (loadingPlan) return <Splash text="Abriendo plano…" />
  return currentPlanId ? <Editor /> : <Dashboard />
}
