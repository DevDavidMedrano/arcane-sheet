import { useMemo, useState } from 'react'
import { Pencil, Plus, ScrollText, Trash2 } from 'lucide-react'
import { useSheet } from '../../context'
import { diffOverride, resolveFeature, saveLibraryRecord } from '../../../application/library'
import { FEATURE_CATEGORIES, FEAT_TYPES } from '../../../data/rules2024'
import { featureMaxUses } from '../../../domain/rules'
import type { CharacterFeature, Feature, FeatureCategory } from '../../../domain/types'
import { uid } from '../../../domain/factory'
import { notify } from '../../../application/toast'
import { Confirm, Empty, FilterChip, KV, Name, Pips, Prose, SearchBox, Sheet, Stepper } from '../../components/ui'
import { LibraryPicker, RecordEditor, matches } from '../../components/library-ui'
import { RECOVERY_NAMES } from '../../components/forms'
import { HouseAbilityPanel } from '../../components/HouseAbility'

const ORDER: FeatureCategory[] = ['classFeature', 'subclassFeature', 'invocation', 'feat', 'species', 'background', 'other']

export function FeaturesTab() {
  const { c, lib, update } = useSheet()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState<FeatureCategory | null>(null)
  const [picker, setPicker] = useState(false)
  const [creating, setCreating] = useState(false)
  const [detail, setDetail] = useState<string | null>(null)

  const rows = useMemo(() => c.features.map(cf => ({ cf, f: resolveFeature(lib, cf) })), [c.features, lib])
  const cats = ORDER.filter(k => rows.some(r => r.f.category === k))
  const shown = rows.filter(r => matches(r.f, q) && (!cat || r.f.category === cat))
  const current = rows.find(r => r.cf.uid === detail)
  const add = (libraryId?: string, override: Partial<Feature> = {}) =>
    update(x => ({ ...x, features: [...x.features, { uid: uid(), libraryId, override, used: 0 }] }))

  return (
    <div className="space-y-4">
      <HouseAbilityPanel />
      <div className="flex gap-2">
        <div className="flex-1"><SearchBox value={q} onChange={setQ} placeholder="Buscar rasgo, dote o invocación…" /></div>
        <button className="btn-primary px-3" onClick={() => setPicker(true)} aria-label="Añadir rasgo"><Plus size={20} /><span className="hidden sm:inline">Añadir</span></button>
      </div>
      {cats.length > 1 && (
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
          {cats.map(k => <FilterChip key={k} on={cat === k} onClick={() => setCat(cat === k ? null : k)}>{FEATURE_CATEGORIES[k]}</FilterChip>)}
        </div>
      )}

      {rows.length === 0 && (
        <Empty icon={<ScrollText size={36} />} title="Sin rasgos" text="Añade rasgos de clase, dotes, invocaciones o crea habilidades homebrew."
          action={<button className="btn-primary" onClick={() => setPicker(true)}><Plus size={18} />Añadir</button>} />
      )}

      {ORDER.map(k => {
        const list = shown.filter(r => r.f.category === k)
        if (!list.length) return null
        return (
          <section key={k}>
            <h2 className="section-title mb-1">{FEATURE_CATEGORIES[k]}</h2>
            <ul className="card divide-y divide-gold/25">
              {list.map(({ cf, f }) => <FeatureRow key={cf.uid} cf={cf} f={f} onOpen={() => setDetail(cf.uid)} />)}
            </ul>
          </section>
        )
      })}

      <LibraryPicker open={picker} onClose={() => setPicker(false)} kind="feature" lib={lib}
        assigned={new Set(c.features.map(f => f.libraryId).filter(Boolean) as string[])}
        onPick={id => { add(id); notify(`Añadido: ${lib.feature.get(id)?.name.es}`) }}
        onCreate={() => { setPicker(false); setCreating(true) }} />
      <RecordEditor<Feature> open={creating} onClose={() => setCreating(false)} kind="feature" initial={undefined} title="Nueva habilidad propia (homebrew)"
        note="Se guardará solo en este personaje." onSave={f => add(undefined, f)} />
      {current && <FeatureDetail cf={current.cf} f={current.f} onClose={() => setDetail(null)} />}
    </div>
  )
}

function UsesControl({ cf, f }: { cf: CharacterFeature; f: Feature }) {
  const { c, update } = useSheet()
  const max = featureMaxUses(c, f)
  const set = (used: number) => update(x => ({ ...x, features: x.features.map(y => y.uid === cf.uid ? { ...y, used } : y) }), { silent: true })
  if (f.counter) return <Stepper size="sm" value={cf.used} min={0} onChange={set} label={`contador de ${f.name.es}`} />
  if (!max) return null
  return <Pips max={max} used={Math.min(cf.used, max)} onChange={set} label={`Usos de ${f.name.es}`} color="gold" />
}

