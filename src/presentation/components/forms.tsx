import type { ReactNode } from 'react'
import { ABILITY_NAMES, CLASSES, DAMAGE_TYPES, FEATURE_CATEGORIES, FEAT_TYPES, MASTERIES, SCHOOLS } from '../../data/rules2024'
import { WEAPON_CATEGORY_NAMES } from '../../data/weapons'
import { ABILITIES, type Ability, type Edition, type Feature, type FeatureCategory, type Item, type Recovery, type Spell, type SpellScaling, type Weapon, type WeaponCategory, type WeaponMastery } from '../../domain/types'
import { isValidFormula } from '../../domain/dice'
import { Field } from './ui'

type Setter<T> = (fn: (v: T) => T) => void

const num = (v: string) => (v === '' ? 0 : Number(v))

function NameFields({ es, en, onChange }: { es: string; en?: string; onChange: (es: string, en?: string) => void }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Field label="Nombre (español)"><input className="w-full" required value={es} onChange={e => onChange(e.target.value, en)} /></Field>
      <Field label="Nombre original (inglés)"><input className="w-full" value={en ?? ''} onChange={e => onChange(es, e.target.value || undefined)} /></Field>
    </div>
  )
}

function SourceFields({ source, edition, onChange }: { source: string; edition: Edition; onChange: (s: string, e: Edition) => void }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <Field label="Fuente"><input className="w-full" value={source} onChange={e => onChange(e.target.value, edition)} placeholder="PHB 2024, Homebrew…" /></Field>
      <Field label="Edición">
        <select className="w-full" value={edition} onChange={e => onChange(source, e.target.value as Edition)}>
          <option value="2024">D&D 2024 (5.5e)</option>
          <option value="2014">D&D 2014 (5e)</option>
          <option value="homebrew">Homebrew</option>
        </select>
      </Field>
    </div>
  )
}

function Formula({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  const bad = value !== '' && !isValidFormula(value)
  return (
    <Field label={label}>
      <input className={`w-full ${bad ? '!border-crimson' : ''}`} value={value} placeholder={placeholder} onChange={e => onChange(e.target.value)} aria-invalid={bad} />
      {bad && <span className="mt-1 block text-xs text-crimson">Usa el formato 2d6, 1d8+3 o un número.</span>}
    </Field>
  )
}

function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-2">
      <input type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} /> {label}
    </label>
  )
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="space-y-3">
      <legend className="section-title mb-2">{title}</legend>
      {children}
    </fieldset>
  )
}

function AbilitySelect({ value, onChange, empty = 'Ninguna' }: { value?: Ability; onChange: (a?: Ability) => void; empty?: string }) {
  return (
    <select className="w-full" value={value ?? ''} onChange={e => onChange((e.target.value || undefined) as Ability | undefined)}>
      <option value="">{empty}</option>
      {ABILITIES.map(a => <option key={a} value={a}>{ABILITY_NAMES[a].es}</option>)}
    </select>
  )
}

