import { useMemo, useState } from 'react'
import { Pencil, Plus, Swords, Trash2 } from 'lucide-react'
import { useSheet } from '../../context'
import { diffOverride, resolveWeapon, saveLibraryRecord } from '../../../application/library'
import { ABILITY_NAMES, MASTERIES } from '../../../data/rules2024'
import { WEAPON_CATEGORY_NAMES } from '../../../data/weapons'
import { exhaustionPenalty, fmtMod, weaponAttack } from '../../../domain/rules'
import { ABILITIES, type Ability, type CharacterWeapon, type Weapon } from '../../../domain/types'
import { uid } from '../../../domain/factory'
import { d20 } from '../../../application/roller'
import { notify } from '../../../application/toast'
import { Confirm, Empty, KV, Name, Prose, SearchBox, Sheet, Stepper } from '../../components/ui'
import { LibraryPicker, RecordEditor, matches } from '../../components/library-ui'

export function ActionsTab() {
  const { c, lib, update } = useSheet()
  const [q, setQ] = useState('')
  const [picker, setPicker] = useState(false)
  const [creating, setCreating] = useState(false)
  const [detail, setDetail] = useState<string | null>(null)
  const rows = useMemo(() => c.weapons.map(cw => ({ cw, w: resolveWeapon(lib, cw) })), [c.weapons, lib])
  const shown = rows.filter(r => matches(r.w, q))
  const current = rows.find(r => r.cw.uid === detail)

  const add = (libraryId?: string, override: Partial<Weapon> = {}) =>
    update(x => ({ ...x, weapons: [...x.weapons, { uid: uid(), libraryId, override, quantity: 1, equipped: true, proficient: true, magicBonus: 0 }] }))

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <div className="flex-1"><SearchBox value={q} onChange={setQ} placeholder="Buscar arma…" /></div>
        <button className="btn-primary px-3" onClick={() => setPicker(true)} aria-label="Añadir arma"><Plus size={20} /><span className="hidden sm:inline">Añadir</span></button>
      </div>

      <StandardActions />

      {rows.length === 0 ? (
        <Empty icon={<Swords size={36} />} title="Sin armas" text="Añade armas de la biblioteca para calcular ataque y daño automáticamente."
          action={<button className="btn-primary" onClick={() => setPicker(true)}><Plus size={18} />Añadir arma</button>} />
      ) : (
        <section>
          <h2 className="section-title mb-1">Armas</h2>
          <ul className="card divide-y divide-gold/25">
            {shown.map(({ cw, w }) => <WeaponRow key={cw.uid} cw={cw} w={w} onOpen={() => setDetail(cw.uid)} />)}
          </ul>
        </section>
      )}

      <LibraryPicker open={picker} onClose={() => setPicker(false)} kind="weapon" lib={lib}
        assigned={new Set(c.weapons.map(w => w.libraryId).filter(Boolean) as string[])}
        onPick={id => { add(id); notify(`Añadida: ${lib.weapon.get(id)?.name.es}`) }}
        onCreate={() => { setPicker(false); setCreating(true) }} />
      <RecordEditor<Weapon> open={creating} onClose={() => setCreating(false)} kind="weapon" initial={undefined} title="Nueva arma propia"
        note="Se guardará solo en este personaje." onSave={w => add(undefined, w)} />
      {current && <WeaponDetail cw={current.cw} w={current.w} onClose={() => setDetail(null)} />}
    </div>
  )
}

function WeaponRow({ cw, w, onOpen }: { cw: CharacterWeapon; w: Weapon; onOpen: () => void }) {
  const { c, rollD20, rollDamage } = useSheet()
  const a = weaponAttack(c, w, cw)
  const hit = a.toHit + exhaustionPenalty(c)
  return (
    <li className="flex items-center gap-2 py-2 pl-3 pr-2">
      <button className="min-w-0 flex-1 text-left" onClick={onOpen}>
        <span className="flex items-center gap-1.5">
          <Name n={w.name} className="truncate font-semibold" />
          {cw.quantity > 1 && <span className="text-xs text-ink-soft">×{cw.quantity}</span>}
          {cw.magicBonus > 0 && <span className="rounded bg-gold/30 px-1 text-[10px] font-bold">+{cw.magicBonus}</span>}
          {!cw.equipped && <span className="rounded bg-black/10 px-1 text-[10px] text-ink-soft">guardada</span>}
        </span>
        <span className="block truncate text-xs text-ink-soft">
          {w.range ? `${w.range.normal}/${w.range.long} pies` : w.reach ? 'Alcance 10 pies' : '5 pies'} · {w.damageType}{w.mastery ? ` · ${MASTERIES[w.mastery].name.es}` : ''}
        </span>
      </button>
      <button className="btn-dark min-h-10 w-14 px-1" onClick={() => rollD20(`Ataque: ${w.name.es}`, d20(hit))} aria-label={`Tirar ataque con ${w.name.es}`}>{fmtMod(hit)}</button>
      <button className="btn-ghost min-h-10 px-2 text-sm" onClick={() => rollDamage(`Daño: ${w.name.es}`, a.damage)} aria-label={`Tirar daño de ${w.name.es}`}>{a.damage}</button>
    </li>
  )
}

