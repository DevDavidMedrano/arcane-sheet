import { useMemo, useState } from 'react'
import { Brain, Pencil, Plus, Sparkles, Trash2, Wand2 } from 'lucide-react'
import { useSheet } from '../../context'
import { diffOverride, resolveSpell, saveLibraryRecord } from '../../../application/library'
import { ABILITY_NAMES, SCHOOLS } from '../../../data/rules2024'
import {
  abilityMod, castableSlots, exhaustionPenalty, fmtMod, isPrepared, spellAbility, spellAttack, spellDamageFormula,
  spellHealFormula, spellSaveDC, spendSlot, totalLevel,
} from '../../../domain/rules'
import type { CharacterSpell, ClassId, Spell } from '../../../domain/types'
import { uid } from '../../../domain/factory'
import { d20 } from '../../../application/roller'
import { notify } from '../../../application/toast'
import { Confirm, Empty, FilterChip, KV, Name, Pips, Prose, SearchBox, Sheet } from '../../components/ui'
import { LibraryPicker, RecordEditor, matches } from '../../components/library-ui'

type Filter = 'conc' | 'ritual' | 'prepared' | 'attack' | 'save' | 'damage'

export function SpellsTab() {
  const { c, lib, update } = useSheet()
  const [q, setQ] = useState('')
  const [level, setLevel] = useState<number | null>(null)
  const [filters, setFilters] = useState<Set<Filter>>(new Set())
  const [detail, setDetail] = useState<string | null>(null)
  const [picker, setPicker] = useState(false)
  const [creating, setCreating] = useState(false)

  const rows = useMemo(() => c.spells.map(cs => ({ cs, s: resolveSpell(lib, cs) })), [c.spells, lib])
  const levels = [...new Set(rows.map(r => r.s.level))].sort((a, b) => a - b)
  const filtered = rows.filter(({ cs, s }) =>
    matches(s, q) &&
    (level === null || s.level === level) &&
    (!filters.has('conc') || s.concentration) &&
    (!filters.has('ritual') || s.ritual) &&
    (!filters.has('prepared') || isPrepared(cs) || s.level === 0) &&
    (!filters.has('attack') || !!s.attack) &&
    (!filters.has('save') || !!s.save) &&
    (!filters.has('damage') || !!s.damage))
  const groups = new Map<number, typeof filtered>()
  for (const r of [...filtered].sort((a, b) => a.s.level - b.s.level || a.s.name.es.localeCompare(b.s.name.es, 'es'))) {
    groups.set(r.s.level, [...(groups.get(r.s.level) ?? []), r])
  }
  const toggle = (f: Filter) => setFilters(s => { const n = new Set(s); n.has(f) ? n.delete(f) : n.add(f); return n })

  const classIds = c.classes.map(k => k.classId).filter((k): k is ClassId => k !== 'custom')
  const assigned = new Set(c.spells.map(s => s.libraryId).filter(Boolean) as string[])
  const current = rows.find(r => r.cs.uid === detail)

  const add = (libraryId?: string, override: Partial<Spell> = {}) => {
    const cs: CharacterSpell = { uid: uid(), libraryId, override, prepared: true }
    update(x => ({ ...x, spells: [...x.spells, cs] }))
    return cs.uid
  }

  return (
    <div className="space-y-4">
      <MagicResources />

      <div className="space-y-2">
        <div className="flex gap-2">
          <div className="flex-1"><SearchBox value={q} onChange={setQ} placeholder="Buscar hechizo…" /></div>
          <button className="btn-primary px-3" onClick={() => setPicker(true)} aria-label="Añadir hechizo"><Plus size={20} /><span className="hidden sm:inline">Añadir</span></button>
        </div>
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
          {levels.map(l => <FilterChip key={l} on={level === l} onClick={() => setLevel(level === l ? null : l)}>{l === 0 ? 'Trucos' : `Nivel ${l}`}</FilterChip>)}
          <FilterChip on={filters.has('prepared')} onClick={() => toggle('prepared')}>Preparados</FilterChip>
          <FilterChip on={filters.has('conc')} onClick={() => toggle('conc')}>Concentración</FilterChip>
          <FilterChip on={filters.has('ritual')} onClick={() => toggle('ritual')}>Ritual</FilterChip>
          <FilterChip on={filters.has('attack')} onClick={() => toggle('attack')}>Ataque</FilterChip>
          <FilterChip on={filters.has('save')} onClick={() => toggle('save')}>Salvación</FilterChip>
          <FilterChip on={filters.has('damage')} onClick={() => toggle('damage')}>Daño</FilterChip>
        </div>
      </div>

      {rows.length === 0 && (
        <Empty icon={<Sparkles size={36} />} title="Sin hechizos" text="Añade hechizos desde la biblioteca o crea uno propio."
          action={<button className="btn-primary" onClick={() => setPicker(true)}><Plus size={18} />Añadir hechizo</button>} />
      )}
      {rows.length > 0 && filtered.length === 0 && <p className="py-6 text-center text-ink-soft">Ningún hechizo coincide con los filtros.</p>}

      {[...groups.entries()].map(([lvl, list]) => (
        <section key={lvl}>
          <h2 className="section-title mb-1">{lvl === 0 ? 'Trucos' : `Nivel ${lvl}`}</h2>
          <ul className="card divide-y divide-gold/25">
            {list.map(({ cs, s }) => <SpellRow key={cs.uid} cs={cs} s={s} onOpen={() => setDetail(cs.uid)} />)}
          </ul>
        </section>
      ))}

      <LibraryPicker
        open={picker}
        onClose={() => setPicker(false)}
        kind="spell"
        lib={lib}
        classFilter={classIds}
        assigned={assigned}
        onPick={id => { add(id); notify(`Añadido: ${lib.spell.get(id)?.name.es}`) }}
        onCreate={() => { setPicker(false); setCreating(true) }}
      />
      <RecordEditor<Spell>
        open={creating}
        onClose={() => setCreating(false)}
        kind="spell"
        initial={undefined}
        title="Nuevo hechizo propio"
        note="Se guardará solo en este personaje. Para reutilizarlo en otros, créalo en la Biblioteca."
        onSave={s => add(undefined, { ...s, edition: s.edition ?? 'homebrew' })}
      />
      {current && <SpellDetail cs={current.cs} s={current.s} onClose={() => setDetail(null)} />}
    </div>
  )
}