// ---------------- Hechizo ----------------
export function SpellForm({ v, set }: { v: Spell; set: Setter<Spell> }) {
  const p = <K extends keyof Spell>(k: K, val: Spell[K]) => set(s => ({ ...s, [k]: val }))
  const scaleKind = v.scaling.kind
  return (
    <div className="space-y-6">
      <Group title="Datos básicos">
        <NameFields es={v.name.es} en={v.name.en} onChange={(es, en) => p('name', { es, en })} />
        <div className="grid grid-cols-2 gap-3">
          <Field label="Nivel del hechizo">
            <select className="w-full" value={v.level} onChange={e => p('level', Number(e.target.value))}>
              {Array.from({ length: 10 }, (_, i) => <option key={i} value={i}>{i === 0 ? 'Truco' : `Nivel ${i}`}</option>)}
            </select>
          </Field>
          <Field label="Escuela">
            <select className="w-full" value={v.school} onChange={e => p('school', e.target.value as Spell['school'])}>
              {Object.entries(SCHOOLS).map(([k, n]) => <option key={k} value={k}>{n.es}</option>)}
            </select>
          </Field>
        </div>
        <Field label="Clases">
          <div className="flex flex-wrap gap-x-4">
            {CLASSES.map(k => (
              <Check key={k.id} label={k.name.es} checked={v.classes.includes(k.id)}
                onChange={on => p('classes', on ? [...v.classes, k.id] : v.classes.filter(x => x !== k.id))} />
            ))}
          </div>
        </Field>
      </Group>
      <Group title="Lanzamiento">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Tiempo de lanzamiento"><input className="w-full" value={v.castingTime} onChange={e => p('castingTime', e.target.value)} /></Field>
          <Field label="Alcance"><input className="w-full" value={v.range} onChange={e => p('range', e.target.value)} /></Field>
          <Field label="Área"><input className="w-full" value={v.area ?? ''} onChange={e => p('area', e.target.value || undefined)} /></Field>
          <Field label="Duración"><input className="w-full" value={v.duration} onChange={e => p('duration', e.target.value)} /></Field>
        </div>
        <div className="flex flex-wrap gap-x-5">
          <Check label="Concentración" checked={v.concentration} onChange={x => p('concentration', x)} />
          <Check label="Ritual" checked={v.ritual} onChange={x => p('ritual', x)} />
          <Check label="Verbal (V)" checked={v.components.v} onChange={x => p('components', { ...v.components, v: x })} />
          <Check label="Somático (S)" checked={v.components.s} onChange={x => p('components', { ...v.components, s: x })} />
          <Check label="Material (M)" checked={v.components.m} onChange={x => p('components', { ...v.components, m: x })} />
        </div>
        {v.components.m && (
          <div className="grid gap-3 sm:grid-cols-[1fr_120px]">
            <Field label="Materiales"><input className="w-full" value={v.components.material ?? ''} onChange={e => p('components', { ...v.components, material: e.target.value })} /></Field>
            <Field label="Precio (po)"><input type="number" className="w-full" value={v.components.costGp ?? ''} onChange={e => p('components', { ...v.components, costGp: e.target.value ? num(e.target.value) : undefined })} /></Field>
            <Check label="Se consume" checked={!!v.components.consumed} onChange={x => p('components', { ...v.components, consumed: x })} />
          </div>
        )}
      </Group>
      <Group title="Efecto">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Ataque">
            <select className="w-full" value={v.attack ?? ''} onChange={e => p('attack', (e.target.value || undefined) as Spell['attack'])}>
              <option value="">Sin tirada de ataque</option>
              <option value="melee">Cuerpo a cuerpo</option>
              <option value="ranged">A distancia</option>
            </select>
          </Field>
          <Field label="Salvación"><AbilitySelect value={v.save} onChange={a => p('save', a)} empty="Sin salvación" /></Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Formula label="Daño (dados)" value={v.damage?.dice ?? ''} placeholder="8d6" onChange={d => p('damage', d ? { type: v.damage?.type ?? 'fuego', addMod: v.damage?.addMod, dice: d } : undefined)} />
          <Field label="Tipo de daño">
            <input className="w-full" list="damage-types" value={v.damage?.type ?? ''} disabled={!v.damage} onChange={e => v.damage && p('damage', { ...v.damage, type: e.target.value })} />
            <datalist id="damage-types">{DAMAGE_TYPES.map(t => <option key={t} value={t} />)}</datalist>
          </Field>
        </div>
        {v.damage && <Check label="Sumar modificador de lanzamiento al daño" checked={!!v.damage.addMod} onChange={x => p('damage', { ...v.damage!, addMod: x })} />}
        <div className="grid grid-cols-2 gap-3">
          <Formula label="Curación (dados)" value={v.heal?.dice ?? ''} placeholder="2d8" onChange={d => p('heal', d ? { dice: d, addMod: v.heal?.addMod ?? true } : undefined)} />
          <Field label="Al superar la salvación"><input className="w-full" value={v.onSave ?? ''} onChange={e => p('onSave', e.target.value || undefined)} placeholder="Mitad de daño" /></Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Escalado">
            <select className="w-full" value={scaleKind} onChange={e => {
              const k = e.target.value as SpellScaling['kind']
              p('scaling', k === 'slot' ? { kind: 'slot', perLevel: '1d6' } : k === 'cantripSteps' ? { kind: 'cantripSteps', steps: ['1d8', '1d10', '1d12', '2d6'] } : { kind: k } as SpellScaling)
            }}>
              <option value="none">Sin escalado automático</option>
              <option value="slot">Por nivel de ranura</option>
              <option value="cantripDice">Truco: más dados (5/11/17)</option>
              <option value="cantripBeams">Truco: más rayos (5/11/17)</option>
              <option value="cantripSteps">Truco: dado mayor (5/11/17)</option>
            </select>
          </Field>
          {v.scaling.kind === 'slot' && (
            <Formula label="Extra por nivel de ranura" value={v.scaling.perLevel} onChange={d => p('scaling', { kind: 'slot', perLevel: d })} />
          )}
          {v.scaling.kind === 'cantripSteps' && (
            <Field label="Dados por tramo (1/5/11/17)">
              <input className="w-full" value={v.scaling.steps.join(', ')} onChange={e => p('scaling', { kind: 'cantripSteps', steps: e.target.value.split(',').map(x => x.trim()) })} />
            </Field>
          )}
        </div>
      </Group>
      <Group title="Texto">
        <Field label="Descripción"><textarea className="w-full" rows={6} value={v.description} onChange={e => p('description', e.target.value)} /></Field>
        <Field label="A niveles superiores"><textarea className="w-full" rows={2} value={v.higherLevels ?? ''} onChange={e => p('higherLevels', e.target.value || undefined)} /></Field>
        <Field label="Notas"><textarea className="w-full" rows={2} value={v.notes ?? ''} onChange={e => p('notes', e.target.value || undefined)} /></Field>
        <SourceFields source={v.source} edition={v.edition} onChange={(source, edition) => set(s => ({ ...s, source, edition }))} />
      </Group>
    </div>
  )
}