function StandardActions() {
  const [open, setOpen] = useState(false)
  const list = [
    ['Atacar', 'Haz un ataque con un arma o un impacto sin armas.'],
    ['Correr (Dash)', 'Obtienes movimiento adicional igual a tu velocidad este turno.'],
    ['Destrabarse (Disengage)', 'Tu movimiento no provoca ataques de oportunidad este turno.'],
    ['Esquivar (Dodge)', 'Los ataques contra ti tienen desventaja y tienes ventaja en salvaciones de DES hasta tu próximo turno (si no estás Incapacitado ni con velocidad 0).'],
    ['Ayudar (Help)', 'Ayuda a un aliado con una prueba o distrae a un enemigo a 5 pies para dar ventaja al siguiente ataque de un aliado.'],
    ['Esconderse (Hide)', 'Prueba de DES (Sigilo) CD 15 estando muy oscurecido o tras cobertura de tres cuartos o total.'],
    ['Influir (Influence)', 'Prueba de CAR o SAB para alterar la actitud de una criatura.'],
    ['Magia (Magic)', 'Lanzas un conjuro, usas un objeto mágico o un rasgo mágico.'],
    ['Preparar (Ready)', 'Preparas una acción o un conjuro para un desencadenante, usando tu reacción.'],
    ['Buscar (Search)', 'Prueba de SAB (Perspicacia, Medicina, Percepción o Supervivencia).'],
    ['Estudiar (Study)', 'Prueba de INT (Conocimiento Arcano, Historia, Investigación, Naturaleza o Religión).'],
    ['Utilizar un objeto', 'Usas un objeto no mágico.'],
    ['Impacto sin armas', 'Daño 1 + mod. FUE contundente, o Agarrar / Empujar (salvación FUE o DES, CD 8 + mod. FUE + competencia).'],
  ]
  return (
    <>
      <button className="chip min-h-9" onClick={() => setOpen(true)}>Acciones estándar (2024)</button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Acciones en combate">
        <dl className="space-y-3">
          {list.map(([k, v]) => <div key={k}><dt className="font-semibold">{k}</dt><dd className="text-sm text-ink-soft">{v}</dd></div>)}
        </dl>
      </Sheet>
    </>
  )
}

