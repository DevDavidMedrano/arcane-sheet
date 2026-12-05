import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Backpack, BookOpen, Cat, ChevronRight, FileUp, NotebookPen, Pencil, Plus, Settings, Trash2, Users } from 'lucide-react'
import { useSheet } from '../../context'
import { diffOverride, resolveItem } from '../../../application/library'
import { ABILITY_NAMES } from '../../../data/rules2024'
import { abilityMod, fmtMod } from '../../../domain/rules'
import { ABILITIES, type CharacterItem, type Coins, type Familiar, type Item } from '../../../domain/types'
import { uid } from '../../../domain/factory'
import { notify } from '../../../application/toast'
import { Confirm, Empty, Field, KV, Name, Pips, Prose, Sheet, Stepper, useDraft } from '../../components/ui'
import { LibraryPicker, RecordEditor } from '../../components/library-ui'

export function MoreTab() {
  const { c } = useSheet()
  const [section, setSection] = useState<'inv' | 'fam' | 'notes' | null>(null)
  const links = [
    { icon: <Backpack size={20} />, label: 'Inventario y monedas', sub: `${c.items.length} objetos · ${c.coins.gp} po`, onClick: () => setSection('inv') },
    { icon: <Cat size={20} />, label: 'Familiar', sub: c.familiar ? c.familiar.name : 'Sin familiar', onClick: () => setSection('fam') },
    { icon: <NotebookPen size={20} />, label: 'Notas y reglas especiales', sub: c.notes ? c.notes.slice(0, 50) : 'Vacío', onClick: () => setSection('notes') },
  ]
  return (
    <div className="space-y-4">
      <ul className="card divide-y divide-gold/25">
        {links.map(l => (
          <li key={l.label}>
            <button className="flex min-h-16 w-full items-center gap-3 px-4 text-left" onClick={l.onClick}>
              <span className="text-crimson">{l.icon}</span>
              <span className="min-w-0 flex-1"><span className="block font-semibold">{l.label}</span><span className="block truncate text-xs text-ink-soft">{l.sub}</span></span>
              <ChevronRight size={18} className="text-ink-soft" />
            </button>
          </li>
        ))}
      </ul>
      <ul className="card divide-y divide-gold/25">
        <NavItem to={`/p/${c.id}/editar`} icon={<Pencil size={20} />} label="Editar personaje" sub="Datos, clases, atributos, competencias" />
        <NavItem to="/biblioteca" icon={<BookOpen size={20} />} label="Biblioteca" sub="Hechizos, armas, rasgos y objetos" />
        <NavItem to="/" icon={<Users size={20} />} label="Mis personajes" />
        <NavItem to="/ajustes" icon={<Settings size={20} />} label="Configuración" sub="Idioma de nombres, exportar e importar" />
        <li className="flex min-h-16 items-center gap-3 px-4 opacity-60">
          <span className="text-crimson"><FileUp size={20} /></span>
          <span className="flex-1"><span className="block font-semibold">Importar ficha PDF</span><span className="block text-xs text-ink-soft">Fase 3 · pendiente</span></span>
        </li>
      </ul>

      <Sheet open={section === 'inv'} onClose={() => setSection(null)} title="Inventario" wide><Inventory /></Sheet>
      <Sheet open={section === 'fam'} onClose={() => setSection(null)} title="Familiar" wide><FamiliarPanel /></Sheet>
      <Sheet open={section === 'notes'} onClose={() => setSection(null)} title="Notas" wide><Notes /></Sheet>
    </div>
  )
}

function NavItem({ to, icon, label, sub }: { to: string; icon: React.ReactNode; label: string; sub?: string }) {
  return (
    <li>
      <Link to={to} className="flex min-h-16 items-center gap-3 px-4">
        <span className="text-crimson">{icon}</span>
        <span className="min-w-0 flex-1"><span className="block font-semibold">{label}</span>{sub && <span className="block truncate text-xs text-ink-soft">{sub}</span>}</span>
        <ChevronRight size={18} className="text-ink-soft" />
      </Link>
    </li>
  )
}