function FeatureRow({ cf, f, onOpen }: { cf: CharacterFeature; f: Feature; onOpen: () => void }) {
  const { c } = useSheet()
  const max = featureMaxUses(c, f)
  return (
    <li className="py-2 pl-3 pr-2">
      <button className="w-full text-left" onClick={onOpen}>
        <span className="flex items-center gap-1.5">
          <Name n={f.name} className="truncate font-semibold" />
          {f.edition === 'homebrew' && <span className="rounded bg-crimson/10 px-1 text-[10px] font-bold text-crimson">HB</span>}
        </span>
        <span className="line-clamp-2 text-xs text-ink-soft">
          {[f.activation, max ? `${Math.max(0, max - cf.used)}/${max} usos` : f.counter ? `Contador: ${cf.used}` : '', f.recovery && f.recovery !== 'none' ? RECOVERY_NAMES[f.recovery] : ''].filter(Boolean).join(' · ') || f.description}
        </span>
      </button>
      {(max || f.counter) ? <div className="mt-1"><UsesControl cf={cf} f={f} /></div> : null}
    </li>
  )
}

function FeatureDetail({ cf, f, onClose }: { cf: CharacterFeature; f: Feature; onClose: () => void }) {
  const { c, lib, update } = useSheet()
  const [edit, setEdit] = useState(false)
  const [remove, setRemove] = useState(false)
  const base = cf.libraryId ? lib.feature.get(cf.libraryId) : undefined
  const max = featureMaxUses(c, f)
  return (
    <Sheet open onClose={onClose} title={<Name n={f.name} />}>
      <p className="mb-3 text-sm italic text-ink-soft">{[f.featType ? FEAT_TYPES[f.featType] : FEATURE_CATEGORIES[f.category], f.className, f.subclass].filter(Boolean).join(' · ')}</p>
      {(max || f.counter) ? (
        <div className="mb-4 flex items-center justify-between rounded-lg border border-gold/50 bg-white/50 p-3">
          <span className="text-sm font-semibold">{f.counter ? 'Contador' : `Usos (${Math.max(0, (max ?? 0) - cf.used)}/${max})`}</span>
          <UsesControl cf={cf} f={f} />
        </div>
      ) : null}
      <dl className="mb-4">
        <KV k="Nivel requerido" v={f.levelRequired} />
        <KV k="Prerrequisitos" v={f.prerequisites} />
        <KV k="Activación" v={f.activation} />
        <KV k="Alcance" v={f.range} />
        <KV k="Duración" v={f.duration} />
        <KV k="Salvación" v={f.save} />
        <KV k="Recuperación" v={f.recovery && f.recovery !== 'none' ? RECOVERY_NAMES[f.recovery] : undefined} />
        <KV k="Fuente" v={`${f.source} · ${f.edition === 'homebrew' ? 'Homebrew' : `D&D ${f.edition}`}`} />
      </dl>
      <Prose text={f.description} />
      <div className="mt-5 flex flex-wrap gap-2 border-t border-gold/30 pt-4">
        <button className="btn-ghost" onClick={() => setEdit(true)}><Pencil size={16} />Editar para {c.name.split(' ')[0]}</button>
        {!cf.libraryId && (
          <button className="btn-ghost" onClick={async () => {
            const id = await saveLibraryRecord('feature', { ...f, id: '' })
            update(x => ({ ...x, features: x.features.map(y => y.uid === cf.uid ? { ...y, libraryId: id, override: {} } : y) }))
            notify('Guardado en la biblioteca')
          }}>Guardar en biblioteca</button>
        )}
        <button className="btn-ghost text-crimson" onClick={() => setRemove(true)}><Trash2 size={16} />Quitar</button>
      </div>
      <RecordEditor<Feature> open={edit} onClose={() => setEdit(false)} kind="feature" initial={f} title="Editar rasgo"
        note={cf.libraryId ? `Los cambios solo afectan a ${c.name}.` : undefined}
        onSave={edited => update(x => ({ ...x, features: x.features.map(y => y.uid === cf.uid ? { ...y, override: diffOverride(base, edited) } : y) }))} />
      <Confirm open={remove} title="Quitar rasgo" text={`¿Quitar ${f.name.es} de ${c.name}?`} confirmText="Quitar" onClose={() => setRemove(false)}
        onConfirm={() => { update(x => ({ ...x, features: x.features.filter(y => y.uid !== cf.uid) })); onClose() }} />
    </Sheet>
  )
}