function WeaponDetail({ cw, w, onClose }: { cw: CharacterWeapon; w: Weapon; onClose: () => void }) {
  const { c, lib, update, rollD20, rollDamage } = useSheet()
  const [edit, setEdit] = useState(false)
  const [remove, setRemove] = useState(false)
  const a = weaponAttack(c, w, cw)
  const hit = a.toHit + exhaustionPenalty(c)
  const base = cw.libraryId ? lib.weapon.get(cw.libraryId) : undefined
  const patch = (p: Partial<CharacterWeapon>) => update(x => ({ ...x, weapons: x.weapons.map(y => y.uid === cw.uid ? { ...y, ...p } : y) }), { silent: true })

  return (
    <Sheet open onClose={onClose} title={<Name n={w.name} />}
      footer={
        <div className="flex flex-wrap gap-2">
          <button className="btn-dark flex-1" onClick={() => rollD20(`Ataque: ${w.name.es}`, d20(hit))}>Ataque {fmtMod(hit)}</button>
          <button className="btn-ghost flex-1" onClick={() => rollDamage(`Daño: ${w.name.es}`, a.damage)}>Daño {a.damage}</button>
          {a.versatile && <button className="btn-ghost flex-1" onClick={() => rollDamage(`Daño a dos manos: ${w.name.es}`, a.versatile!)}>2 manos {a.versatile}</button>}
          <button className="btn-ghost flex-1" onClick={() => rollDamage(`Crítico: ${w.name.es}`, a.damage, true)}>Crítico</button>
        </div>
      }
    >
      <p className="mb-3 text-sm italic text-ink-soft">{WEAPON_CATEGORY_NAMES[w.category]}</p>
      <dl className="mb-4">
        <KV k="Ataque" v={`${fmtMod(hit)} (${ABILITY_NAMES[a.ability].short}${cw.proficient ? ' + competencia' : ''}${cw.magicBonus ? ` + ${cw.magicBonus} mágico` : ''})`} />
        <KV k="Daño" v={`${a.damage} ${w.damageType}`} />
        <KV k="Versátil" v={a.versatile} />
        <KV k="Alcance" v={w.range ? `${w.range.normal}/${w.range.long} pies` : w.reach ? '10 pies' : '5 pies'} />
        <KV k="Propiedades" v={w.properties.join(', ') || '—'} />
        <KV k="Peso / precio" v={`${w.weightLb} lb · ${w.priceGp} po`} />
        <KV k="Fuente" v={`${w.source} · ${w.edition}`} />
      </dl>
      {w.mastery && (
        <div className="mb-4 rounded-lg border border-gold/50 bg-gold/10 p-3 text-sm">
          <p className="font-semibold">Maestría: <Name n={MASTERIES[w.mastery].name} /></p>
          <p className="mt-1">{MASTERIES[w.mastery].text}</p>
        </div>
      )}
      <Prose text={w.description} />

      <div className="mt-4 space-y-3 border-t border-gold/30 pt-4">
        <p className="section-title">Ajustes de {c.name.split(' ')[0]}</p>
        <div className="flex flex-wrap gap-x-5">
          <label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={cw.equipped} onChange={e => patch({ equipped: e.target.checked })} />Equipada</label>
          <label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={cw.proficient} onChange={e => patch({ proficient: e.target.checked })} />Competencia</label>
        </div>
        <div className="flex flex-wrap gap-4">
          <div><span className="label">Cantidad</span><Stepper size="sm" value={cw.quantity} min={0} onChange={v => patch({ quantity: v })} label="cantidad" /></div>
          <div><span className="label">Bono mágico</span><Stepper size="sm" value={cw.magicBonus} min={0} max={5} onChange={v => patch({ magicBonus: v })} label="bonificación mágica" /></div>
        </div>
        <label className="block">
          <span className="label">Atributo de ataque</span>
          <select className="w-full" value={cw.ability ?? ''} onChange={e => patch({ ability: (e.target.value || undefined) as Ability | undefined })}>
            <option value="">Automático (FUE/DES según propiedades)</option>
            {ABILITIES.map(x => <option key={x} value={x}>{ABILITY_NAMES[x].es}</option>)}
          </select>
        </label>
        <div className="flex flex-wrap gap-2 pt-2">
          <button className="btn-ghost" onClick={() => setEdit(true)}><Pencil size={16} />Editar datos</button>
          {!cw.libraryId && (
            <button className="btn-ghost" onClick={async () => {
              const id = await saveLibraryRecord('weapon', { ...w, id: '' })
              patch({ libraryId: id, override: {} })
              notify('Guardada en la biblioteca')
            }}>Guardar en biblioteca</button>
          )}
          <button className="btn-ghost text-crimson" onClick={() => setRemove(true)}><Trash2 size={16} />Quitar</button>
        </div>
      </div>

      <RecordEditor<Weapon> open={edit} onClose={() => setEdit(false)} kind="weapon" initial={w} title="Editar arma"
        note={cw.libraryId ? `Los cambios solo afectan a ${c.name}.` : undefined}
        onSave={edited => update(x => ({ ...x, weapons: x.weapons.map(y => y.uid === cw.uid ? { ...y, override: diffOverride(base, edited) } : y) }))} />
      <Confirm open={remove} title="Quitar arma" text={`¿Quitar ${w.name.es} de ${c.name}?`} confirmText="Quitar" onClose={() => setRemove(false)}
        onConfirm={() => { update(x => ({ ...x, weapons: x.weapons.filter(y => y.uid !== cw.uid) })); onClose() }} />
    </Sheet>
  )
}