// ---------------- Inventario ----------------
const COIN_NAMES: [keyof Coins, string][] = [['pp', 'ppt (platino)'], ['gp', 'po (oro)'], ['ep', 'pe (electro)'], ['sp', 'pp (plata)'], ['cp', 'pc (cobre)']]

function Inventory() {
  const { c, lib, update } = useSheet()
  const [picker, setPicker] = useState(false)
  const [creating, setCreating] = useState(false)
  const [detail, setDetail] = useState<string | null>(null)
  const rows = useMemo(() => c.items.map(ci => ({ ci, it: resolveItem(lib, ci) })), [c.items, lib])
  const weaponsWeight = c.weapons.reduce((s, cw) => s + (cw.libraryId ? lib.weapon.get(cw.libraryId)?.weightLb ?? 0 : cw.override.weightLb ?? 0) * cw.quantity, 0)
  const weight = rows.reduce((s, r) => s + r.it.weightLb * r.ci.quantity, 0) + weaponsWeight
  const capacity = c.abilities.str * 15
  const add = (libraryId?: string, override: Partial<Item> = {}) =>
    update(x => ({ ...x, items: [...x.items, { uid: uid(), libraryId, override, quantity: 1 }] }))
  const current = rows.find(r => r.ci.uid === detail)

  return (
    <div className="space-y-5">
      <section>
        <p className="section-title mb-2">Monedas</p>
        <div className="grid grid-cols-5 gap-2">
          {COIN_NAMES.map(([k, label]) => (
            <label key={k} className="text-center">
              <span className="block text-[10px] font-semibold uppercase text-ink-soft">{label.split(' ')[0]}</span>
              <input type="number" inputMode="numeric" min={0} className="w-full px-1 text-center font-semibold" value={c.coins[k]} aria-label={label}
                onChange={e => update(x => ({ ...x, coins: { ...x.coins, [k]: Math.max(0, Number(e.target.value) || 0) } }), { silent: true })} />
            </label>
          ))}
        </div>
      </section>
      <section>
        <div className="mb-2 flex items-center justify-between">
          <p className="section-title">Objetos</p>
          <button className="btn-primary min-h-9 px-3 text-sm" onClick={() => setPicker(true)}><Plus size={16} />Añadir</button>
        </div>
        <p className="mb-2 text-xs text-ink-soft">Peso total (con armas): <b>{weight.toFixed(1)} lb</b> · Capacidad de carga: {capacity} lb</p>
        {rows.length === 0 ? <Empty title="Inventario vacío" /> : (
          <ul className="card divide-y divide-gold/25">
            {rows.map(({ ci, it }) => (
              <li key={ci.uid} className="flex items-center gap-2 py-2 pl-3 pr-2">
                <button className="min-w-0 flex-1 text-left" onClick={() => setDetail(ci.uid)}>
                  <span className="flex items-center gap-1.5">
                    <Name n={it.name} className="truncate font-semibold" />
                    {ci.equipped && <span className="rounded bg-black/10 px-1 text-[10px]">equipado</span>}
                    {ci.attuned && <span className="rounded bg-gold/30 px-1 text-[10px]">sintonizado</span>}
                  </span>
                  <span className="block truncate text-xs text-ink-soft">{it.category} · {it.weightLb} lb{it.charges ? ` · ${it.charges - (ci.chargesUsed ?? 0)}/${it.charges} cargas` : ''}</span>
                </button>
                <Stepper size="sm" value={ci.quantity} min={0} label={`cantidad de ${it.name.es}`}
                  onChange={v => update(x => ({ ...x, items: x.items.map(y => y.uid === ci.uid ? { ...y, quantity: v } : y) }), { silent: true })} />
              </li>
            ))}
          </ul>
        )}
      </section>
      <LibraryPicker open={picker} onClose={() => setPicker(false)} kind="item" lib={lib}
        assigned={new Set(c.items.map(i => i.libraryId).filter(Boolean) as string[])}
        onPick={id => { add(id); notify(`Añadido: ${lib.item.get(id)?.name.es}`) }}
        onCreate={() => { setPicker(false); setCreating(true) }} />
      <RecordEditor<Item> open={creating} onClose={() => setCreating(false)} kind="item" initial={undefined} title="Nuevo objeto" onSave={i => add(undefined, i)} />
      {current && <ItemDetail ci={current.ci} it={current.it} onClose={() => setDetail(null)} />}
    </div>
  )
}