/** Nivel de ranura más bajo con el que el personaje puede lanzarlo (p. ej. el Brujo siempre usa su nivel de pacto). */
function lowestSlot(c: Parameters<typeof castableSlots>[0], s: Spell) {
  if (s.level === 0) return 0
  const opts = castableSlots(c, s.level)
  return opts.length ? Math.min(...opts.map(o => o.level)) : s.level
}

function effectText(s: Spell, charLevel: number, mod: number, slot: number) {
  const d = spellDamageFormula(s, charLevel, slot, mod)
  if (d) return `${d.beams > 1 ? `${d.beams}× ` : ''}${d.formula} ${d.type}`
  const h = spellHealFormula(s, slot, mod)
  if (h) return `Cura ${h}`
  return s.duration
}

function SpellRow({ cs, s, onOpen }: { cs: CharacterSpell; s: Spell; onOpen: () => void }) {
  const { c, update } = useSheet()
  const sa = spellAbility(c)
  const mod = sa ? abilityMod(c.abilities[sa]) : 0
  const conc = c.concentration === cs.uid
  return (
    <li className="flex items-center gap-1">
      {s.level > 0 && (
        <button
          className="btn-icon"
          aria-label={isPrepared(cs) ? 'Preparado' : 'No preparado'}
          aria-pressed={isPrepared(cs)}
          title={cs.alwaysPrepared ? 'Siempre preparado' : 'Preparado'}
          disabled={cs.alwaysPrepared}
          onClick={() => update(x => ({ ...x, spells: x.spells.map(y => y.uid === cs.uid ? { ...y, prepared: !y.prepared } : y) }), { silent: true })}
        >
          <span className={`size-4 rotate-45 border-2 ${isPrepared(cs) ? 'border-crimson bg-crimson' : 'border-ink-soft/50'}`} />
        </button>
      )}
      <button className={`flex min-h-14 min-w-0 flex-1 items-center gap-2 py-2 pr-3 text-left ${s.level === 0 ? 'pl-3' : ''}`} onClick={onOpen}>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5">
            <Name n={s.name} className="truncate font-semibold" />
            {s.concentration && <span className={`rounded px-1 text-[10px] font-bold ${conc ? 'bg-crimson text-white' : 'bg-black/10 text-ink-soft'}`} title="Concentración">C</span>}
            {s.ritual && <span className="rounded bg-black/10 px-1 text-[10px] font-bold text-ink-soft" title="Ritual">R</span>}
          </span>
          <span className="block truncate text-xs text-ink-soft">{s.castingTime} · {s.range} · {effectText(s, totalLevel(c), mod, lowestSlot(c, s))}</span>
        </span>
        <span className="shrink-0 rounded-md border border-gold/60 px-1.5 py-0.5 text-xs font-semibold">
          {s.attack ? 'Ataque' : s.save ? `Salv. ${ABILITY_NAMES[s.save].short}` : s.heal ? 'Curación' : 'Efecto'}
        </span>
      </button>
    </li>
  )
}

