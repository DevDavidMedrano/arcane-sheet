// Puerta de entrada del modo servidor: pide la contraseña de la mesa y arranca la sincronización.
import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react'
import { Cloud, CloudOff, KeyRound, Loader2, RefreshCw } from 'lucide-react'
import { checkSession, getSyncStatus, login, pendingCount, startSync, subscribeSync, syncNow } from '../../infrastructure/sync'

type Phase = 'checking' | 'login' | 'ready'

export function AuthGate({ children }: { children: ReactNode }) {
  const [phase, setPhase] = useState<Phase>('checking')
  const status = useSyncStatus()

  useEffect(() => {
    let alive = true
    checkSession().then(async ok => {
      if (!alive) return
      if (ok === false) return setPhase('login')
      // true u 'offline': se trabaja con la copia local y se reintenta en segundo plano.
      setPhase('ready')
      await startSync()
    })
    return () => { alive = false }
  }, [])

  useEffect(() => {
    if (status === 'unauthorized') setPhase('login')
  }, [status])

  if (phase === 'checking') {
    return (
      <div className="grid min-h-dvh place-items-center bg-charcoal text-gold">
        <Loader2 className="animate-spin" size={32} aria-label="Cargando" />
      </div>
    )
  }
  if (phase === 'login') return <LoginScreen onDone={async () => { setPhase('ready'); await startSync() }} />
  return <>{children}</>
}

function LoginScreen({ onDone }: { onDone: () => void }) {
  const [pw, setPw] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!pw) return
    setBusy(true)
    setError('')
    try {
      await login(pw)
      onDone()
    } catch (err) {
      setError(err instanceof Error && err.message !== 'Failed to fetch' ? err.message : 'No hay conexión con el servidor')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="grid min-h-dvh place-items-center bg-charcoal px-4">
      <form onSubmit={submit} className="card w-full max-w-sm space-y-4 bg-parchment p-6">
        <div className="text-center">
          <h1 className="font-serif text-3xl font-bold text-crimson">Arcane Sheet</h1>
          <p className="mt-1 text-sm text-ink-soft">Fichas de la mesa · D&D 2024</p>
        </div>
        <label className="block">
          <span className="label">Contraseña de la mesa</span>
          <input
            type="password"
            autoFocus
            autoComplete="current-password"
            value={pw}
            onChange={e => setPw(e.target.value)}
            className="mt-1 h-12 w-full rounded-lg border border-gold/50 bg-white px-3 text-base"
          />
        </label>
        {error && <p role="alert" className="text-sm font-semibold text-crimson">{error}</p>}
        <button className="btn-primary h-12 w-full" disabled={busy || !pw}>
          {busy ? <Loader2 className="animate-spin" size={18} /> : <KeyRound size={18} />}Entrar
        </button>
      </form>
    </div>
  )
}

export function useSyncStatus() {
  return useSyncExternalStore(subscribeSync, getSyncStatus)
}

/** Indicador pequeño para la barra superior. */
export function SyncBadge() {
  const status = useSyncStatus()
  const pending = pendingCount()
  const label =
    status === 'offline' ? `Sin conexión${pending ? ` · ${pending} por subir` : ''}`
      : status === 'syncing' ? 'Sincronizando…'
        : 'Guardado en el servidor'
  return (
    <button className="btn-icon text-parchment hover:bg-white/10" aria-label={label} title={label} onClick={() => void syncNow()}>
      {status === 'offline' ? <CloudOff size={20} className="text-gold" />
        : status === 'syncing' ? <RefreshCw size={18} className="animate-spin" />
          : <Cloud size={20} />}
    </button>
  )
}