function ItemDetail({ ci, it, onClose }: { ci: CharacterItem; it: Item; onClose: () => void }) {
  const { c, lib, update } = useSheet()
  const [edit, setEdit] = useState(false)
  const [remove, setRemove] = useState(false)
  const patch = (p: Partial<CharacterItem>) => update(x => ({ ...x, items: x.items.map(y => y.uid === ci.uid ? { ...y, ...p } : y) }), { silent: true })
  return (
    <Sheet open onClose={onClose} title={<Name n={it.name} />}>
      <dl className="mb-4">
        <KV k="Categoría" v={it.category} />
        <KV k="Peso" v={`${it.weightLb} lb`} />
        <KV k="Precio" v={`${it.priceGp} po`} />
        <KV k="Sintonización" v={it.attunement ? 'Requiere' : undefined} />
        <KV k="Fuente" v={`${it.source} · ${it.edition}`} />
      </dl>
      <Prose text={it.description} />
      {it.charges ? (
        <div className="mt-4 flex items-center justify-between rounded-lg border border-gold/50 p-3">
          <span className="text-sm font-semibold">Cargas</span>
          <Pips max={it.charges} used={ci.chargesUsed ?? 0} onChange={v => patch({ chargesUsed: v })} label="Cargas" color="gold" />
        </div>
      ) : null}
      <div className="mt-4 flex flex-wrap gap-x-5">
        <label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={!!ci.equipped} onChange={e => patch({ equipped: e.target.checked })} />Equipado</label>
        {it.attunement && <label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={!!ci.attuned} onChange={e => patch({ attuned: e.target.checked })} />Sintonizado</label>}
      </div>
      <div className="mt-4 flex flex-wrap gap-2 border-t border-gold/30 pt-4">
        <button className="btn-ghost" onClick={() => setEdit(true)}><Pencil size={16} />Editar</button>
        <button className="btn-ghost text-crimson" onClick={() => setRemove(true)}><Trash2 size={16} />Quitar</button>
      </div>
      <RecordEditor<Item> open={edit} onClose={() => setEdit(false)} kind="item" initial={it} title="Editar objeto"
        onSave={edited => update(x => ({ ...x, items: x.items.map(y => y.uid === ci.uid ? { ...y, override: diffOverride(ci.libraryId ? lib.item.get(ci.libraryId) : undefined, edited) } : y) }))} />
      <Confirm open={remove} title="Quitar objeto" text={`¿Quitar ${it.name.es} de ${c.name}?`} confirmText="Quitar" onClose={() => setRemove(false)}
        onConfirm={() => { update(x => ({ ...x, items: x.items.filter(y => y.uid !== ci.uid) })); onClose() }} />
    </Sheet>
  )
}

// ---------------- Familiar ----------------
const BLANK_FAMILIAR: Familiar = {
  name: 'Familiar', kind: '', ac: 12, hpMax: 1, hpCurrent: 1, speed: '', senses: '',
  abilities: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 }, actions: '', notes: '',
}

