import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ImagePlus, Plus, Trash2, Wand2 } from 'lucide-react'
import { saveCharacter, useCharacter } from '../../application/characters'
import { ABILITY_NAMES, ALIGNMENTS, BACKGROUNDS, CLASSES, CLASS_BY_ID, SKILLS, SPECIES, findLineage, findSpecies } from '../../data/rules2024'
import { abilityMod, fmtMod, proficiencyBonus, recalcSlots, totalLevel, CASTER_INFO } from '../../domain/rules'
import { ABILITIES, type Ability, type Character, type CharacterClass, type ClassId, type Edition, type ProficiencyLevel } from '../../domain/types'
import { notify } from '../../application/toast'
import { Field, Stepper, useDraft, Empty } from '../components/ui'
import { Portrait } from '../components/Portrait'
import { TopBar } from './CharacterList'

export function CharacterEditor() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const isNew = params.get('nuevo') === '1'
  const c = useCharacter(id)
  if (c === undefined) return <div className="parchment-texture min-h-dvh" />
  if (!c) return <div className="parchment-texture min-h-dvh"><Empty title="Personaje no encontrado" /></div>
  return <EditorForm initial={c} isNew={isNew} />
}

function EditorForm({ initial, isNew }: { initial: Character; isNew: boolean }) {
  const nav = useNavigate()
  const [c, setC] = useDraft<Character>(initial, initial.id)
  const p = <K extends keyof Character>(k: K, v: Character[K]) => setC(x => ({ ...x, [k]: v }))
  const lvl = totalLevel(c)
  const back = `/p/${c.id}/resumen`

  const save = async () => {
    let next = c
    if (!next.name.trim()) return notify('El personaje necesita un nombre', { tone: 'error' })
    // Primera clase define las salvaciones si aún no se eligieron.
    if (next.saveProficiencies.length === 0 && next.classes[0]?.classId !== 'custom' && next.classes[0]) {
      next = { ...next, saveProficiencies: CLASS_BY_ID[next.classes[0].classId as ClassId].saves }
    }
    if (next.hp.current > next.hp.max) next = { ...next, hp: { ...next.hp, current: next.hp.max } }
    if (isNew) next = { ...next, hp: { ...next.hp, current: next.hp.max } }
    await saveCharacter(next)
    nav(back)
  }

  return (
    <div className="parchment-texture min-h-dvh">
      <TopBar title={isNew ? 'Nuevo personaje' : `Editar · ${initial.name}`} back={back} />
      <form className="mx-auto max-w-3xl space-y-6 px-4 pb-32 pt-5" onSubmit={e => { e.preventDefault(); save() }}>
        <Identity c={c} p={p} />
        <Classes c={c} setC={setC} />
        <AbilitiesEdit c={c} p={p} />
        <Proficiencies c={c} p={p} setC={setC} lvl={lvl} />
        <Combat c={c} p={p} setC={setC} />
        <Slots c={c} p={p} setC={setC} />
        <div className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-gold/40 bg-parchment-dark/95 backdrop-blur">
          <div className="mx-auto flex max-w-3xl gap-2 px-4 py-3">
            <button type="button" className="btn-ghost flex-1" onClick={() => nav(back)}>Cancelar</button>
            <button className="btn-primary flex-1">Guardar personaje</button>
          </div>
        </div>
      </form>
    </div>
  )
}

type P = <K extends keyof Character>(k: K, v: Character[K]) => void
type SetC = (fn: (c: Character) => Character) => void

function Section({ title, children, right }: { title: string; children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <section className="card space-y-3 p-4">
      <div className="flex items-center justify-between gap-2"><h2 className="section-title">{title}</h2>{right}</div>
      {children}
    </section>
  )
}

/** Reduce la imagen a 256 px para no inflar la base de datos local. */
async function toThumb(file: File): Promise<string> {
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url })
    const size = 256
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = size
    const ctx = canvas.getContext('2d')!
    const s = Math.min(img.width, img.height)
    ctx.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, size, size)
    return canvas.toDataURL('image/jpeg', 0.85)
  } finally {
    URL.revokeObjectURL(url)
  }
}

