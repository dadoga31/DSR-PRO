import { useState } from 'react'
import { Loader2, Shield } from 'lucide-react'
import { useAuthStore } from '@/store/useAuthStore'
import { APP_NAME } from '@/lib/constants'

type Mode = 'login' | 'signup' | 'forgot'

/** Traduce los códigos de error más comunes de Firebase Auth al español. */
function traducir(code: string): string {
  const c = code.toLowerCase()
  if (c.includes('invalid-credential') || c.includes('wrong-password') || c.includes('user-not-found'))
    return 'Email o contraseña incorrectos.'
  if (c.includes('email-already-in-use')) return 'Ya existe una cuenta con ese email.'
  if (c.includes('invalid-email')) return 'El email no es válido.'
  if (c.includes('weak-password')) return 'La contraseña es demasiado corta (mínimo 6 caracteres).'
  if (c.includes('missing-password')) return 'Introduce la contraseña.'
  if (c.includes('too-many-requests')) return 'Demasiados intentos. Espera un momento.'
  if (c.includes('network-request-failed')) return 'Error de red. Revisa tu conexión.'
  if (c.includes('operation-not-allowed'))
    return 'El acceso por email no está habilitado en Firebase (Authentication → Sign-in method).'
  return 'No se pudo completar. Inténtalo de nuevo.'
}

export function AuthScreen() {
  const signIn = useAuthStore((s) => s.signIn)
  const signUp = useAuthStore((s) => s.signUp)
  const resetPassword = useAuthStore((s) => s.resetPassword)

  const [mode, setMode] = useState<Mode>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)

  const switchMode = (m: Mode) => {
    setMode(m)
    setError(null)
    setInfo(null)
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setInfo(null)
    if (mode === 'signup' && password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres.')
      return
    }
    setBusy(true)
    try {
      if (mode === 'login') {
        const { error } = await signIn(email.trim(), password)
        if (error) setError(traducir(error))
      } else if (mode === 'signup') {
        const { error } = await signUp(email.trim(), password)
        if (error) setError(traducir(error))
        // Si va bien, Firebase inicia sesión automáticamente y la app entra sola.
      } else {
        const { error } = await resetPassword(email.trim())
        if (error) setError(traducir(error))
        else setInfo('Si el email existe, te hemos enviado un enlace para restablecer la contraseña.')
      }
    } finally {
      setBusy(false)
    }
  }

  const title = mode === 'login' ? 'Iniciar sesión' : mode === 'signup' ? 'Crear cuenta' : 'Recuperar contraseña'
  const cta = mode === 'login' ? 'Entrar' : mode === 'signup' ? 'Registrarme' : 'Enviar enlace'

  return (
    <div className="flex h-screen w-screen items-center justify-center bg-canvas px-4 text-zinc-200">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center gap-2">
          <div className="grid h-12 w-12 place-items-center rounded-xl bg-accent/15 ring-1 ring-accent/30">
            <Shield className="text-accent" size={22} />
          </div>
          <div className="text-center">
            <div className="text-lg font-semibold tracking-tight text-zinc-100">{APP_NAME}</div>
            <div className="text-xs text-zinc-500">Diseño de planos de seguridad técnica</div>
          </div>
        </div>

        <form
          onSubmit={submit}
          className="space-y-3 rounded-xl border border-line bg-panel p-5 shadow-panel"
        >
          <h1 className="text-sm font-semibold text-zinc-100">{title}</h1>

          <div>
            <label className="mb-1 block text-[11px] text-zinc-400">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              className="w-full rounded-md border border-line bg-panelHi/50 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-accent/60"
            />
          </div>

          {mode !== 'forgot' && (
            <div>
              <label className="mb-1 block text-[11px] text-zinc-400">Contraseña</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                className="w-full rounded-md border border-line bg-panelHi/50 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-accent/60"
              />
            </div>
          )}

          {error && (
            <div className="rounded-md border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
              {error}
            </div>
          )}
          {info && (
            <div className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
              {info}
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="flex w-full items-center justify-center gap-2 rounded-md bg-accent px-3 py-2 text-sm font-semibold text-white transition hover:bg-accent/90 disabled:opacity-60"
          >
            {busy && <Loader2 size={15} className="animate-spin" />}
            {cta}
          </button>

          <div className="pt-1 text-center text-xs text-zinc-500">
            {mode === 'login' ? (
              <>
                <button type="button" className="text-accent hover:underline" onClick={() => switchMode('signup')}>
                  Crear cuenta
                </button>
                <span className="mx-2">·</span>
                <button type="button" className="hover:text-zinc-300" onClick={() => switchMode('forgot')}>
                  ¿Olvidaste la contraseña?
                </button>
              </>
            ) : (
              <button type="button" className="text-accent hover:underline" onClick={() => switchMode('login')}>
                ← Volver a iniciar sesión
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  )
}
