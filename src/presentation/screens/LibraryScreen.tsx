import { useMemo, useState } from 'react'
import { Copy, Pencil, Plus, Trash2 } from 'lucide-react'
import { deleteLibraryRecord, saveLibraryRecord, useLibrary } from '../../application/library'
import { notify } from '../../application/toast'
import { ABILITY_NAMES, CLASS_BY_ID, FEATURE_CATEGORIES, FEAT_TYPES, MASTERIES, SCHOOLS } from '../../data/rules2024'
import { WEAPON_CATEGORY_NAMES } from '../../data/weapons'
import type { Feature, Item, LibraryKind, LibraryRecord, Spell, Weapon } from '../../domain/types'
import { Confirm, FilterChip, KV, Name, Prose, SearchBox, Sheet } from '../components/ui'
import { FeatureFilterChips, KIND_LABEL, RecordEditor, applyFeatureFilter, matches, recordSubtitle, sortRecords } from '../components/library-ui'
import { TopBar } from './CharacterList'
import { useCharacters } from '../../application/characters'

const KINDS: LibraryKind[] = ['spell', 'weapon', 'feature', 'item']

export function LibraryScreen() {
  const lib = useLibrary()
  const chars = useCharacters()
  const [kind, setKind] = useState<LibraryKind>('spell')
  const [q, setQ] = useState('')
  const [onlyCustom, setOnlyCustom] = useState(false)
  const [level, setLevel] = useState<number | null>(null)
  const [featFilter, setFeatFilter] = useState<string | null>(null)
  const [detail, setDetail] = useState<LibraryRecord | null>(null)
  const [editing, setEditing] = useState<{ record?: LibraryRecord } | null>(null)
  const [toDelete, setToDelete] = useState<LibraryRecord | null>(null)

  const list = useMemo(() => {
    let all = [...(lib[kind] as Map<string, LibraryRecord>).values()].filter(r => matches(r, q))
    if (onlyCustom) all = all.filter(r => lib.custom.has(r.id))
    if (kind === 'spell' && level !== null) all = all.filter(r => (r as Spell).level === level)
    if (kind === 'feature') all = applyFeatureFilter(all, featFilter)
    return sortRecords(kind, all)
  }, [lib, kind, q, onlyCustom, level, featFilter])

  const usage = (id: string) => (chars ?? []).filter(c =>
    [...c.spells, ...c.weapons, ...c.features, ...c.items].some(a => a.libraryId === id)).length

  return (
    <div className="parchment-texture min-h-dvh">
      <TopBar title="Biblioteca" back="/" />
      <main className="mx-auto max-w-3xl space-y-3 px-4 pb-28 pt-4">
        <div className="grid grid-cols-4 rounded-lg border border-gold/60 bg-white/40 p-0.5 text-sm" role="tablist">
          {KINDS.map(k => (
            <button key={k} role="tab" aria-selected={kind === k} onClick={() => { setKind(k); setLevel(null) }}
              className={`min-h-10 rounded-md px-1 font-medium ${kind === k ? 'bg-charcoal text-parchment' : 'text-ink-soft'}`}>
              {KIND_LABEL[k].many.split(' ')[0]}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <div className="flex-1"><SearchBox value={q} onChange={setQ} placeholder={`Buscar en ${KIND_LABEL[kind].many.toLowerCase()}…`} /></div>
          <button className="btn-primary px-3" onClick={() => setEditing({})} aria-label={`Crear ${KIND_LABEL[kind].one}`}><Plus size={20} /><span className="hidden sm:inline">Crear</span></button>
        </div>
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
          <FilterChip on={onlyCustom} onClick={() => setOnlyCustom(x => !x)}>Solo propios / homebrew</FilterChip>
          {kind === 'spell' && Array.from({ length: 10 }, (_, i) => (
            <FilterChip key={i} on={level === i} onClick={() => setLevel(level === i ? null : i)}>{i === 0 ? 'Trucos' : `Nv ${i}`}</FilterChip>
          ))}
        </div>
        {kind === 'feature' && <FeatureFilterChips value={featFilter} onChange={setFeatFilter} />}
        <p className="text-xs text-ink-soft">{list.length} registros · El catálogo base es de solo lectura; duplícalo para crear tu versión.</p>
        <ul className="card divide-y divide-gold/25">
          {list.map(r => (
            <li key={r.id}>
              <button className="flex min-h-14 w-full items-center gap-2 px-3 py-2 text-left" onClick={() => setDetail(r)}>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5">
                    <Name n={r.name} className="truncate font-semibold" />
                    {lib.custom.has(r.id) && <span className="rounded bg-crimson/10 px-1 text-[10px] font-bold text-crimson">PROPIO</span>}
                  </span>
                  <span className="block truncate text-xs text-ink-soft">{recordSubtitle(kind, r)} · {r.source}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </main>

      {detail && (
        <Sheet open onClose={() => setDetail(null)} title={<Name n={detail.name} />}>
          <RecordView kind={kind} r={detail} />
          <p className="mt-4 text-xs text-ink-soft">Asignado a {usage(detail.id)} personaje(s).</p>
          <div className="mt-4 flex flex-wrap gap-2 border-t border-gold/30 pt-4">
            {lib.custom.has(detail.id) ? (
              <>
                <button className="btn-ghost" onClick={() => setEditing({ record: detail })}><Pencil size={16} />Editar</button>
                <button className="btn-ghost text-crimson" onClick={() => setToDelete(detail)}><Trash2 size={16} />Eliminar</button>
              </>
            ) : (
              <button className="btn-ghost" onClick={() => setEditing({ record: { ...detail, id: '', name: { ...detail.name, es: `${detail.name.es} (variante)` }, source: 'Homebrew', edition: 'homebrew' } })}>
                <Copy size={16} />Duplicar como homebrew
              </button>
            )}
          </div>
        </Sheet>
      )}

      <RecordEditor<LibraryRecord>
        open={!!editing}
        onClose={() => setEditing(null)}
        kind={kind}
        initial={editing?.record}
        title={editing?.record?.id ? `Editar ${KIND_LABEL[kind].one}` : `Nuevo ${KIND_LABEL[kind].one}`}
        note={editing?.record?.id ? 'Los personajes que lo usan verán el cambio, salvo en los campos que hayan personalizado.' : undefined}
        onSave={async r => {
          const id = await saveLibraryRecord(kind, r)
          notify('Guardado en la biblioteca')
          if (detail) setDetail({ ...r, id })
        }}
      />
      <Confirm open={!!toDelete} title="Eliminar de la biblioteca"
        text={toDelete && usage(toDelete.id) > 0
          ? `${toDelete.name.es} está asignado a ${usage(toDelete.id)} personaje(s). Esos personajes conservarán solo sus ajustes propios. ¿Eliminar igualmente?`
          : `¿Eliminar ${toDelete?.name.es} de la biblioteca?`}
        onClose={() => setToDelete(null)}
        onConfirm={async () => { if (toDelete) { await deleteLibraryRecord(toDelete.id); setDetail(null); notify('Eliminado') } }} />
    </div>
  )
}

export function RecordView({ kind, r }: { kind: LibraryKind; r: LibraryRecord }) {
  if (kind === 'spell') {
    const s = r as Spell
    const comps = [s.components.v && 'V', s.components.s && 'S', s.components.m && 'M'].filter(Boolean).join(', ')
    return (
      <>
        <p className="mb-3 text-sm italic text-ink-soft">{s.level === 0 ? 'Truco' : `Nivel ${s.level}`} de {SCHOOLS[s.school].es.toLowerCase()}{s.ritual ? ' (ritual)' : ''}</p>
        <dl className="mb-4">
          <KV k="Lanzamiento" v={s.castingTime} />
          <KV k="Alcance" v={s.range} />
          <KV k="Área" v={s.area} />
          <KV k="Componentes" v={`${comps}${s.components.material ? ` (${s.components.material})` : ''}`} />
          <KV k="Duración" v={s.duration} />
          <KV k="Ataque / salvación" v={s.attack ? `Ataque de conjuro ${s.attack === 'melee' ? 'cuerpo a cuerpo' : 'a distancia'}` : s.save ? `Salvación de ${ABILITY_NAMES[s.save].es}` : undefined} />
          <KV k="Daño" v={s.damage ? `${s.damage.dice} ${s.damage.type}` : undefined} />
          <KV k="Clases" v={s.classes.map(k => CLASS_BY_ID[k]?.name.es).join(', ')} />
          <KV k="Fuente" v={`${s.source} · ${s.edition}`} />
        </dl>
        <Prose text={s.description} />
        {s.higherLevels && <div className="mt-3"><p className="font-semibold">A niveles superiores</p><Prose text={s.higherLevels} /></div>}
      </>
    )
  }
  if (kind === 'weapon') {
    const w = r as Weapon
    return (
      <>
        <dl className="mb-4">
          <KV k="Categoría" v={WEAPON_CATEGORY_NAMES[w.category]} />
          <KV k="Daño" v={`${w.damage} ${w.damageType}${w.versatile ? ` (versátil ${w.versatile})` : ''}`} />
          <KV k="Propiedades" v={w.properties.join(', ') || '—'} />
          <KV k="Maestría" v={w.mastery ? `${MASTERIES[w.mastery].name.es} (${MASTERIES[w.mastery].name.en})` : undefined} />
          <KV k="Peso / precio" v={`${w.weightLb} lb · ${w.priceGp} po`} />
          <KV k="Fuente" v={`${w.source} · ${w.edition}`} />
        </dl>
        {w.mastery && <p className="text-sm">{MASTERIES[w.mastery].text}</p>}
        <Prose text={w.description} />
      </>
    )
  }
  if (kind === 'feature') {
    const f = r as Feature
    return (
      <>
        <dl className="mb-4">
          <KV k="Categoría" v={FEATURE_CATEGORIES[f.category]} />
          <KV k="Tipo de dote" v={f.featType && FEAT_TYPES[f.featType]} />
          <KV k="Clase / origen" v={f.className} />
          <KV k="Subclase" v={f.subclass} />
          <KV k="Nivel" v={f.levelRequired} />
          <KV k="Prerrequisitos" v={f.prerequisites} />
          <KV k="Activación" v={f.activation} />
          <KV k="Fuente" v={`${f.source} · ${f.edition}`} />
        </dl>
        <Prose text={f.description} />
      </>
    )
  }
  const i = r as Item
  return (
    <>
      <dl className="mb-4">
        <KV k="Categoría" v={i.category} />
        <KV k="Peso / precio" v={`${i.weightLb} lb · ${i.priceGp} po`} />
        <KV k="Cargas" v={i.charges} />
        <KV k="Fuente" v={`${i.source} · ${i.edition}`} />
      </dl>
      <Prose text={i.description} />
    </>
  )
}
