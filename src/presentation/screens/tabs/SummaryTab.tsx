import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Bed, BedDouble, Brain, Heart, HeartCrack, Shield, Sparkles, Star, Wind, Zap } from 'lucide-react'
import { useSheet } from '../../context'
import { ABILITY_NAMES, CLASS_BY_ID, CONDITIONS, SKILLS } from '../../../data/rules2024'
import {
  abilityMod, applyDamage, applyHealing, applyTempHp, effectiveSpeed, exhaustionPenalty, fmtMod, initiative, longRest,
  passive, prof, saveBonus, shortRest, skillBonus, spellAttack, spellSaveDC, totalLevel, weaponAttack,
  spellDamageFormula, spellAbility,
} from '../../../domain/rules'
import { ABILITIES, type Ability, type Character } from '../../../domain/types'
import { resolveFeature, resolveSpell, resolveWeapon } from '../../../application/library'
import { d20 } from '../../../application/roller'
import { roll } from '../../../domain/dice'
import { notify } from '../../../application/toast'
import { Confirm, Name, Sheet, Stepper } from '../../components/ui'
import { HouseAbilityCompact } from '../../components/HouseAbility'

export function SummaryTab() {
  return (
    <div className="space-y-4">
      <HitPoints />
      <CombatStats />
      <HouseAbilityCompact />
      <Abilities />
      <div className="grid items-start gap-4 md:grid-cols-2">
        <Saves />
        <Skills />
      </div>
      <QuickActions />
      <Conditions />
    </div>
  )
}

// ---------------- Vida ----------------
function HitPoints() {
  const { c, update } = useSheet()
  const [amount, setAmount] = useState('')
  const n = Math.max(0, Math.floor(Number(amount) || 0))
  const pct = c.hp.max ? Math.min(100, (c.hp.current / c.hp.max) * 100) : 0
  const act = (fn: (c: Character, n: number) => Character) => {
    if (!n) return
    update(x => fn(x, n))
    setAmount('')
  }
  const dying = c.hp.current === 0
  return (
    <section className="card p-4" aria-label="Puntos de golpe">
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="section-title">Puntos de golpe</p>
          <p className="mt-1 font-serif text-4xl font-bold leading-none">
            {c.hp.current}<span className="text-xl text-ink-soft">/{c.hp.max}</span>
            {c.hp.temp > 0 && <span className="ml-2 align-middle text-lg text-gold-dark">+{c.hp.temp} temp.</span>}
          </p>
        </div>
        <RestButtons />
      </div>
      <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-black/10" aria-hidden>
        <div className={`h-full rounded-full transition-all ${pct > 50 ? 'bg-emerald-700' : pct > 25 ? 'bg-amber-600' : 'bg-crimson'}`} style={{ width: `${pct}%` }} />
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <input
          type="number" inputMode="numeric" min={0} placeholder="Cantidad"
          className="w-28 text-center text-lg font-semibold" value={amount} onChange={e => setAmount(e.target.value)} aria-label="Cantidad de PG"
        />
        <button className="btn-primary flex-1" disabled={!n} onClick={() => act(applyDamage)}><HeartCrack size={18} />Daño</button>
        <button className="btn bg-emerald-800 text-white flex-1" disabled={!n} onClick={() => act(applyHealing)}><Heart size={18} />Curar</button>
        <button className="btn-ghost flex-1" disabled={!n} onClick={() => act(applyTempHp)}><Shield size={18} />Temp.</button>
      </div>
      {dying && <DeathSaves />}
    </section>
  )
}