function Identity({ c, p }: { c: Character; p: P }) {
  return (
    <Section title="Identidad">
      <div className="flex items-center gap-4">
        <Portrait c={c} size={72} />
        <div className="flex flex-wrap gap-2">
          <label className="btn-ghost cursor-pointer">
            <ImagePlus size={18} />Foto
            <input type="file" accept="image/*" className="sr-only" onChange={async e => {
              const f = e.target.files?.[0]
              if (f) p('portrait', await toThumb(f))
            }} />
          </label>
          {c.portrait && <button type="button" className="btn-ghost" onClick={() => p('portrait', undefined)}>Quitar</button>}
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Nombre del personaje"><input className="w-full" required value={c.name} onChange={e => p('name', e.target.value)} /></Field>
        <Field label="Jugador"><input className="w-full" value={c.player ?? ''} onChange={e => p('player', e.target.value)} /></Field>
        <Field label="Campaña"><input className="w-full" value={c.campaign ?? ''} onChange={e => p('campaign', e.target.value)} /></Field>
        <Field label="Reglas">
          <select className="w-full" value={c.edition} onChange={e => p('edition', e.target.value as Edition)}>
            <option value="2024">D&D 2024 (5.5e)</option>
            <option value="2014">D&D 2014 (5e)</option>
            <option value="homebrew">Homebrew</option>
          </select>
        </Field>
        <Field label="Especie">
          <input className="w-full" list="species-list" value={c.species} onChange={e => {
            const v = e.target.value
            p('species', v)
            // La subraza elegida de la lista ya no aplica si cambia la especie.
            if (c.lineage && findSpecies(c.species)?.lineages?.some(l => l.name.es === c.lineage)) p('lineage', undefined)
          }} />
          <datalist id="species-list">{SPECIES.map(s => <option key={s.name.es} value={s.name.es}>{s.name.en}</option>)}</datalist>
        </Field>
        <LineageField c={c} p={p} />
        <Field label="Trasfondo">
          <input className="w-full" list="bg-list" value={c.background} onChange={e => p('background', e.target.value)} />
          <datalist id="bg-list">{BACKGROUNDS.map(s => <option key={s.name.es} value={s.name.es}>{s.name.en}</option>)}</datalist>
        </Field>
        <Field label="Alineamiento">
          <input className="w-full" list="align-list" value={c.alignment ?? ''} onChange={e => p('alignment', e.target.value)} />
          <datalist id="align-list">{ALIGNMENTS.map(a => <option key={a} value={a} />)}</datalist>
        </Field>
        <Field label="Experiencia (PX)"><input type="number" min={0} className="w-full" value={c.xp} onChange={e => p('xp', Number(e.target.value) || 0)} /></Field>
      </div>
      <Field label="Idiomas"><input className="w-full" value={c.languages} onChange={e => p('languages', e.target.value)} /></Field>
      <SpeciesHint c={c} />
    </Section>
  )
}

/** Subraza 2024: lista de la especie elegida, o texto libre para especies homebrew. */
function LineageField({ c, p }: { c: Character; p: P }) {
  const s = findSpecies(c.species)
  if (s && !s.lineages) return null
  const label = s?.lineageLabel ?? 'Subraza / linaje'
  if (s?.lineages) {
    const known = !c.lineage || s.lineages.some(l => l.name.es === c.lineage)
    return (
      <Field label={label}>
        <select className="w-full" value={known ? c.lineage ?? '' : '__other'} onChange={e => p('lineage', e.target.value === '__other' ? c.lineage || ' ' : e.target.value || undefined)}>
          <option value="">Elegir…</option>
          {s.lineages.map(l => <option key={l.name.es} value={l.name.es}>{l.name.es}{l.name.en ? ` (${l.name.en})` : ''}</option>)}
          <option value="__other">Otra (homebrew)…</option>
        </select>
        {!known && <input className="mt-2 w-full" value={c.lineage?.trim() ?? ''} onChange={e => p('lineage', e.target.value || undefined)} placeholder="Nombre de la subraza" />}
      </Field>
    )
  }
  return (
    <Field label={label}>
      <input className="w-full" value={c.lineage ?? ''} onChange={e => p('lineage', e.target.value || undefined)} placeholder="Opcional" />
    </Field>
  )
}

function SpeciesHint({ c }: { c: Character }) {
  const s = findSpecies(c.species)
  if (!s) return null
  const l = findLineage(c.species, c.lineage)
  return (
    <div className="space-y-1 rounded-lg bg-gold/10 p-3 text-sm">
      <p><b>{s.name.es} ({s.name.en})</b> · {s.size} · {l?.speed ?? s.speed} pies. {s.traits}</p>
      {l && <p><b>{s.lineageLabel}: {l.name.es}{l.name.en ? ` (${l.name.en})` : ''}</b>. {l.traits}</p>}
    </div>
  )
}

