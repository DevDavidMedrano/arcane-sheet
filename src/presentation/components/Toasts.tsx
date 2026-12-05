import { Check, Dices, Skull, Sparkles, TriangleAlert } from 'lucide-react'
import { dismiss, useToasts } from '../../application/toast'

export function Toasts() {
  const list = useToasts()
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[70] flex flex-col items-center gap-2 px-4 pt-[max(env(safe-area-inset-top),12px)]" aria-live="polite">
      {list.map(t => {
        const tone = {
          ok: 'bg-charcoal text-parchment',
          roll: 'bg-charcoal text-parchment border border-gold/60',
          crit: 'bg-gold text-charcoal border border-gold-dark',
          fail: 'bg-graphite text-parchment border border-crimson',
          error: 'bg-crimson text-white',
        }[t.tone ?? 'ok']
        const Icon = { ok: Check, roll: Dices, crit: Sparkles, fail: Skull, error: TriangleAlert }[t.tone ?? 'ok']
        return (
          <button
            key={t.id}
            onClick={() => dismiss(t.id)}
            className={`anim-toast pointer-events-auto flex max-w-md items-start gap-2 rounded-xl px-4 py-2 text-left shadow-lg ${tone} ${t.tone === 'ok' ? 'text-sm' : ''}`}
          >
            <Icon size={t.tone === 'ok' ? 16 : 20} className="mt-0.5 shrink-0" />
            <span className="min-w-0">
              <span className={`block font-semibold ${t.tone !== 'ok' ? 'text-lg' : ''}`}>{t.text}</span>
              {t.sub && <span className="block break-words text-xs opacity-80">{t.sub}</span>}
            </span>
          </button>
        )
      })}
    </div>
  )
}