function DeathSaves() {
  const { c, update, rollD20 } = useSheet()
  const set = (k: 'success' | 'failure', v: number) => update(x => ({ ...x, deathSaves: { ...x.deathSaves, [k]: v } }))
  return (
    <div className="mt-4 rounded-lg border border-crimson/40 bg-crimson/5 p-3">
      <div className="flex items-center justify-between">
        <p className="font-semibold text-crimson">Salvaciones contra la muerte</p>
        <button className="btn-ghost min-h-9 px-3 text-sm" onClick={() => rollD20('Salvación contra la muerte', '1d20')}>Tirar</button>
      </div>
      {(['success', 'failure'] as const).map(k => (
        <div key={k} className="mt-2 flex items-center gap-3">
          <span className="w-20 text-sm">{k === 'success' ? 'Éxitos' : 'Fallos'}</span>
          {[1, 2, 3].map(i => (
            <button
              key={i}
              className="inline-flex size-9 items-center justify-center"
              aria-label={`${k === 'success' ? 'Éxito' : 'Fallo'} ${i}`}
              aria-pressed={c.deathSaves[k] >= i}
              onClick={() => set(k, c.deathSaves[k] >= i ? i - 1 : i)}
            >
              <span className={`size-5 rounded-full border-2 ${c.deathSaves[k] >= i ? (k === 'success' ? 'border-emerald-700 bg-emerald-700' : 'border-crimson bg-crimson') : 'border-ink-soft/40'}`} />
            </button>
          ))}
        </div>
      ))}
    </div>
  )
}

function RestButtons() {
  const { c, lib, update } = useSheet()
  const [short, setShort] = useState(false)
  const [long, setLong] = useState(false)
  const [dice, setDice] = useState(0)
  const [die, setDie] = useState<number>(() => maxHitDie(c))
  const totalHD = totalLevel(c)
  const available = totalHD - c.hitDiceUsed
  const conMod = abilityMod(c.abilities.con)
  const ctx = { featureLookup: (cf: Character['features'][number]) => resolveFeature(lib, cf) }
  const dieOptions = [...new Set(c.classes.map(k => (k.classId === 'custom' ? 8 : CLASS_BY_ID[k.classId].hitDie)))]

  const doShort = () => {
    let healed = 0
    const parts: string[] = []
    for (let i = 0; i < dice; i++) {
      const r = roll(`1d${die}`)
      const v = Math.max(0, (r?.total ?? 0) + conMod)
      healed += v
      parts.push(String(r?.total ?? 0))
    }
    update(x => shortRest(x, ctx, dice, healed))
    notify('Descanso corto', { tone: 'roll', sub: dice ? `Dados de Golpe: ${parts.join(', ')} (${fmtMod(conMod)} c/u) → +${healed} PG` : 'Recursos de descanso corto recuperados' })
    setShort(false)
    setDice(0)
  }

  return (
    <div className="flex gap-1">
      <button className="btn-ghost min-h-10 px-3 text-sm" onClick={() => setShort(true)} aria-label="Descanso corto"><Bed size={16} /><span className="hidden sm:inline">Corto</span></button>
      <button className="btn-ghost min-h-10 px-3 text-sm" onClick={() => setLong(true)} aria-label="Descanso largo"><BedDouble size={16} /><span className="hidden sm:inline">Largo</span></button>

      <Sheet open={short} onClose={() => setShort(false)} title="Descanso corto" footer={<button className="btn-primary w-full" onClick={doShort}>Descansar</button>}>
        <p className="text-sm text-ink-soft">
          Recupera ranuras de Magia de pacto y rasgos de recuperación corta. Puedes gastar Dados de Golpe: cada uno cura 1d{die} {fmtMod(conMod)} (CON).
        </p>
        <p className="mt-3 text-sm">Dados de Golpe disponibles: <b>{available}</b> / {totalHD}</p>
        <div className="mt-3 flex flex-wrap items-end gap-4">
          <div><span className="label">Dados a gastar</span><Stepper value={dice} min={0} max={available} onChange={setDice} label="dados de golpe" /></div>
          {dieOptions.length > 1 && (
            <label><span className="label">Tipo</span>
              <select value={die} onChange={e => setDie(Number(e.target.value))}>{dieOptions.map(d => <option key={d} value={d}>d{d}</option>)}</select>
            </label>
          )}
        </div>
      </Sheet>
      <Confirm
        open={long}
        danger={false}
        title="Descanso largo"
        confirmText="Descansar"
        text="Recuperas todos los PG y Dados de Golpe, todas las ranuras y los rasgos con recuperación. El Agotamiento baja 1 nivel y se pierden los PG temporales."
        onConfirm={() => { update(x => longRest(x, ctx)); notify('Descanso largo completado', { tone: 'roll' }) }}
        onClose={() => setLong(false)}
      />
    </div>
  )
}