function Classes({ c, setC }: { c: Character; setC: SetC }) {
  const set = (i: number, k: Partial<CharacterClass>) => setC(x => ({ ...x, classes: x.classes.map((y, j) => (j === i ? { ...y, ...k } : y)) }))
  return (
    <Section
      title={`Clases · nivel ${totalLevel(c)}`}
      right={<button type="button" className="btn-ghost min-h-9 px-3 text-sm" onClick={() => setC(x => ({ ...x, classes: [...x.classes, { classId: 'wizard', level: 1 }] }))}><Plus size={16} />Multiclase</button>}
    >
      {c.classes.map((k, i) => {
        const info = k.classId !== 'custom' ? CLASS_BY_ID[k.classId] : undefined
        return (
          <div key={i} className="space-y-3 rounded-lg border border-gold/40 bg-white/40 p-3">
            <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
              <Field label="Clase">
                <select className="w-full" value={k.classId} onChange={e => set(i, { classId: e.target.value as ClassId | 'custom', subclass: undefined })}>
                  {CLASSES.map(x => <option key={x.id} value={x.id}>{x.name.es} ({x.name.en})</option>)}
                  <option value="custom">Personalizada…</option>
                </select>
              </Field>
              {k.classId === 'custom' ? (
                <Field label="Nombre de la clase"><input className="w-full" value={k.customName ?? ''} onChange={e => set(i, { customName: e.target.value })} /></Field>
              ) : (
                <Field label="Subclase">
                  <input className="w-full" list={`sub-${i}`} value={k.subclass ?? ''} onChange={e => set(i, { subclass: e.target.value || undefined })} placeholder={k.level < 3 ? 'Desde nivel 3' : ''} />
                  <datalist id={`sub-${i}`}>{info?.subclasses.map(s => <option key={s.es} value={s.es}>{s.en}</option>)}</datalist>
                </Field>
              )}
              <div><span className="label">Nivel</span><Stepper value={k.level} min={1} max={20} onChange={v => set(i, { level: v })} label={`nivel de ${info?.name.es ?? 'clase'}`} /></div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-soft">
              <span>{info ? `Dado de golpe d${info.hitDie} · Salvaciones ${info.saves.map(a => ABILITY_NAMES[a].short).join(', ')} · Atributo principal ${info.primary}${CASTER_INFO[info.id].ability ? ` · Lanza con ${ABILITY_NAMES[CASTER_INFO[info.id].ability!].short}` : ''}` : 'Clase homebrew: ajusta ranuras manualmente.'}</span>
              <span className="flex items-center gap-2">
                {(k.classId === 'fighter' || k.classId === 'rogue') && (
                  <label className="flex items-center gap-1.5"><input type="checkbox" checked={!!k.thirdCaster} onChange={e => set(i, { thirdCaster: e.target.checked })} />Subclase lanzadora (1/3)</label>
                )}
                {c.classes.length > 1 && (
                  <button type="button" className="btn-icon text-crimson" aria-label="Quitar clase" onClick={() => setC(x => ({ ...x, classes: x.classes.filter((_, j) => j !== i) }))}><Trash2 size={16} /></button>
                )}
              </span>
            </div>
          </div>
        )
      })}
    </Section>
  )
}

function AbilitiesEdit({ c, p }: { c: Character; p: P }) {
  return (
    <Section title="Puntuaciones de característica">
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
        {ABILITIES.map(a => (
          <label key={a} className="flex flex-col items-center rounded-lg border border-gold/40 bg-white/40 p-2">
            <span className="text-xs font-bold tracking-widest text-crimson">{ABILITY_NAMES[a].short}</span>
            <input type="number" min={1} max={30} className="my-1 w-full text-center font-serif text-xl font-bold" value={c.abilities[a]}
              onChange={e => p('abilities', { ...c.abilities, [a]: Math.max(1, Math.min(30, Number(e.target.value) || 1)) })} aria-label={ABILITY_NAMES[a].es} />
            <span className="text-sm font-semibold">{fmtMod(abilityMod(c.abilities[a]))}</span>
          </label>
        ))}
      </div>
      <p className="text-xs text-ink-soft">Incluye los aumentos del trasfondo (2024: +2/+1 o +1/+1/+1) y de dotes.</p>
    </Section>
  )
}

