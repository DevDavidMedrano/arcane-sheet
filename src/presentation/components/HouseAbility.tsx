// Apartado "Habilidad especial" (homebrew de la casa). Cada personaje tiene una.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight, Dices, Eye, Minus, Pencil, Plus, Skull, Trash2, X } from 'lucide-react'
import { useSheet } from '../context'
import { counterThreshold, emptyHouseAbility, isRerollEntry, tableDie, tableEntry } from '../../domain/house'
import { roll } from '../../domain/dice'
import { uid } from '../../domain/factory'
import type { Character, HouseAbility } from '../../domain/types'
import { logRoll } from '../../application/characters'
import { Confirm, Empty, Field, Prose, Sheet, useDraft } from './ui'

// ---------------- Tarjeta compacta (Resumen) ----------------
export function HouseAbilityCompact() {
  const { c, update } = useSheet()
  const h = c.houseAbility
  if (!h?.name) {
    return (
      <Link to="../habilidades" className="card flex items-center gap-3 border-dashed p-3 text-sm text-ink-soft">
        <Skull size={18} className="text-crimson" />
        <span className="flex-1">Este personaje aún no tiene su <b>habilidad especial</b>.</span>
        <ChevronRight size={18} />
      </Link>
    )
  }
  const k = h.counter
  const th = counterThreshold(k)
  return (
    <section className="card overflow-hidden border-crimson/40" aria-label="Habilidad especial">
      <Link to="../habilidades" className="flex items-center gap-3 bg-charcoal px-3 py-2 text-parchment">
        <Skull size={18} className="text-gold" />
        <span className="min-w-0 flex-1">
          <span className="block text-[10px] uppercase tracking-widest text-gold">Habilidad especial</span>
          <span className="block truncate font-serif font-bold">{h.name}</span>
        </span>
        <ChevronRight size={18} className="text-gold" />
      </Link>
      {(k || h.results.length > 0) && (
        <div className="flex flex-wrap items-center gap-3 px-3 py-2">
          {k && (
            <div className="flex items-center gap-2">
              <CounterButtons value={k.value} label={k.label} onChange={v => update(x => setCounter(x.houseAbility!, v, x), { silent: true })} small />
              {th !== undefined && <span className="text-xs text-ink-soft">Siguiente con <b className="text-ink">{th}+</b> natural</span>}
            </div>
          )}
          {h.results.length > 0 && <span className="chip">{h.results.length} {h.table?.title.toLowerCase() ?? 'resultados'}</span>}
        </div>
      )}
    </section>
  )
}

const setCounter = (h: HouseAbility, value: number, c: Character): Character =>
  ({ ...c, houseAbility: { ...h, counter: h.counter && { ...h.counter, value: Math.max(0, value) } } })

function CounterButtons({ value, label, onChange, small }: { value: number; label: string; onChange: (v: number) => void; small?: boolean }) {
  const s = small ? 'size-9' : 'size-12'
  return (
    <div className="flex items-center gap-2" role="group" aria-label={`Contador ${label}`}>
      <button className={`${s} inline-flex items-center justify-center rounded-lg border border-gold/60 bg-white/60 active:scale-95`} onClick={() => onChange(value - 1)} disabled={value <= 0} aria-label={`Restar ${label}`}><Minus size={16} /></button>
      <span className={`min-w-14 text-center font-serif font-bold ${small ? 'text-xl' : 'text-4xl'}`}>
        {value}<span className={`ml-1 font-sans font-semibold text-crimson ${small ? 'text-xs' : 'text-sm'}`}>{label}</span>
      </span>
      <button className={`${s} inline-flex items-center justify-center rounded-lg bg-crimson text-white active:scale-95`} onClick={() => onChange(value + 1)} aria-label={`Sumar ${label}`}><Plus size={16} /></button>
    </div>
  )
}