// ---------------- Arma ----------------
export function WeaponForm({ v, set }: { v: Weapon; set: Setter<Weapon> }) {
  const p = <K extends keyof Weapon>(k: K, val: Weapon[K]) => set(s => ({ ...s, [k]: val }))
  return (
    <div className="space-y-6">
      <Group title="Datos básicos">
        <NameFields es={v.name.es} en={v.name.en} onChange={(es, en) => p('name', { es, en })} />
        <div className="grid grid-cols-2 gap-3">
          <Field label="Categoría">
            <select className="w-full" value={v.category} onChange={e => p('category', e.target.value as WeaponCategory)}>
              {Object.entries(WEAPON_CATEGORY_NAMES).map(([k, n]) => <option key={k} value={k}>{n}</option>)}
            </select>
          </Field>
          <Field label="Maestría">
            <select className="w-full" value={v.mastery ?? ''} onChange={e => p('mastery', (e.target.value || undefined) as WeaponMastery | undefined)}>
              <option value="">Ninguna</option>
              {Object.entries(MASTERIES).map(([k, m]) => <option key={k} value={k}>{m.name.es} ({m.name.en})</option>)}
            </select>
          </Field>
        </div>
      </Group>
      <Group title="Daño y alcance">
        <div className="grid grid-cols-2 gap-3">
          <Formula label="Daño base" value={v.damage} onChange={d => p('damage', d)} />
          <Field label="Tipo de daño">
            <input className="w-full" list="damage-types-w" value={v.damageType} onChange={e => p('damageType', e.target.value)} />
            <datalist id="damage-types-w">{DAMAGE_TYPES.map(t => <option key={t} value={t} />)}</datalist>
          </Field>
          <Formula label="Versátil (a dos manos)" value={v.versatile ?? ''} onChange={d => p('versatile', d || undefined)} />
          <Field label="Propiedades (separadas por coma)">
            <input className="w-full" value={v.properties.join(', ')} onChange={e => p('properties', e.target.value.split(',').map(x => x.trim()).filter(Boolean))} />
          </Field>
          <Field label="Alcance normal (pies)"><input type="number" className="w-full" value={v.range?.normal ?? ''} onChange={e => p('range', e.target.value ? { normal: num(e.target.value), long: v.range?.long ?? num(e.target.value) } : undefined)} /></Field>
          <Field label="Alcance largo (pies)"><input type="number" className="w-full" value={v.range?.long ?? ''} disabled={!v.range} onChange={e => v.range && p('range', { ...v.range, long: num(e.target.value) })} /></Field>
        </div>
        <Check label="Alcance (10 pies cuerpo a cuerpo)" checked={!!v.reach} onChange={x => p('reach', x)} />
      </Group>
      <Group title="Otros">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Peso (lb)"><input type="number" step="0.25" className="w-full" value={v.weightLb} onChange={e => p('weightLb', num(e.target.value))} /></Field>
          <Field label="Precio (po)"><input type="number" step="0.01" className="w-full" value={v.priceGp} onChange={e => p('priceGp', num(e.target.value))} /></Field>
        </div>
        <Field label="Descripción / reglas especiales"><textarea className="w-full" rows={4} value={v.description ?? ''} onChange={e => p('description', e.target.value || undefined)} /></Field>
        <SourceFields source={v.source} edition={v.edition} onChange={(source, edition) => set(s => ({ ...s, source, edition }))} />
      </Group>
    </div>
  )
}

