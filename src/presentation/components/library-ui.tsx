import { useMemo, useState } from 'react'
import { Plus } from 'lucide-react'
import type { Library } from '../../application/library'
import { BLANK } from '../../application/library'
import { FEATURE_CATEGORIES, FEAT_TYPES, SCHOOLS, CLASS_BY_ID } from '../../data/rules2024'
import { WEAPON_CATEGORY_NAMES } from '../../data/weapons'
import type { Feature, Item, LibraryKind, LibraryRecord, Spell, Weapon, ClassId } from '../../domain/types'
import { isValidFormula } from '../../domain/dice'
import { FeatureForm, ItemForm, SpellForm, WeaponForm } from './forms'
import { FilterChip, Name, SearchBox, Sheet, useDraft } from './ui'

export const KIND_LABEL: Record<LibraryKind, { one: string; many: string }> = {
  spell: { one: 'hechizo', many: 'Hechizos' },
  weapon: { one: 'arma', many: 'Armas' },
  feature: { one: 'rasgo', many: 'Rasgos y dotes' },
  item: { one: 'objeto', many: 'Objetos' },
}

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
export const matches = (r: LibraryRecord, q: string) => !q || norm(`${r.name.es} ${r.name.en ?? ''}`).includes(norm(q))

export function recordSubtitle(kind: LibraryKind, r: LibraryRecord): string {
  if (kind === 'spell') {
    const s = r as Spell
    return `${s.level === 0 ? 'Truco' : `Nivel ${s.level}`} · ${SCHOOLS[s.school].es}${s.concentration ? ' · C' : ''}${s.ritual ? ' · R' : ''}`
  }
  if (kind === 'weapon') {
    const w = r as Weapon
    return `${WEAPON_CATEGORY_NAMES[w.category]} · ${w.damage} ${w.damageType}`
  }
  if (kind === 'feature') {
    const f = r as Feature
    return [f.featType ? FEAT_TYPES[f.featType] : FEATURE_CATEGORIES[f.category], f.className, f.levelRequired ? `nivel ${f.levelRequired}` : ''].filter(Boolean).join(' · ')
  }
  const i = r as Item
  return `${i.category} · ${i.weightLb} lb · ${i.priceGp} po`
}

/** Filtros rápidos de la lista de rasgos (dotes por tipo, rasgos de clase, especie…). */
export const FEATURE_FILTERS: { key: string; label: string; test: (f: Feature) => boolean }[] = [
  { key: 'feat', label: 'Todas las dotes', test: f => f.category === 'feat' },
  { key: 'origin', label: 'Dotes de origen', test: f => f.featType === 'origin' },
  { key: 'general', label: 'Dotes generales', test: f => f.featType === 'general' },
  { key: 'fightingStyle', label: 'Estilos de combate', test: f => f.featType === 'fightingStyle' },
  { key: 'epicBoon', label: 'Dones épicos', test: f => f.featType === 'epicBoon' },
  { key: 'class', label: 'Rasgos de clase', test: f => f.category === 'classFeature' || f.category === 'subclassFeature' },
  { key: 'invocation', label: 'Invocaciones', test: f => f.category === 'invocation' },
  { key: 'species', label: 'Especie', test: f => f.category === 'species' },
]

export function FeatureFilterChips({ value, onChange }: { value: string | null; onChange: (k: string | null) => void }) {
  return (
    <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
      {FEATURE_FILTERS.map(x => (
        <FilterChip key={x.key} on={value === x.key} onClick={() => onChange(value === x.key ? null : x.key)}>{x.label}</FilterChip>
      ))}
    </div>
  )
}

export const applyFeatureFilter = (list: LibraryRecord[], key: string | null) => {
  const t = FEATURE_FILTERS.find(x => x.key === key)?.test
  return t ? list.filter(r => t(r as Feature)) : list
}

export function sortRecords(kind: LibraryKind, list: LibraryRecord[]) {
  return [...list].sort((a, b) =>
    kind === 'spell' ? ((a as Spell).level - (b as Spell).level) || a.name.es.localeCompare(b.name.es, 'es') : a.name.es.localeCompare(b.name.es, 'es'))
}

