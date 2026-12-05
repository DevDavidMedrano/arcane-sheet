import { useState } from 'react'
import { Dices, Trash2 } from 'lucide-react'
import { useSheet } from '../context'
import { clearRolls, useRolls } from '../../application/characters'
import { doRoll } from '../../application/roller'
import { isValidFormula, type RollMode } from '../../domain/dice'
import { Sheet, Stepper } from './ui'

export function RollModeToggle() {
  const { rollMode, setRollMode } = useSheet()
  const opts: { v: RollMode; label: string }[] = [
    { v: 'disadvantage', label: 'Desventaja' },
    { v: 'normal', label: 'Normal' },
    { v: 'advantage', label: 'Ventaja' },
  ]
  return (
    <div className="grid grid-cols-3 rounded-lg border border-gold/60 bg-white/40 p-0.5 text-sm" role="radiogroup" aria-label="Modo de la siguiente tirada de d20">
      {opts.map(o => (
        <button
          key={o.v}
          role="radio"
          aria-checked={rollMode === o.v}
          onClick={() => setRollMode(o.v)}
          className={`min-h-10 rounded-md px-2 font-medium ${rollMode === o.v ? (o.v === 'normal' ? 'bg-charcoal text-parchment' : 'bg-crimson text-white') : 'text-ink-soft'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function DiceFab() {
  const { c, rollMode } = useSheet()
  const [open, setOpen] = useState(false)
  const [count, setCount] = useState(1)
  const [mod, setMod] = useState(0)
  const [formula, setFormula] = useState('')
  const history = useRolls(c.id)

  const quick = async (sides: number) => {
    const f = `${count}d${sides}${mod ? (mod > 0 ? `+${mod}` : mod) : ''}`
    const isD20 = sides === 20 && count === 1
    await doRoll({ label: `${count}d${sides}`, formula: f, characterId: c.id, mode: isD20 ? rollMode : undefined, d20: isD20 })
  }

  return (
    <>
      <button
        className={`fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] right-4 z-40 flex size-14 items-center justify-center rounded-full shadow-xl ring-2 ring-gold/70 active:scale-95 lg:bottom-6 lg:right-6 ${rollMode === 'normal' ? 'bg-crimson text-white' : 'bg-gold text-charcoal'}`}
        onClick={() => setOpen(true)}
        aria-label="Abrir dados"
      >
        <Dices size={26} />
        {rollMode !== 'normal' && <span className="absolute -top-1 -left-1 rounded-full bg-charcoal px-1.5 text-[10px] font-bold text-gold">{rollMode === 'advantage' ? 'VEN' : 'DES'}</span>}
      </button>

      <Sheet open={open} onClose={() => setOpen(false)} title="Dados">
        <div className="space-y-4">
          <div>
            <span className="label">Siguiente tirada de d20</span>
            <RollModeToggle />
          </div>
          <div className="flex flex-wrap items-end gap-4">
            <div><span className="label">Cantidad</span><Stepper value={count} min={1} max={50} onChange={setCount} label="cantidad de dados" size="sm" /></div>
            <div><span className="label">Modificador</span><Stepper value={mod} onChange={setMod} label="modificador" size="sm" /></div>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {[4, 6, 8, 10, 12, 20, 100].map(s => (
              <button key={s} className={`btn ${s === 20 ? 'col-span-2 bg-crimson text-white' : 'border border-gold/60 bg-white/60'} font-serif text-lg font-bold`} onClick={() => quick(s)}>
                d{s}
              </button>
            ))}
          </div>
          <form
            className="flex gap-2"
            onSubmit={e => {
              e.preventDefault()
              if (isValidFormula(formula)) doRoll({ label: formula, formula, characterId: c.id, mode: /^1d20/i.test(formula) ? rollMode : undefined, d20: /^1d20/i.test(formula) })
            }}
          >
            <input className="min-w-0 flex-1" placeholder="Fórmula, p. ej. 2d6+3" value={formula} onChange={e => setFormula(e.target.value)} aria-label="Fórmula de dados" />
            <button className="btn-dark" disabled={!isValidFormula(formula)}>Tirar</button>
          </form>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <span className="section-title">Historial</span>
              {history.length > 0 && (
                <button className="btn-icon text-ink-soft" onClick={() => clearRolls(c.id)} aria-label="Borrar historial"><Trash2 size={16} /></button>
              )}
            </div>
            {history.length === 0 && <p className="text-sm text-ink-soft">Sin tiradas todavía.</p>}
            <ul className="divide-y divide-gold/20">
              {history.map(h => (
                <li key={h.id} className="flex items-center gap-3 py-2">
                  <span className={`flex size-11 shrink-0 items-center justify-center rounded-lg font-serif text-lg font-bold ${h.crit === 'hit' ? 'bg-gold text-charcoal' : h.crit === 'miss' ? 'bg-graphite text-parchment' : 'bg-white/70'}`}>{h.total}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{h.label}</span>
                    <span className="block truncate text-xs text-ink-soft">{h.formula} → {h.detail}</span>
                  </span>
                  <time className="shrink-0 text-xs text-ink-soft">{new Date(h.at).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' })}</time>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Sheet>
    </>
  )
}