function Proficiencies({ c, p, setC, lvl }: { c: Character; p: P; setC: SetC; lvl: number }) {
  const bg = BACKGROUNDS.find(b => b.name.es.toLowerCase() === c.background.trim().toLowerCase())
  const first = c.classes[0]
  const PB = proficiencyBonus(lvl)
  const toggleSave = (a: Ability) => p('saveProficiencies', c.saveProficiencies.includes(a) ? c.saveProficiencies.filter(x => x !== a) : [...c.saveProficiencies, a])
  return (
    <Section title={`Competencias · bono ${fmtMod(PB)}`}>
      <div>
        <div className="mb-1 flex items-center justify-between">
          <span className="label">Tiradas de salvación</span>
          {first && first.classId !== 'custom' && (
            <button type="button" className="chip min-h-8" onClick={() => p('saveProficiencies', CLASS_BY_ID[first.classId as ClassId].saves)}><Wand2 size={12} />Según clase inicial</button>
          )}
        </div>
        <div className="grid grid-cols-2 gap-x-4 sm:grid-cols-3">
          {ABILITIES.map(a => (
            <label key={a} className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={c.saveProficiencies.includes(a)} onChange={() => toggleSave(a)} />{ABILITY_NAMES[a].es}</label>
          ))}
        </div>
      </div>
      <div>
        <div className="mb-1 flex items-center justify-between">
          <span className="label">Habilidades</span>
          {bg && (
            <button type="button" className="chip min-h-8" onClick={() => setC(x => ({ ...x, skills: { ...x.skills, ...Object.fromEntries(bg.skills.map(s => [s, Math.max(1, x.skills[s] ?? 0)])) } }))}>
              <Wand2 size={12} />Aplicar {bg.name.es}
            </button>
          )}
        </div>
        {bg && <p className="mb-2 text-xs text-ink-soft">{bg.name.es} ({bg.name.en}): {bg.skills.map(s => SKILLS.find(k => k.id === s)?.name.es).join(', ')} · {bg.tool} · Dote: {bg.feat.es} · Atributos: {bg.abilities.map(a => ABILITY_NAMES[a].short).join(', ')}</p>}
        <div className="grid gap-x-4 sm:grid-cols-2">
          {SKILLS.map(s => (
            <label key={s.id} className="flex min-h-11 items-center justify-between gap-2 border-b border-gold/20">
              <span className="text-sm">{s.name.es} <span className="text-xs italic text-ink-soft">({s.name.en})</span></span>
              <select className="!min-h-9 !py-1 text-sm" value={c.skills[s.id] ?? 0} onChange={e => p('skills', { ...c.skills, [s.id]: Number(e.target.value) as ProficiencyLevel })}>
                <option value={0}>—</option>
                <option value={1}>Competente</option>
                <option value={2}>Pericia</option>
              </select>
            </label>
          ))}
        </div>
      </div>
      <Field label="Armaduras, armas, herramientas y otras competencias">
        <textarea className="w-full" rows={3} value={c.otherProficiencies} onChange={e => p('otherProficiencies', e.target.value)} />
      </Field>
    </Section>
  )
}