// ---------------- Panel completo (pestaña Habilidades) ----------------
export function HouseAbilityPanel() {
  const { c, update } = useSheet()
  const h = c.houseAbility
  const [editing, setEditing] = useState(false)
  const [pending, setPending] = useState<{ roll: number; text: string; die: number } | null>(null)
  const [showTable, setShowTable] = useState(false)
  const [remove, setRemove] = useState<string | null>(null)

  if (!h?.name) {
    return (
      <section className="card border-dashed">
        <Empty icon={<Skull size={36} />} title="Habilidad especial" text="Cada personaje de la mesa tiene una habilidad especial de la casa. Defínela aquí: reglas, contador, tabla para tirar y rasgos extra."
          action={<button className="btn-primary" onClick={() => setEditing(true)}><Plus size={18} />Crear habilidad especial</button>} />
        <HouseAbilityEditor open={editing} onClose={() => setEditing(false)} />
      </section>
    )
  }

  const k = h.counter
  const th = counterThreshold(k)
  const entries = h.table?.entries.filter(Boolean) ?? []
  const die = tableDie(h)
  const rollTable = async () => {
    if (!entries.length) return
    const r = roll(`1d${die}`)
    if (!r) return
    const text = tableEntry(h, r.total) ?? ''
    setPending({ roll: r.total, text, die })
    await logRoll({ id: uid(), characterId: c.id, label: `${h.table!.title}`, formula: `1d${die}`, detail: text, total: r.total, at: Date.now() })
  }
  const keep = () => {
    if (!pending) return
    const res = { id: uid(), roll: pending.roll, text: pending.text, at: Date.now() }
    update(x => ({ ...x, houseAbility: { ...x.houseAbility!, results: [...x.houseAbility!.results, res] } }))
    setPending(null)
  }

  return (
    <section className="card overflow-hidden border-crimson/40" aria-label="Habilidad especial">
      <header className="relative bg-charcoal px-4 pb-4 pt-3 text-parchment">
        <p className="text-[10px] font-semibold uppercase tracking-[.2em] text-gold">Habilidad especial de la casa</p>
        <h2 className="mt-0.5 pr-10 font-serif text-2xl font-bold text-gold">{h.name}</h2>
        {h.quote && <p className="mt-2 border-l-2 border-crimson pl-3 font-serif text-sm italic leading-snug text-mist">“{h.quote}”</p>}
        <button className="btn-icon absolute right-1 top-1 text-parchment hover:bg-white/10" onClick={() => setEditing(true)} aria-label="Editar habilidad especial"><Pencil size={18} /></button>
      </header>

      <div className="space-y-5 p-4">
        {k && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gold/50 bg-white/60 p-3">
            <CounterButtons value={k.value} label={k.label} onChange={v => update(x => setCounter(x.houseAbility!, v, x), { silent: true })} />
            {th !== undefined && (
              <div className="text-right">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-soft">Siguiente {k.label}</p>
                <p className="font-serif text-2xl font-bold text-crimson">{th}+ <span className="text-sm font-sans font-semibold text-ink-soft">natural</span></p>
                {k.autoOnSpellAttack && <p className="text-[11px] text-ink-soft">Se suma solo en ataques de conjuro</p>}
              </div>
            )}
          </div>
        )}

        <Prose text={h.description} />

        {h.extras.map((e, i) => (
          <div key={i} className="rounded-lg border-l-4 border-crimson bg-crimson/5 p-3">
            <p className="font-serif font-bold">{e.name}</p>
            <p className="mt-1 text-sm whitespace-pre-line">{e.description}</p>
          </div>
        ))}

        {h.table && entries.length > 0 && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="section-title">{h.table.title}</p>
              <div className="flex gap-2">
                <button className="btn-ghost min-h-10 px-3 text-sm" onClick={() => setShowTable(true)}><Eye size={16} />Ver tabla</button>
                <button className="btn-dark min-h-10 px-3 text-sm" onClick={rollTable}><Dices size={16} />Tirar 1d{die}</button>
              </div>
            </div>

            {pending && (
              <div className="anim-fade rounded-xl border-2 border-gold bg-gold/15 p-3" role="status">
                <p className="text-xs font-semibold uppercase tracking-wider text-gold-dark">Resultado: {pending.roll}</p>
                <p className="mt-1 font-semibold">{pending.text}</p>
                {isRerollEntry(pending.text) && <p className="mt-1 text-sm text-ink-soft">Vuelve a tirar: se agrega otra entrada.</p>}
                <div className="mt-3 flex gap-2">
                  {isRerollEntry(pending.text) ? (
                    <button className="btn-primary flex-1" onClick={rollTable}><Dices size={16} />Tirar otra vez</button>
                  ) : (
                    <button className="btn-primary flex-1" onClick={keep}><Plus size={16} />Añadir a {c.name.split(' ')[0]}</button>
                  )}
                  <button className="btn-ghost" onClick={() => setPending(null)}>Descartar</button>
                </div>
              </div>
            )}

            {h.results.length > 0 ? (
              <ul className="space-y-2">
                {h.results.map(r => (
                  <li key={r.id} className="flex items-start gap-2 rounded-lg border border-crimson/30 bg-white/60 px-3 py-2">
                    <span className="mt-0.5 rounded bg-charcoal px-1.5 text-xs font-bold text-gold">{r.roll}</span>
                    <span className="flex-1 text-sm">{r.text}</span>
                    <button className="btn-icon -my-2 -mr-2 text-ink-soft" onClick={() => setRemove(r.id)} aria-label={`Quitar ${r.text}`}><X size={16} /></button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-ink-soft">Sin {h.table.title.toLowerCase()} todavía.</p>
            )}
          </div>
        )}

        {h.notes && <p className="rounded-lg border border-gold/50 bg-gold/10 p-3 text-sm"><b>Notas:</b> {h.notes}</p>}
      </div>

      <Sheet open={showTable} onClose={() => setShowTable(false)} title={`${h.table?.title} (1d${die})`}>
        <ol className="divide-y divide-gold/20">
          {entries.map((e, i) => (
            <li key={i} className="flex gap-3 py-1.5 text-sm">
              <span className="w-14 shrink-0 text-right font-semibold text-crimson">{i === entries.length - 1 && die > entries.length ? `${i + 1}–${die}` : i + 1}</span><span>{e}</span>
            </li>
          ))}
        </ol>
      </Sheet>
      <HouseAbilityEditor open={editing} onClose={() => setEditing(false)} />
      <Confirm open={!!remove} title="Quitar resultado" text="¿Quitar esta entrada del personaje?" confirmText="Quitar" onClose={() => setRemove(null)}
        onConfirm={() => update(x => ({ ...x, houseAbility: { ...x.houseAbility!, results: x.houseAbility!.results.filter(r => r.id !== remove) } }))} />
    </section>
  )
}

// ---------------- Editor ----------------
export function HouseAbilityEditor({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { c, update } = useSheet()
  const [d, setD] = useDraft<HouseAbility>(c.houseAbility ?? emptyHouseAbility(), open)
  const [entriesText, setEntriesText] = useDraft(c.houseAbility?.table?.entries.join('\n') ?? '', open)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const p = <K extends keyof HouseAbility>(k: K, v: HouseAbility[K]) => setD(x => ({ ...x, [k]: v }))

  const save = () => {
    const entries = entriesText.split('\n').map(s => s.trim()).filter(Boolean)
    const table = d.table && entries.length ? { title: d.table.title || 'Tabla', entries, die: d.table.die } : undefined
    update(x => ({ ...x, houseAbility: { ...d, name: d.name.trim(), table } }))
    onClose()
  }

  return (
    <Sheet open={open} onClose={onClose} wide title="Habilidad especial"
      footer={
        <div className="flex gap-2">
          <button className="btn-ghost flex-1" onClick={onClose}>Cancelar</button>
          <button className="btn-primary flex-1" disabled={!d.name.trim()} onClick={save}>Guardar</button>
        </div>
      }>
      <div className="space-y-5">
        <Field label="Nombre"><input className="w-full" value={d.name} onChange={e => p('name', e.target.value)} placeholder="Horror Cósmico" /></Field>
        <Field label="Cita o lema (opcional)"><input className="w-full" value={d.quote ?? ''} onChange={e => p('quote', e.target.value || undefined)} /></Field>
        <Field label="Reglas / descripción"><textarea className="w-full" rows={6} value={d.description} onChange={e => p('description', e.target.value)} /></Field>

        <fieldset className="space-y-3 rounded-lg border border-gold/40 p-3">
          <label className="flex min-h-11 items-center gap-2 font-semibold">
            <input type="checkbox" checked={!!d.counter} onChange={e => p('counter', e.target.checked ? { label: 'Puntos', value: 0 } : undefined)} />
            Contador acumulativo
          </label>
          {d.counter && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Nombre corto"><input className="w-full" value={d.counter.label} onChange={e => p('counter', { ...d.counter!, label: e.target.value })} /></Field>
                <Field label="Valor actual"><input type="number" min={0} className="w-full" value={d.counter.value} onChange={e => p('counter', { ...d.counter!, value: Math.max(0, Number(e.target.value) || 0) })} /></Field>
                <Field label="Umbral inicial (natural)"><input type="number" min={2} max={20} className="w-full" value={d.counter.thresholdBase ?? ''} placeholder="Sin umbral"
                  onChange={e => p('counter', { ...d.counter!, thresholdBase: e.target.value ? Number(e.target.value) : undefined })} /></Field>
                <Field label="Baja por cada punto"><input type="number" min={0} className="w-full" value={d.counter.thresholdStep ?? 1} disabled={d.counter.thresholdBase === undefined}
                  onChange={e => p('counter', { ...d.counter!, thresholdStep: Number(e.target.value) || 0 })} /></Field>
              </div>
              <label className="flex min-h-11 items-center gap-2 text-sm">
                <input type="checkbox" checked={!!d.counter.autoOnSpellAttack} disabled={d.counter.thresholdBase === undefined}
                  onChange={e => p('counter', { ...d.counter!, autoOnSpellAttack: e.target.checked })} />
                Sumar automáticamente cuando un ataque de conjuro saque el umbral o más
              </label>
            </>
          )}
        </fieldset>

        <fieldset className="space-y-3 rounded-lg border border-gold/40 p-3">
          <label className="flex min-h-11 items-center gap-2 font-semibold">
            <input type="checkbox" checked={!!d.table} onChange={e => p('table', e.target.checked ? { title: 'Tabla', entries: [] } : undefined)} />
            Tabla para tirar
          </label>
          {d.table && (
            <>
              <Field label="Título"><input className="w-full" value={d.table.title} onChange={e => p('table', { ...d.table!, title: e.target.value })} /></Field>
              <Field label={`Entradas, una por línea (${entriesText.split('\n').filter(s => s.trim()).length})`}>
                <textarea className="w-full font-mono text-sm" rows={8} value={entriesText} onChange={e => setEntriesText(e.target.value)} />
              </Field>
              <Field label="Dado (vacío = uno por entrada)"><input type="number" min={1} className="w-full" value={d.table.die ?? ''} placeholder={`1d${entriesText.split('\n').filter(s => s.trim()).length || 'N'}`}
                onChange={e => p('table', { ...d.table!, die: e.target.value ? Math.max(1, Number(e.target.value)) : undefined })} /></Field>
              <p className="text-xs text-ink-soft">Si el dado es mayor que las entradas, los números sobrantes usan la última. Una entrada que diga «Se repite la tirada…» pide tirar otra vez.</p>
            </>
          )}
        </fieldset>

        <fieldset className="space-y-3">
          <div className="flex items-center justify-between">
            <legend className="section-title">Rasgos extra</legend>
            <button type="button" className="btn-ghost min-h-9 px-3 text-sm" onClick={() => p('extras', [...d.extras, { name: '', description: '' }])}><Plus size={14} />Añadir</button>
          </div>
          {d.extras.map((e, i) => (
            <div key={i} className="space-y-2 rounded-lg border border-gold/40 p-3">
              <div className="flex gap-2">
                <input className="min-w-0 flex-1" placeholder="Nombre" value={e.name} onChange={ev => p('extras', d.extras.map((x, j) => j === i ? { ...x, name: ev.target.value } : x))} aria-label="Nombre del rasgo" />
                <button type="button" className="btn-icon text-crimson" onClick={() => p('extras', d.extras.filter((_, j) => j !== i))} aria-label="Quitar rasgo"><Trash2 size={16} /></button>
              </div>
              <textarea className="w-full" rows={3} placeholder="Descripción" value={e.description} onChange={ev => p('extras', d.extras.map((x, j) => j === i ? { ...x, description: ev.target.value } : x))} aria-label="Descripción del rasgo" />
            </div>
          ))}
        </fieldset>

        <Field label="Notas"><textarea className="w-full" rows={2} value={d.notes ?? ''} onChange={e => p('notes', e.target.value || undefined)} /></Field>

        {c.houseAbility?.name && (
          <button type="button" className="btn-ghost text-crimson" onClick={() => setConfirmDelete(true)}><Trash2 size={16} />Eliminar habilidad especial</button>
        )}
      </div>
      <Confirm open={confirmDelete} title="Eliminar habilidad especial" text="Se borrarán sus reglas, contador y resultados." onClose={() => setConfirmDelete(false)}
        onConfirm={() => { update(x => ({ ...x, houseAbility: undefined })); onClose() }} />
    </Sheet>
  )
}