function FamiliarPanel() {
  const { c, update } = useSheet()
  const f = c.familiar
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useDraft<Familiar>(f ?? BLANK_FAMILIAR, editing)
  if (!f && !editing) {
    return <Empty icon={<Cat size={36} />} title="Sin familiar" text="Registra a tu familiar, compañero animal o invocación." action={<button className="btn-primary" onClick={() => setEditing(true)}><Plus size={18} />Añadir familiar</button>} />
  }
  if (editing) {
    const p = <K extends keyof Familiar>(k: K, v: Familiar[K]) => setDraft(d => ({ ...d, [k]: v }))
    return (
      <form className="space-y-3" onSubmit={e => { e.preventDefault(); update(x => ({ ...x, familiar: draft })); setEditing(false) }}>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Nombre"><input className="w-full" value={draft.name} onChange={e => p('name', e.target.value)} /></Field>
          <Field label="Tipo / forma"><input className="w-full" value={draft.kind} onChange={e => p('kind', e.target.value)} /></Field>
          <Field label="CA"><input type="number" className="w-full" value={draft.ac} onChange={e => p('ac', Number(e.target.value))} /></Field>
          <Field label="PG máximos"><input type="number" className="w-full" value={draft.hpMax} onChange={e => p('hpMax', Number(e.target.value))} /></Field>
          <Field label="Velocidad"><input className="w-full" value={draft.speed} onChange={e => p('speed', e.target.value)} placeholder="20 pies, volar 40 pies" /></Field>
          <Field label="Sentidos"><input className="w-full" value={draft.senses} onChange={e => p('senses', e.target.value)} /></Field>
        </div>
        <div className="grid grid-cols-6 gap-2">
          {ABILITIES.map(a => (
            <label key={a} className="text-center"><span className="block text-[10px] font-bold">{ABILITY_NAMES[a].short}</span>
              <input type="number" className="w-full px-1 text-center" value={draft.abilities[a]} onChange={e => p('abilities', { ...draft.abilities, [a]: Number(e.target.value) })} /></label>
          ))}
        </div>
        <Field label="Acciones"><textarea className="w-full" rows={3} value={draft.actions} onChange={e => p('actions', e.target.value)} /></Field>
        <Field label="Reglas del pacto / notas"><textarea className="w-full" rows={3} value={draft.notes} onChange={e => p('notes', e.target.value)} /></Field>
        <div className="flex gap-2">
          <button type="button" className="btn-ghost flex-1" onClick={() => setEditing(false)}>Cancelar</button>
          <button className="btn-primary flex-1">Guardar</button>
        </div>
      </form>
    )
  }
  const fam = f!
  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between">
        <div><p className="font-serif text-xl font-bold">{fam.name}</p><p className="text-sm text-ink-soft">{fam.kind}</p></div>
        <button className="btn-ghost min-h-9 px-3 text-sm" onClick={() => setEditing(true)}><Pencil size={14} />Editar</button>
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <span className="chip">CA <b className="text-ink">{fam.ac}</b></span>
        <div className="flex items-center gap-2"><span className="text-sm font-semibold">PG</span>
          <Stepper size="sm" value={fam.hpCurrent} min={0} max={fam.hpMax} label="PG del familiar" onChange={v => update(x => ({ ...x, familiar: x.familiar && { ...x.familiar, hpCurrent: v } }), { silent: true })} />
          <span className="text-sm text-ink-soft">/ {fam.hpMax}</span>
        </div>
      </div>
      <div className="grid grid-cols-6 gap-1 text-center">
        {ABILITIES.map(a => (
          <div key={a} className="card py-1"><p className="text-[10px] font-bold text-crimson">{ABILITY_NAMES[a].short}</p><p className="font-semibold">{fam.abilities[a]}</p><p className="text-xs text-ink-soft">{fmtMod(abilityMod(fam.abilities[a]))}</p></div>
        ))}
      </div>
      <dl><KV k="Velocidad" v={fam.speed} /><KV k="Sentidos" v={fam.senses} /></dl>
      {fam.actions && <div><p className="font-semibold">Acciones</p><Prose text={fam.actions} /></div>}
      {fam.notes && <div><p className="font-semibold">Notas</p><Prose text={fam.notes} /></div>}
      <button className="btn-ghost text-crimson" onClick={() => update(x => ({ ...x, familiar: undefined }))}><Trash2 size={16} />Quitar familiar</button>
    </div>
  )
}

function Notes() {
  const { c, update } = useSheet()
  const [text, setText] = useDraft(c.notes, c.id)
  return (
    <div className="space-y-3">
      <textarea className="min-h-[50dvh] w-full" value={text} onChange={e => setText(e.target.value)} placeholder="Historia, aliados, reglas especiales del DM, recordatorios…" aria-label="Notas" />
      <button className="btn-primary w-full" disabled={text === c.notes} onClick={() => update(x => ({ ...x, notes: text }))}>Guardar notas</button>
    </div>
  )
}