/** Selector de la biblioteca para asignar registros a un personaje. */
export function LibraryPicker({ open, onClose, kind, lib, onPick, onCreate, classFilter, assigned }: {
  open: boolean
  onClose: () => void
  kind: LibraryKind
  lib: Library
  onPick: (id: string) => void
  onCreate: () => void
  classFilter?: ClassId[]
  assigned: Set<string>
}) {
  const [q, setQ] = useState('')
  const [onlyMine, setOnlyMine] = useState(true)
  const [level, setLevel] = useState<number | null>(null)
  const [featFilter, setFeatFilter] = useState<string | null>(null)
  const list = useMemo(() => {
    let all = [...(lib[kind] as Map<string, LibraryRecord>).values()].filter(r => matches(r, q))
    if (kind === 'spell') {
      if (onlyMine && classFilter?.length) all = all.filter(r => (r as Spell).classes.some(k => classFilter.includes(k)))
      if (level !== null) all = all.filter(r => (r as Spell).level === level)
    }
    if (kind === 'feature') all = applyFeatureFilter(all, featFilter)
    return sortRecords(kind, all)
  }, [lib, kind, q, onlyMine, classFilter, level, featFilter])

  return (
    <Sheet open={open} onClose={onClose} title={`Añadir ${KIND_LABEL[kind].one}`}>
      <div className="space-y-3">
        <SearchBox value={q} onChange={setQ} placeholder={`Buscar ${KIND_LABEL[kind].one} (español o inglés)…`} />
        {kind === 'spell' && (
          <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
            {classFilter?.length ? (
              <FilterChip on={onlyMine} onClick={() => setOnlyMine(x => !x)}>
                Solo {classFilter.map(k => CLASS_BY_ID[k].name.es).join('/')}
              </FilterChip>
            ) : null}
            {Array.from({ length: 10 }, (_, i) => (
              <FilterChip key={i} on={level === i} onClick={() => setLevel(level === i ? null : i)}>{i === 0 ? 'Trucos' : `Nv ${i}`}</FilterChip>
            ))}
          </div>
        )}
        {kind === 'feature' && <FeatureFilterChips value={featFilter} onChange={setFeatFilter} />}
        <button className="btn-ghost w-full" onClick={onCreate}><Plus size={18} /> Crear {KIND_LABEL[kind].one} propio (homebrew)</button>
        <ul className="divide-y divide-gold/25">
          {list.map(r => {
            const has = assigned.has(r.id)
            return (
              <li key={r.id}>
                <button className="flex min-h-14 w-full items-center gap-3 py-2 text-left" onClick={() => onPick(r.id)}>
                  <span className="min-w-0 flex-1">
                    <Name n={r.name} className="block truncate font-semibold" />
                    <span className="block truncate text-xs text-ink-soft">{recordSubtitle(kind, r)} · {r.source}</span>
                  </span>
                  {has ? <span className="chip">Asignado</span> : <Plus size={18} className="text-crimson" />}
                </button>
              </li>
            )
          })}
          {list.length === 0 && <li className="py-6 text-center text-sm text-ink-soft">Sin resultados.</li>}
        </ul>
      </div>
    </Sheet>
  )
}

/** Editor de un registro completo (biblioteca o asignación). */
export function RecordEditor<T extends LibraryRecord>({ open, onClose, kind, initial, title, onSave, note }: {
  open: boolean
  onClose: () => void
  kind: LibraryKind
  initial: T | undefined
  title: string
  note?: string
  onSave: (r: T) => void
}) {
  // El borrador se reinicia solo al abrir el editor (no en cada render del padre).
  const [draft, setDraft] = useDraft<T>((initial ?? (BLANK[kind] as T)), open)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const set = setDraft as unknown as (fn: (v: any) => any) => void
  const valid = draft.name.es.trim() !== '' && formulasOk(kind, draft)
  return (
    <Sheet
      open={open}
      onClose={onClose}
      wide
      title={title}
      footer={
        <div className="flex gap-2">
          <button className="btn-ghost flex-1" onClick={onClose}>Cancelar</button>
          <button className="btn-primary flex-1" disabled={!valid} onClick={() => { onSave(draft); onClose() }}>Guardar</button>
        </div>
      }
    >
      {note && <p className="mb-4 rounded-lg border border-gold/50 bg-gold/10 p-3 text-sm">{note}</p>}
      {kind === 'spell' && <SpellForm v={draft as Spell} set={set} />}
      {kind === 'weapon' && <WeaponForm v={draft as Weapon} set={set} />}
      {kind === 'feature' && <FeatureForm v={draft as Feature} set={set} />}
      {kind === 'item' && <ItemForm v={draft as Item} set={set} />}
    </Sheet>
  )
}

function formulasOk(kind: LibraryKind, r: LibraryRecord) {
  if (kind === 'spell') {
    const s = r as Spell
    return (!s.damage || isValidFormula(s.damage.dice)) && (!s.heal || isValidFormula(s.heal.dice)) &&
      (s.scaling.kind !== 'slot' || isValidFormula(s.scaling.perLevel))
  }
  if (kind === 'weapon') {
    const w = r as Weapon
    return isValidFormula(w.damage) && (!w.versatile || isValidFormula(w.versatile))
  }
  return true
}