const maxHitDie = (c: Character) => Math.max(...c.classes.map(k => (k.classId === 'custom' ? 8 : CLASS_BY_ID[k.classId].hitDie)), 6)

// ---------------- Estadísticas de combate ----------------
function CombatStats() {
  const { c, update, rollD20 } = useSheet()
  const dc = spellSaveDC(c)
  const atk = spellAttack(c)
  const ex = exhaustionPenalty(c)
  const items: { label: string; value: string; onClick?: () => void; icon: React.ReactNode }[] = [
    { label: 'CA', value: String(c.ac), icon: <Shield size={14} /> },
    { label: 'Iniciativa', value: fmtMod(initiative(c) + ex), icon: <Zap size={14} />, onClick: () => rollD20('Iniciativa', d20(initiative(c) + ex)) },
    { label: 'Velocidad', value: `${effectiveSpeed(c)} pies`, icon: <Wind size={14} /> },
    { label: 'Competencia', value: fmtMod(prof(c)), icon: <Star size={14} /> },
  ]
  return (
    <section aria-label="Combate">
      <div className="grid grid-cols-4 gap-2">
        {items.map(i => {
          const Tag = i.onClick ? 'button' : 'div'
          return (
            <Tag key={i.label} onClick={i.onClick} className={`card flex flex-col items-center justify-center px-1 py-2.5 text-center ${i.onClick ? 'active:scale-95 hover:border-crimson' : ''}`}>
              <span className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-ink-soft">{i.icon}{i.label}</span>
              <span className="mt-0.5 font-serif text-xl font-bold leading-tight">{i.value}</span>
            </Tag>
          )
        })}
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        {dc !== undefined && <span className="chip">CD de conjuros <b className="text-ink">{dc}</b></span>}
        {atk !== undefined && <span className="chip">Ataque de conjuro <b className="text-ink">{fmtMod(atk)}</b></span>}
        <span className="chip">Percepción pasiva <b className="text-ink">{passive(c, 'perception')}</b></span>
        <button
          className={`chip min-h-8 ${c.heroicInspiration ? 'chip-on' : ''}`}
          aria-pressed={c.heroicInspiration}
          onClick={() => update(x => ({ ...x, heroicInspiration: !x.heroicInspiration }))}
        >
          <Sparkles size={12} /> Inspiración heroica
        </button>
      </div>
    </section>
  )
}

// ---------------- Atributos ----------------
function Abilities() {
  const { c, rollD20 } = useSheet()
  const ex = exhaustionPenalty(c)
  return (
    <section aria-label="Atributos">
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        {ABILITIES.map(a => {
          const m = abilityMod(c.abilities[a])
          return (
            <button
              key={a}
              className="card group flex flex-col items-center py-2.5 active:scale-95 hover:border-crimson"
              onClick={() => rollD20(`Prueba de ${ABILITY_NAMES[a].es}`, d20(m + ex))}
              aria-label={`${ABILITY_NAMES[a].es} ${c.abilities[a]}, modificador ${fmtMod(m)}. Tirar prueba.`}
            >
              <span className="text-[11px] font-bold tracking-widest text-crimson">{ABILITY_NAMES[a].short}</span>
              <span className="font-serif text-2xl font-bold leading-tight">{fmtMod(m)}</span>
              <span className="mt-0.5 rounded-full border border-gold/60 bg-parchment px-2 text-xs font-semibold">{c.abilities[a]}</span>
            </button>
          )
        })}
      </div>
    </section>
  )
}

function ProfDot({ level }: { level: number }) {
  return (
    <span
      className={`inline-block size-3 shrink-0 rounded-full border-2 ${level === 2 ? 'border-crimson bg-gold' : level === 1 ? 'border-crimson bg-crimson' : 'border-ink-soft/40'}`}
      aria-label={level === 2 ? 'Pericia' : level === 1 ? 'Competente' : 'Sin competencia'}
    />
  )
}

