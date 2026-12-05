// Avisos breves ("Guardado", resultados de tiradas). Pub/sub mínimo sin dependencias.
import { useEffect, useState } from 'react'

export interface Toast {
  id: number
  text: string
  sub?: string
  tone?: 'ok' | 'roll' | 'crit' | 'fail' | 'error'
}

let seq = 0
let listeners: ((t: Toast[]) => void)[] = []
let toasts: Toast[] = []

function emit() {
  for (const l of listeners) l(toasts)
}

export function notify(text: string, opts: Omit<Toast, 'id' | 'text'> & { ms?: number } = {}) {
  const t: Toast = { id: ++seq, text, sub: opts.sub, tone: opts.tone ?? 'ok' }
  // los avisos "Guardado" no se apilan
  toasts = [...toasts.filter(x => !(x.tone === 'ok' && t.tone === 'ok')), t].slice(-3)
  emit()
  setTimeout(() => {
    toasts = toasts.filter(x => x.id !== t.id)
    emit()
  }, opts.ms ?? (t.tone === 'ok' ? 1400 : 4500))
}

export function dismiss(id: number) {
  toasts = toasts.filter(x => x.id !== id)
  emit()
}

export function useToasts() {
  const [list, setList] = useState<Toast[]>(toasts)
  useEffect(() => {
    listeners.push(setList)
    return () => { listeners = listeners.filter(l => l !== setList) }
  }, [])
  return list
}
