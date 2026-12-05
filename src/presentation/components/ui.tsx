import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Minus, Plus, X } from 'lucide-react'
import { displayName, useSettings } from '../../application/settings'
import type { BiName } from '../../domain/types'

/** Nombre ES/EN según preferencias. */
export function Name({ n, className = '', altClass = '' }: { n: BiName | undefined; className?: string; altClass?: string }) {
  const { nameMode } = useSettings()
  const d = displayName(n, nameMode)
  return (
    <span className={className}>
      {d.main}
      {d.alt && <span className={`ml-1.5 text-[.8em] font-normal italic text-ink-soft ${altClass}`}>({d.alt})</span>}
    </span>
  )
}

export function useNameText() {
  const { nameMode } = useSettings()
  return (n: BiName | undefined) => {
    const d = displayName(n, nameMode)
    return d.alt ? `${d.main} (${d.alt})` : d.main
  }
}

/**
 * Panel de detalle: hoja inferior en móvil, panel lateral derecho en escritorio.
 */
export function Sheet({ open, onClose, title, children, footer, wide }: {
  open: boolean
  onClose: () => void
  title: ReactNode
  children: ReactNode
  footer?: ReactNode
  wide?: boolean
}) {
  const ref = useRef<HTMLDivElement>(null)
  const titleId = useId()
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    ref.current?.focus()
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [open, onClose])
  if (!open) return null
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center lg:items-stretch lg:justify-end">
      <div className="anim-fade absolute inset-0 bg-black/50" onClick={onClose} aria-hidden />
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`anim-sheet parchment-texture relative flex max-h-[92dvh] w-full flex-col rounded-t-2xl shadow-2xl outline-none lg:max-h-none lg:rounded-none lg:rounded-l-2xl ${wide ? 'lg:w-[640px]' : 'lg:w-[460px]'}`}
      >
        <div className="mx-auto mt-2 h-1.5 w-12 rounded-full bg-gold/60 lg:hidden" aria-hidden />
        <header className="flex items-start gap-2 border-b border-gold/40 px-4 py-3">
          <div id={titleId} className="min-w-0 flex-1 pt-1.5 font-serif text-lg font-bold leading-tight">{title}</div>
          <button className="btn-icon -mr-2" onClick={onClose} aria-label="Cerrar">
            <X size={22} />
          </button>
        </header>
        <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-4">{children}</div>
        {footer && <footer className="pb-safe border-t border-gold/40 bg-parchment-dark/60 px-4 py-3">{footer}</footer>}
      </div>
    </div>,
    document.body,
  )
}

export function Confirm({ open, title, text, confirmText = 'Eliminar', onConfirm, onClose, danger = true }: {
  open: boolean; title: string; text: ReactNode; confirmText?: string; danger?: boolean
  onConfirm: () => void; onClose: () => void
}) {
  if (!open) return null
  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="anim-fade absolute inset-0 bg-black/60" onClick={onClose} aria-hidden />
      <div role="alertdialog" aria-modal="true" className="anim-fade parchment-texture relative w-full max-w-sm rounded-2xl p-5 shadow-2xl">
        <h2 className="text-lg font-bold">{title}</h2>
        <div className="mt-2 text-ink-soft">{text}</div>
        <div className="mt-5 flex justify-end gap-2">
          <button className="btn-ghost" onClick={onClose} autoFocus>Cancelar</button>
          <button className={danger ? 'btn-primary' : 'btn-dark'} onClick={() => { onConfirm(); onClose() }}>{confirmText}</button>
        </div>
      </div>
    </div>,
    document.body,
  )
}