function MagicResources() {
  const { c, update } = useSheet()
  const dc = spellSaveDC(c)
  const atk = spellAttack(c)
  const sa = spellAbility(c)
  const slots = c.spellSlots.filter(s => s.max > 0)
  if (!sa && !slots.length && !c.pactSlots) return null
  return (
    <section className="card p-3" aria-label="Recursos mágicos">
      <div className="grid grid-cols-3 gap-2 text-center">
        <div><p className="text-[10px] font-semibold uppercase text-ink-soft">Atributo</p><p className="font-serif text-lg font-bold">{sa ? ABILITY_NAMES[sa].short : '—'}</p></div>
        <div><p className="text-[10px] font-semibold uppercase text-ink-soft">CD de conjuros</p><p className="font-serif text-lg font-bold">{dc ?? '—'}</p></div>
        <div><p className="text-[10px] font-semibold uppercase text-ink-soft">Ataque</p><p className="font-serif text-lg font-bold">{atk !== undefined ? fmtMod(atk) : '—'}</p></div>
      </div>
      {(slots.length > 0 || c.pactSlots) && (
        <div className="mt-3 space-y-1 border-t border-gold/30 pt-2">
          {c.pactSlots && c.pactSlots.max > 0 && (
            <div className="flex items-center gap-2">
              <span className="w-24 shrink-0 text-sm"><b>Pacto</b> <span className="text-ink-soft">nv {c.pactSlots.level}</span></span>
              <Pips max={c.pactSlots.max} used={c.pactSlots.used} label="Ranuras de pacto"
                onChange={used => update(x => ({ ...x, pactSlots: x.pactSlots && { ...x.pactSlots, used } }), { silent: true })} />
            </div>
          )}
          {slots.map(s => (
            <div key={s.level} className="flex items-center gap-2">
              <span className="w-24 shrink-0 text-sm"><b>Nivel {s.level}</b> <span className="text-ink-soft">{s.max - s.used}/{s.max}</span></span>
              <Pips max={s.max} used={s.used} label={`Ranuras de nivel ${s.level}`}
                onChange={used => update(x => ({ ...x, spellSlots: x.spellSlots.map(y => y.level === s.level ? { ...y, used } : y) }), { silent: true })} />
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

function SpellDetail({ cs, s, onClose }: { cs: CharacterSpell; s: Spell; onClose: () => void }) {
  const { c, lib, update, rollSpellAttack, rollDamage } = useSheet()
  const [edit, setEdit] = useState(false)
  const [remove, setRemove] = useState(false)
  const opts = castableSlots(c, s.level)
  const firstAvailable = opts.find(o => o.available > 0) ?? opts[0]
  const [slotKey, setSlotKey] = useState(firstAvailable ? `${firstAvailable.pact ? 'p' : 's'}${firstAvailable.level}` : '')
  const chosen = opts.find(o => `${o.pact ? 'p' : 's'}${o.level}` === slotKey)
  const slotLevel = s.level === 0 ? 0 : chosen?.level ?? s.level
  const sa = spellAbility(c)
  const mod = sa ? abilityMod(c.abilities[sa]) : 0
  const dmg = spellDamageFormula(s, totalLevel(c), slotLevel, mod)
  const heal = spellHealFormula(s, slotLevel, mod)
  const atk = (spellAttack(c) ?? 0) + exhaustionPenalty(c)
  const dc = spellSaveDC(c)
  const base = cs.libraryId ? lib.spell.get(cs.libraryId) : undefined
  const comps = [s.components.v && 'V', s.components.s && 'S', s.components.m && 'M'].filter(Boolean).join(', ')

  const cast = () => {
    if (s.level > 0) {
      if (!chosen) return notify('No tienes ranuras de ese nivel', { tone: 'error' })
      const next = spendSlot(c, chosen.level, chosen.pact)
      if (!next) return notify('No quedan ranuras de ese nivel', { tone: 'error' })
      update(() => ({ ...next, concentration: s.concentration ? cs.uid : next.concentration }), { silent: true })
      notify(`Lanzado: ${s.name.es}`, { tone: 'roll', sub: `Ranura ${chosen.pact ? 'de pacto ' : ''}de nivel ${chosen.level} gastada${s.concentration ? ' · concentración activa' : ''}` })
    } else {
      if (s.concentration) update(x => ({ ...x, concentration: cs.uid }), { silent: true })
      notify(`Lanzado: ${s.name.es}`, { tone: 'roll' })
    }
  }
  const ritual = () => {
    if (s.concentration) update(x => ({ ...x, concentration: cs.uid }), { silent: true })
    notify(`Ritual: ${s.name.es}`, { tone: 'roll', sub: 'Sin gastar ranura (+10 minutos)' })
  }

  return (
    <Sheet open onClose={onClose} title={<Name n={s.name} />}
      footer={
        <div className="space-y-2">
          {s.level > 0 && opts.length > 0 && (
            <label className="flex items-center gap-2 text-sm">
              <span className="shrink-0 font-semibold">Ranura</span>
              <select className="min-w-0 flex-1" value={slotKey} onChange={e => setSlotKey(e.target.value)}>
                {opts.map(o => (
                  <option key={`${o.pact}${o.level}`} value={`${o.pact ? 'p' : 's'}${o.level}`}>
                    {o.pact ? 'Pacto' : 'Nivel'} {o.level} — {o.available} de {o.pact ? c.pactSlots?.max : c.spellSlots.find(x => x.level === o.level)?.max} libres
                  </option>
                ))}
              </select>
            </label>
          )}
          <div className="flex flex-wrap gap-2">
            {s.attack && <button className="btn-dark flex-1" onClick={() => rollSpellAttack(`Ataque: ${s.name.es}`, d20(atk))}>Ataque {fmtMod(atk)}</button>}
            {dmg && <button className="btn-ghost flex-1" onClick={() => rollDamage(`Daño: ${s.name.es}`, dmg.formula)}>Daño {dmg.beams > 1 ? `${dmg.beams}× ` : ''}{dmg.formula}</button>}
            {dmg && s.attack && <button className="btn-ghost flex-1" onClick={() => rollDamage(`Crítico: ${s.name.es}`, dmg.formula, true)}>Crítico</button>}
            {heal && <button className="btn-ghost flex-1" onClick={() => rollDamage(`Curación: ${s.name.es}`, heal)}>Curar {heal}</button>}
          </div>
          <div className="flex gap-2">
            {s.ritual && <button className="btn-ghost flex-1" onClick={ritual}>Como ritual</button>}
            <button className="btn-primary flex-1" onClick={cast} disabled={s.level > 0 && (!chosen || chosen.available <= 0)}>
              <Wand2 size={18} />{s.level > 0 ? 'Lanzar y gastar ranura' : 'Lanzar'}
            </button>
          </div>
        </div>
      }
    >
      <p className="mb-3 text-sm italic text-ink-soft">
        {s.level === 0 ? 'Truco' : `Nivel ${s.level}`} de {SCHOOLS[s.school].es.toLowerCase()}
        {s.ritual ? ' (ritual)' : ''}
      </p>
      {s.save && dc !== undefined && (
        <p className="mb-3 rounded-lg bg-charcoal px-3 py-2 text-sm text-parchment">
          Salvación de <b>{ABILITY_NAMES[s.save].es}</b> CD <b>{dc}</b>{s.onSave ? ` · Éxito: ${s.onSave}` : ''}
        </p>
      )}
      <dl className="mb-4">
        <KV k="Lanzamiento" v={s.castingTime} />
        <KV k="Alcance" v={s.range} />
        <KV k="Área" v={s.area} />
        <KV k="Componentes" v={`${comps}${s.components.material ? ` (${s.components.material})` : ''}`} />
        <KV k="Coste" v={s.components.costGp ? `${s.components.costGp} po${s.components.consumed ? ', se consume' : ''}` : undefined} />
        <KV k="Duración" v={s.duration} />
        <KV k="Daño" v={dmg ? `${dmg.beams > 1 ? `${dmg.beams} rayos × ` : ''}${dmg.formula} ${dmg.type}${s.level > 0 && slotLevel > s.level ? ` (ranura ${slotLevel})` : ''}` : undefined} />
        <KV k="Curación" v={heal} />
        <KV k="Fuente" v={`${s.source} · ${s.edition === '2024' ? 'D&D 2024' : s.edition === '2014' ? 'D&D 2014' : 'Homebrew'}`} />
      </dl>
      <Prose text={s.description} />
      {s.higherLevels && (
        <div className="mt-3">
          <p className="font-semibold">{s.level === 0 ? 'Mejora de truco' : 'Usando una ranura de nivel superior'}</p>
          <Prose text={s.higherLevels} />
        </div>
      )}
      {s.notes && <div className="mt-3 rounded-lg border border-gold/50 bg-gold/10 p-3 text-sm"><b>Notas:</b> {s.notes}</div>}
      {Object.keys(cs.override).length > 0 && cs.libraryId && (
        <p className="mt-3 text-xs text-ink-soft">Este hechizo tiene ajustes propios de {c.name} ({Object.keys(cs.override).join(', ')}).</p>
      )}

      <div className="mt-5 flex flex-wrap gap-2 border-t border-gold/30 pt-4">
        {s.concentration && (
          <button className="btn-ghost" onClick={() => update(x => ({ ...x, concentration: x.concentration === cs.uid ? undefined : cs.uid }), { silent: true })}>
            <Brain size={16} />{c.concentration === cs.uid ? 'Terminar concentración' : 'Marcar concentración'}
          </button>
        )}
        <button className="btn-ghost" onClick={() => setEdit(true)}><Pencil size={16} />Editar para {c.name.split(' ')[0]}</button>
        {!cs.libraryId && (
          <button className="btn-ghost" onClick={async () => {
            const id = await saveLibraryRecord('spell', { ...s, id: '' })
            update(x => ({ ...x, spells: x.spells.map(y => y.uid === cs.uid ? { ...y, libraryId: id, override: {} } : y) }))
            notify('Guardado en la biblioteca')
          }}>Guardar en biblioteca</button>
        )}
        <button className="btn-ghost text-crimson" onClick={() => setRemove(true)}><Trash2 size={16} />Quitar</button>
      </div>

      <RecordEditor<Spell>
        open={edit}
        onClose={() => setEdit(false)}
        kind="spell"
        initial={s}
        title="Editar hechizo"
        note={cs.libraryId ? `Los cambios solo afectan a ${c.name}. El registro de la biblioteca y otros personajes no cambian.` : undefined}
        onSave={edited => update(x => ({ ...x, spells: x.spells.map(y => y.uid === cs.uid ? { ...y, override: diffOverride(base, edited) } : y) }))}
      />
      <Confirm open={remove} title="Quitar hechizo" text={`¿Quitar ${s.name.es} de ${c.name}? La biblioteca no se modifica.`} confirmText="Quitar"
        onClose={() => setRemove(false)}
        onConfirm={() => { update(x => ({ ...x, spells: x.spells.filter(y => y.uid !== cs.uid), concentration: x.concentration === cs.uid ? undefined : x.concentration })); onClose() }} />
    </Sheet>
  )
}