function Saves() {
  const { c, rollD20 } = useSheet()
  const ex = exhaustionPenalty(c)
  return (
    <section className="card p-3" aria-label="Tiradas de salvación">
      <p className="section-title mb-1 px-1">Salvaciones</p>
      <ul className="grid grid-cols-2 gap-x-2">
        {ABILITIES.map((a: Ability) => {
          const b = saveBonus(c, a) + ex
          return (
            <li key={a}>
              <button className="flex min-h-11 w-full items-center gap-2 rounded-lg px-1 hover:bg-black/5" onClick={() => rollD20(`Salvación de ${ABILITY_NAMES[a].es}`, d20(b))}>
                <ProfDot level={c.saveProficiencies.includes(a) ? 1 : 0} />
                <span className="flex-1 text-left text-sm">{ABILITY_NAMES[a].es}</span>
                <span className="font-semibold">{fmtMod(b)}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function Skills() {
  const { c, rollD20 } = useSheet()
  const ex = exhaustionPenalty(c)
  return (
    <section className="card p-3" aria-label="Habilidades">
      <p className="section-title mb-1 px-1">Habilidades</p>
      <ul>
        {SKILLS.map(s => {
          const b = skillBonus(c, s.id) + ex
          return (
            <li key={s.id}>
              <button className="flex min-h-10 w-full items-center gap-2 rounded-lg px-1 hover:bg-black/5" onClick={() => rollD20(s.name.es, d20(b))}>
                <ProfDot level={c.skills[s.id] ?? 0} />
                <Name n={s.name} className="flex-1 truncate text-left text-sm" />
                <span className="font-semibold">{fmtMod(b)}</span>
              </button>
            </li>
          )
        })}
      </ul>
      <div className="mt-2 flex flex-wrap gap-2 border-t border-gold/30 px-1 pt-2 text-xs text-ink-soft">
        <span>Pasivas:</span>
        <span>Percepción <b className="text-ink">{passive(c, 'perception')}</b></span>
        <span>Perspicacia <b className="text-ink">{passive(c, 'insight')}</b></span>
        <span>Investigación <b className="text-ink">{passive(c, 'investigation')}</b></span>
      </div>
    </section>
  )
}

// ---------------- Acciones rápidas ----------------
function QuickActions() {
  const { c, lib, rollD20, rollDamage, rollSpellAttack } = useSheet()
  const ex = exhaustionPenalty(c)
  const weapons = c.weapons.filter(w => w.equipped).map(cw => {
    const w = resolveWeapon(lib, cw)
    return { key: cw.uid, name: w.name, ...weaponAttack(c, w, cw), type: w.damageType, range: w.range ? `${w.range.normal}/${w.range.long} pies` : w.reach ? 'Alcance 10 pies' : '5 pies' }
  })
  const sa = spellAbility(c)
  const mod = sa ? abilityMod(c.abilities[sa]) : 0
  const cantrips = c.spells
    .map(cs => resolveSpell(lib, cs))
    .filter(s => s.level === 0 && s.damage)
    .map(s => ({ s, d: spellDamageFormula(s, totalLevel(c), 0, mod)! }))
  const atk = spellAttack(c) ?? 0
  const dc = spellSaveDC(c)
  if (!weapons.length && !cantrips.length) {
    return (
      <section className="card p-4 text-sm text-ink-soft">
        <p className="section-title mb-1">Acciones rápidas</p>
        Equipa armas en <Link className="text-crimson underline" to="../acciones">Acciones</Link> o añade trucos de daño en <Link className="text-crimson underline" to="../hechizos">Hechizos</Link>.
      </section>
    )
  }
  return (
    <section className="card p-3" aria-label="Acciones rápidas">
      <p className="section-title mb-2 px-1">Acciones rápidas</p>
      <ul className="divide-y divide-gold/25">
        {weapons.map(w => (
          <li key={w.key} className="flex items-center gap-2 py-2">
            <div className="min-w-0 flex-1 px-1">
              <Name n={w.name} className="block truncate font-semibold" />
              <span className="text-xs text-ink-soft">{w.range} · {w.damage} {w.type}</span>
            </div>
            <button className="btn-dark min-h-10 w-16 px-2" onClick={() => rollD20(`Ataque: ${w.name.es}`, d20(w.toHit + ex))}>{fmtMod(w.toHit + ex)}</button>
            <button className="btn-ghost min-h-10 px-3" onClick={() => rollDamage(`Daño: ${w.name.es}`, w.damage)}>{w.damage}</button>
          </li>
        ))}
        {cantrips.map(({ s, d }) => (
          <li key={s.id + s.name.es} className="flex items-center gap-2 py-2">
            <div className="min-w-0 flex-1 px-1">
              <Name n={s.name} className="block truncate font-semibold" />
              <span className="text-xs text-ink-soft">{s.range} · {d.beams > 1 ? `${d.beams} × ` : ''}{d.formula} {d.type}</span>
            </div>
            {s.attack ? (
              <button className="btn-dark min-h-10 w-16 px-2" onClick={() => rollSpellAttack(`Ataque: ${s.name.es}`, d20(atk + ex))}>{fmtMod(atk + ex)}</button>
            ) : (
              <span className="flex min-h-10 w-16 items-center justify-center rounded-lg border border-charcoal text-xs font-semibold">CD {dc ?? '—'}</span>
            )}
            <button className="btn-ghost min-h-10 px-3" onClick={() => rollDamage(`Daño: ${s.name.es}`, d.formula)}>{d.formula}</button>
          </li>
        ))}
      </ul>
    </section>
  )
}

// ---------------- Condiciones ----------------
function Conditions() {
  const { c, lib, update } = useSheet()
  const [open, setOpen] = useState(false)
  const conc = c.concentration ? c.spells.find(s => s.uid === c.concentration) : undefined
  return (
    <section className="card p-3" aria-label="Estados">
      <div className="flex items-center justify-between px-1">
        <p className="section-title">Estados</p>
        <button className="btn-ghost min-h-9 px-3 text-sm" onClick={() => setOpen(true)}>Gestionar</button>
      </div>
      <div className="mt-2 flex flex-wrap gap-2 px-1">
        {conc && (
          <button className="chip chip-on min-h-8" onClick={() => update(x => ({ ...x, concentration: undefined }))} aria-label="Terminar concentración">
            <Brain size={12} /> Concentración: {resolveSpell(lib, conc).name.es} ✕
          </button>
        )}
        {c.exhaustion > 0 && <span className="chip border-crimson text-crimson">Agotamiento {c.exhaustion} (−{2 * c.exhaustion} d20, −{5 * c.exhaustion} pies)</span>}
        {c.conditions.map(id => {
          const k = CONDITIONS.find(x => x.id === id)
          return <span key={id} className="chip border-crimson text-crimson">{k?.name.es ?? id}</span>
        })}
        {!conc && !c.exhaustion && !c.conditions.length && <span className="text-sm text-ink-soft">Sin condiciones.</span>}
      </div>

      <Sheet open={open} onClose={() => setOpen(false)} title="Condiciones y agotamiento">
        <div className="mb-4 flex items-center justify-between">
          <span className="font-semibold">Agotamiento</span>
          <Stepper value={c.exhaustion} min={0} max={6} onChange={v => update(x => ({ ...x, exhaustion: v }))} label="nivel de agotamiento" />
        </div>
        <p className="mb-4 text-xs text-ink-soft">Reglas 2024: cada nivel resta 2 a las pruebas de d20 y 5 pies a la velocidad. Con 6 niveles mueres.</p>
        <ul className="space-y-2">
          {CONDITIONS.map(k => {
            const on = c.conditions.includes(k.id)
            return (
              <li key={k.id}>
                <label className={`card flex cursor-pointer gap-3 p-3 ${on ? 'border-crimson bg-crimson/5' : ''}`}>
                  <input
                    type="checkbox"
                    checked={on}
                    onChange={() => update(x => ({ ...x, conditions: on ? x.conditions.filter(i => i !== k.id) : [...x.conditions, k.id] }))}
                    className="mt-1"
                  />
                  <span>
                    <Name n={k.name} className="font-semibold" />
                    <span className="block text-sm text-ink-soft">{k.text}</span>
                  </span>
                </label>
              </li>
            )
          })}
        </ul>
      </Sheet>
    </section>
  )
}