export function Stepper({ value, onChange, min = -Infinity, max = Infinity, label, size = 'md' }: {
  value: number; onChange: (v: number) => void; min?: number; max?: number; label: string; size?: 'sm' | 'md'
}) {
  const clamp = (v: number) => Math.max(min, Math.min(max, v))
  const s = size === 'sm' ? 'size-9' : 'size-11'
  return (
    <div className="inline-flex items-center gap-1" role="group" aria-label={label}>
      <button type="button" className={`${s} inline-flex items-center justify-center rounded-lg border border-gold/60 bg-white/50 active:scale-95`} onClick={() => onChange(clamp(value - 1))} aria-label={`Reducir ${label}`}>
        <Minus size={16} />
      </button>
      <input
        type="number"
        inputMode="numeric"
        className={`w-14 text-center font-semibold ${size === 'sm' ? '!min-h-9 !py-1' : ''}`}
        value={Number.isFinite(value) ? value : 0}
        onChange={e => onChange(clamp(Number(e.target.value) || 0))}
        aria-label={label}
      />
      <button type="button" className={`${s} inline-flex items-center justify-center rounded-lg border border-gold/60 bg-white/50 active:scale-95`} onClick={() => onChange(clamp(value + 1))} aria-label={`Aumentar ${label}`}>
        <Plus size={16} />
      </button>
    </div>
  )
}

export function Field({ label, children, className = '' }: { label: string; children: ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="label">{label}</span>
      {children}
    </label>
  )
}

/** Indicadores de uso (ranuras, usos de rasgo). Tocar un círculo gasta/recupera. */
export function Pips({ max, used, onChange, label, color = 'crimson' }: {
  max: number; used: number; onChange: (used: number) => void; label: string; color?: 'crimson' | 'gold'
}) {
  if (max <= 0) return null
  if (max > 12) {
    return <Stepper size="sm" value={max - used} min={0} max={max} label={`${label} disponibles`} onChange={v => onChange(max - v)} />
  }
  const fill = color === 'crimson' ? 'bg-crimson border-crimson' : 'bg-gold border-gold-dark'
  return (
    <div className="flex flex-wrap gap-1" role="group" aria-label={label}>
      {Array.from({ length: max }, (_, i) => {
        const available = i < max - used
        return (
          <button
            key={i}
            type="button"
            className="inline-flex size-8 items-center justify-center"
            aria-label={`${label}: ${available ? 'disponible' : 'gastado'} ${i + 1}`}
            aria-pressed={!available}
            onClick={() => onChange(available ? used + 1 : used - 1)}
          >
            <span className={`size-5 rounded-full border-2 ${available ? fill : 'border-ink-soft/40 bg-transparent'}`} />
          </button>
        )
      })}
    </div>
  )
}

export function Empty({ icon, title, text, action }: { icon?: ReactNode; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-10 text-center">
      {icon && <div className="mb-3 text-gold-dark">{icon}</div>}
      <p className="font-serif text-lg font-bold">{title}</p>
      {text && <p className="mt-1 max-w-xs text-sm text-ink-soft">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function SearchBox({ value, onChange, placeholder = 'Buscar…' }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <input
      type="search"
      className="w-full"
      placeholder={placeholder}
      value={value}
      onChange={e => onChange(e.target.value)}
      aria-label={placeholder}
    />
  )
}

export function FilterChip({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" className={`chip min-h-8 shrink-0 ${on ? 'chip-on' : ''}`} aria-pressed={on} onClick={onClick}>
      {children}
    </button>
  )
}

/** Texto multilínea con saltos de párrafo. */
export function Prose({ text }: { text?: string }) {
  if (!text) return null
  return (
    <div className="space-y-2 leading-relaxed">
      {text.split(/\n{2,}/).map((p, i) => <p key={i} className="whitespace-pre-line">{p}</p>)}
    </div>
  )
}

export function KV({ k, v }: { k: string; v?: ReactNode }) {
  if (v === undefined || v === null || v === '' || v === false) return null
  return (
    <div className="flex gap-2 border-b border-gold/20 py-1.5 text-sm last:border-0">
      <dt className="w-32 shrink-0 font-semibold text-ink-soft">{k}</dt>
      <dd className="min-w-0 flex-1">{v}</dd>
    </div>
  )
}

/** Estado de formulario local con valor inicial que se reinicia al cambiar la clave. */
export function useDraft<T>(initial: T, key: unknown) {
  const [draft, setDraft] = useState<T>(initial)
  const [k, setK] = useState(key)
  if (k !== key) {
    setK(key)
    setDraft(initial)
  }
  return [draft, setDraft] as const
}