function Combat({ c, p, setC }: { c: Character; p: P; setC: SetC }) {
  const sp = findSpecies(c.species)
  const spSpeed = findLineage(c.species, c.lineage)?.speed ?? sp?.speed
  const suggestedHp = suggestHp(c)
  return (
    <Section title="Combate">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Field label="PG máximos"><input type="number" min={1} className="w-full" value={c.hp.max} onChange={e => setC(x => ({ ...x, hp: { ...x.hp, max: Math.max(1, Number(e.target.value) || 1) } }))} /></Field>
        <Field label="Clase de armadura"><input type="number" className="w-full" value={c.ac} onChange={e => p('ac', Number(e.target.value) || 0)} /></Field>
        <Field label="Velocidad (pies)"><input type="number" step={5} className="w-full" value={c.speed} onChange={e => p('speed', Number(e.target.value) || 0)} /></Field>
        <Field label="Bono extra a iniciativa"><input type="number" className="w-full" value={c.initiativeBonus} onChange={e => p('initiativeBonus', Number(e.target.value) || 0)} /></Field>
      </div>
      <div className="flex flex-wrap gap-2">
        {suggestedHp !== undefined && suggestedHp !== c.hp.max && (
          <button type="button" className="chip min-h-8" onClick={() => setC(x => ({ ...x, hp: { ...x.hp, max: suggestedHp } }))}><Wand2 size={12} />PG medios sugeridos: {suggestedHp}</button>
        )}
        {sp && spSpeed !== undefined && spSpeed !== c.speed && <button type="button" className="chip min-h-8" onClick={() => p('speed', spSpeed)}><Wand2 size={12} />Velocidad de {sp.name.es}: {spSpeed}</button>}
        <button type="button" className="chip min-h-8" onClick={() => p('ac', 10 + abilityMod(c.abilities.dex))}><Wand2 size={12} />CA sin armadura: {10 + abilityMod(c.abilities.dex)}</button>
      </div>
      <Field label="Atributo de lanzamiento de conjuros">
        <select className="w-full" value={c.spellcastingAbility ?? ''} onChange={e => p('spellcastingAbility', (e.target.value || undefined) as Ability | undefined)}>
          <option value="">Automático según clase</option>
          {ABILITIES.map(a => <option key={a} value={a}>{ABILITY_NAMES[a].es}</option>)}
        </select>
      </Field>
    </Section>
  )
}

/** PG medios 2024: máximo del dado a nivel 1 + media (redondeo arriba) en cada nivel posterior, + CON por nivel. */
function suggestHp(c: Character) {
  if (c.classes.some(k => k.classId === 'custom')) return undefined
  const con = abilityMod(c.abilities.con)
  let hp = 0
  c.classes.forEach((k, i) => {
    const die = CLASS_BY_ID[k.classId as ClassId].hitDie
    for (let l = 1; l <= k.level; l++) hp += (i === 0 && l === 1 ? die : die / 2 + 1) + con
  })
  return Math.max(1, hp)
}

function Slots({ c, p, setC }: { c: Character; p: P; setC: SetC }) {
  const preview = recalcSlots(c)
  const slots = c.autoSlots ? preview.spellSlots : c.spellSlots
  const pact = c.autoSlots ? preview.pactSlots : c.pactSlots
  const setMax = (level: number, max: number) => {
    const list = Array.from({ length: 9 }, (_, i) => c.spellSlots.find(s => s.level === i + 1) ?? { level: i + 1, max: 0, used: 0 })
    p('spellSlots', list.map(s => (s.level === level ? { ...s, max, used: Math.min(s.used, max) } : s)))
  }
  return (
    <Section title="Ranuras de conjuro">
      <label className="flex min-h-11 items-center gap-2">
        <input type="checkbox" checked={c.autoSlots} onChange={e => setC(x => ({ ...x, autoSlots: e.target.checked, ...(e.target.checked ? {} : recalcSlots(x)) }))} />
        Calcular automáticamente (tablas 2024 y multiclase)
      </label>
      {c.autoSlots ? (
        <p className="text-sm text-ink-soft">
          {slots.length ? slots.map(s => `Nv${s.level}: ${s.max}`).join(' · ') : 'Sin ranuras de lanzador.'}
          {pact ? ` · Pacto: ${pact.max} de nivel ${pact.level}` : ''}
        </p>
      ) : (
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
            {Array.from({ length: 9 }, (_, i) => i + 1).map(l => (
              <label key={l} className="text-center"><span className="label">Nivel {l}</span>
                <input type="number" min={0} max={9} className="w-full text-center" value={c.spellSlots.find(s => s.level === l)?.max ?? 0} onChange={e => setMax(l, Math.max(0, Number(e.target.value) || 0))} /></label>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Ranuras de pacto"><input type="number" min={0} className="w-full" value={c.pactSlots?.max ?? 0} onChange={e => {
              const max = Math.max(0, Number(e.target.value) || 0)
              p('pactSlots', max ? { level: c.pactSlots?.level ?? 1, max, used: Math.min(c.pactSlots?.used ?? 0, max) } : undefined)
            }} /></Field>
            <Field label="Nivel de pacto"><input type="number" min={1} max={9} className="w-full" disabled={!c.pactSlots} value={c.pactSlots?.level ?? 1} onChange={e => c.pactSlots && p('pactSlots', { ...c.pactSlots, level: Math.max(1, Math.min(9, Number(e.target.value) || 1)) })} /></Field>
          </div>
        </div>
      )}
    </Section>
  )
}