// ---------------- Rasgo / dote / invocación ----------------
export const RECOVERY_NAMES: Record<Recovery, string> = {
  none: 'No se gasta', short: 'Descanso corto o largo', long: 'Descanso largo', dawn: 'Al amanecer', manual: 'Manual',
}

export function FeatureForm({ v, set }: { v: Feature; set: Setter<Feature> }) {
  const p = <K extends keyof Feature>(k: K, val: Feature[K]) => set(s => ({ ...s, [k]: val }))
  return (
    <div className="space-y-6">
      <Group title="Datos básicos">
        <NameFields es={v.name.es} en={v.name.en} onChange={(es, en) => p('name', { es, en })} />
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Categoría">
            <select className="w-full" value={v.category} onChange={e => p('category', e.target.value as FeatureCategory)}>
              {Object.entries(FEATURE_CATEGORIES).map(([k, n]) => <option key={k} value={k}>{n}</option>)}
            </select>
          </Field>
          {v.category === 'feat' && (
            <Field label="Tipo de dote">
              <select className="w-full" value={v.featType ?? ''} onChange={e => p('featType', (e.target.value || undefined) as Feature['featType'])}>
                <option value="">Sin especificar</option>
                {Object.entries(FEAT_TYPES).map(([k, n]) => <option key={k} value={k}>{n}</option>)}
              </select>
            </Field>
          )}
          <Field label="Clase / origen"><input className="w-full" value={v.className ?? ''} onChange={e => p('className', e.target.value || undefined)} /></Field>
          <Field label="Subclase"><input className="w-full" value={v.subclass ?? ''} onChange={e => p('subclass', e.target.value || undefined)} /></Field>
          <Field label="Nivel requerido"><input type="number" className="w-full" value={v.levelRequired ?? ''} onChange={e => p('levelRequired', e.target.value ? num(e.target.value) : undefined)} /></Field>
        </div>
        <Field label="Prerrequisitos"><input className="w-full" value={v.prerequisites ?? ''} onChange={e => p('prerequisites', e.target.value || undefined)} /></Field>
      </Group>
      <Group title="Uso">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Activación"><input className="w-full" value={v.activation ?? ''} onChange={e => p('activation', e.target.value || undefined)} placeholder="Acción, Acción adicional…" /></Field>
          <Field label="Alcance"><input className="w-full" value={v.range ?? ''} onChange={e => p('range', e.target.value || undefined)} /></Field>
          <Field label="Duración"><input className="w-full" value={v.duration ?? ''} onChange={e => p('duration', e.target.value || undefined)} /></Field>
          <Field label="Salvación"><input className="w-full" value={v.save ?? ''} onChange={e => p('save', e.target.value || undefined)} /></Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Usos máximos">
            <select className="w-full" value={v.usesFormula ?? (v.counter ? 'counter' : 'fixed')} onChange={e => {
              const val = e.target.value
              set(s => ({ ...s, usesFormula: val === 'fixed' || val === 'counter' ? undefined : val as Feature['usesFormula'], counter: val === 'counter' }))
            }}>
              <option value="fixed">Número fijo</option>
              <option value="prof">Bono de competencia</option>
              {ABILITIES.map(a => <option key={a} value={a}>Mod. de {ABILITY_NAMES[a].es}</option>)}
              <option value="counter">Contador sin máximo</option>
            </select>
          </Field>
          {!v.usesFormula && !v.counter && (
            <Field label="Número de usos"><input type="number" min={0} className="w-full" value={v.usesMax ?? ''} onChange={e => p('usesMax', e.target.value ? num(e.target.value) : undefined)} /></Field>
          )}
          <Field label="Recuperación">
            <select className="w-full" value={v.recovery ?? 'none'} onChange={e => p('recovery', e.target.value as Recovery)}>
              {Object.entries(RECOVERY_NAMES).map(([k, n]) => <option key={k} value={k}>{n}</option>)}
            </select>
          </Field>
        </div>
      </Group>
      <Group title="Texto">
        <Field label="Descripción"><textarea className="w-full" rows={6} value={v.description} onChange={e => p('description', e.target.value)} /></Field>
        <SourceFields source={v.source} edition={v.edition} onChange={(source, edition) => set(s => ({ ...s, source, edition }))} />
      </Group>
    </div>
  )
}

// ---------------- Objeto ----------------
export function ItemForm({ v, set }: { v: Item; set: Setter<Item> }) {
  const p = <K extends keyof Item>(k: K, val: Item[K]) => set(s => ({ ...s, [k]: val }))
  return (
    <div className="space-y-6">
      <Group title="Datos básicos">
        <NameFields es={v.name.es} en={v.name.en} onChange={(es, en) => p('name', { es, en })} />
        <div className="grid grid-cols-2 gap-3">
          <Field label="Categoría"><input className="w-full" value={v.category} onChange={e => p('category', e.target.value)} /></Field>
          <Field label="Cargas"><input type="number" min={0} className="w-full" value={v.charges ?? ''} onChange={e => p('charges', e.target.value ? num(e.target.value) : undefined)} /></Field>
          <Field label="Peso (lb)"><input type="number" step="0.25" className="w-full" value={v.weightLb} onChange={e => p('weightLb', num(e.target.value))} /></Field>
          <Field label="Precio (po)"><input type="number" step="0.01" className="w-full" value={v.priceGp} onChange={e => p('priceGp', num(e.target.value))} /></Field>
        </div>
        <Check label="Requiere sintonización" checked={!!v.attunement} onChange={x => p('attunement', x)} />
      </Group>
      <Group title="Texto">
        <Field label="Descripción"><textarea className="w-full" rows={5} value={v.description ?? ''} onChange={e => p('description', e.target.value || undefined)} /></Field>
        <SourceFields source={v.source} edition={v.edition} onChange={(source, edition) => set(s => ({ ...s, source, edition }))} />
      </Group>
    </div>
  )
}
