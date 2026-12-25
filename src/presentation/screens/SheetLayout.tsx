import { useState } from 'react'
import { Link, NavLink, Outlet, useNavigate, useParams } from 'react-router-dom'
import { BookOpen, ChevronDown, Ellipsis, LayoutDashboard, Pencil, ScrollText, Sparkles, Swords, Users } from 'lucide-react'
import { useCharacter, useCharacters } from '../../application/characters'
import { useLibrary } from '../../application/library'
import { SheetProvider } from '../context'
import { Portrait } from '../components/Portrait'
import { Sheet, Empty } from '../components/ui'
import { DiceFab } from '../components/DiceFab'
import { classSummary } from './CharacterList'
import { speciesLabel } from '../../data/rules2024'
import { totalLevel, fmtMod, prof } from '../../domain/rules'
import type { Character } from '../../domain/types'

const TABS = [
  { to: 'resumen', label: 'Resumen', icon: LayoutDashboard },
  { to: 'hechizos', label: 'Hechizos', icon: Sparkles },
  { to: 'acciones', label: 'Acciones', icon: Swords },
  { to: 'habilidades', label: 'Habilidades', icon: ScrollText },
  { to: 'mas', label: 'Más', icon: Ellipsis },
]

export function SheetLayout() {
  const { id } = useParams()
  const c = useCharacter(id)
  const lib = useLibrary()
  const [switcher, setSwitcher] = useState(false)

  if (c === undefined) {
    return <div className="parchment-texture flex min-h-dvh items-center justify-center text-ink-soft">Cargando ficha…</div>
  }
  if (!c) {
    return (
      <div className="parchment-texture min-h-dvh">
        <Empty title="Personaje no encontrado" action={<Link to="/" className="btn-primary">Mis personajes</Link>} />
      </div>
    )
  }

  return (
    <SheetProvider c={c} lib={lib}>
      <div className="parchment-texture min-h-dvh lg:grid lg:grid-cols-[240px_1fr]">
        {/* Navegación lateral (escritorio) */}
        <aside className="sticky top-0 hidden h-dvh flex-col bg-charcoal text-parchment lg:flex">
          <Link to="/" className="flex items-center gap-2 px-5 py-4 font-serif text-lg font-bold text-gold">
            <Users size={18} /> Arcane Sheet
          </Link>
          <nav className="flex flex-col gap-1 px-3" aria-label="Secciones de la ficha">
            {TABS.map(t => (
              <NavLink key={t.to} to={t.to} className={({ isActive }) => `flex min-h-11 items-center gap-3 rounded-lg px-3 ${isActive ? 'bg-crimson text-white' : 'hover:bg-white/10'}`}>
                <t.icon size={18} /> {t.label}
              </NavLink>
            ))}
          </nav>
          <SideStats c={c} />
          <div className="mt-auto flex flex-col gap-1 p-3">
            <Link to="/biblioteca" className="flex min-h-11 items-center gap-3 rounded-lg px-3 hover:bg-white/10"><BookOpen size={18} /> Biblioteca</Link>
          </div>
        </aside>

        <div className="min-w-0">
          <SheetHeader c={c} onSwitch={() => setSwitcher(true)} />
          <main className="mx-auto max-w-4xl px-4 pb-36 pt-4 lg:pb-24">
            <Outlet />
          </main>
        </div>

        {/* Menú inferior fijo (móvil) */}
        <nav className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-gold/40 bg-charcoal lg:hidden" aria-label="Secciones de la ficha">
          <ul className="mx-auto grid max-w-lg grid-cols-5">
            {TABS.map(t => (
              <li key={t.to}>
                <NavLink
                  to={t.to}
                  className={({ isActive }) => `flex h-16 flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${isActive ? 'text-gold' : 'text-mist/70'}`}
                >
                  {({ isActive }) => (
                    <>
                      <span className={`flex h-7 w-12 items-center justify-center rounded-full ${isActive ? 'bg-crimson text-white' : ''}`}><t.icon size={19} /></span>
                      {t.label}
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <DiceFab />
        <CharacterSwitcher open={switcher} onClose={() => setSwitcher(false)} currentId={c.id} />
      </div>
    </SheetProvider>
  )
}

function SheetHeader({ c, onSwitch }: { c: Character; onSwitch: () => void }) {
  const sub = [speciesLabel(c), classSummary(c)].filter(Boolean).join(' · ')
  const subclasses = c.classes.map(k => k.subclass).filter(Boolean).join(' / ')
  return (
    <header className="pt-safe sticky top-0 z-30 bg-charcoal text-parchment shadow-md">
      <div className="mx-auto flex max-w-4xl items-center gap-3 px-4 py-2">
        <Link to="/" className="btn-icon -ml-3 text-parchment hover:bg-white/10 lg:hidden" aria-label="Mis personajes">
          <span aria-hidden className="text-2xl leading-none">‹</span>
        </Link>
        <Portrait c={c} size={44} />
        <button className="flex min-w-0 flex-1 items-center gap-1 text-left" onClick={onSwitch} aria-label="Cambiar de personaje">
          <span className="min-w-0">
            <span className="block truncate font-serif text-lg font-bold leading-tight text-gold">{c.name}</span>
            <span className="block truncate text-xs text-mist">{sub}{subclasses ? ` · ${subclasses}` : ''}</span>
          </span>
          <ChevronDown size={16} className="shrink-0 text-gold" />
        </button>
        <span className="hidden rounded-md border border-gold/50 px-2 py-0.5 text-xs text-gold sm:inline">Nv {totalLevel(c)}</span>
        <Link to={`/p/${c.id}/editar`} className="btn-icon text-parchment hover:bg-white/10" aria-label="Editar personaje"><Pencil size={18} /></Link>
      </div>
    </header>
  )
}

function SideStats({ c }: { c: Character }) {
  return (
    <div className="mx-3 mt-6 rounded-xl border border-gold/30 p-3 text-sm">
      <p className="mb-2 font-serif text-xs uppercase tracking-widest text-gold">Estado</p>
      <dl className="grid grid-cols-2 gap-y-1">
        <dt className="text-mist/70">PG</dt><dd className="text-right font-semibold">{c.hp.current}/{c.hp.max}{c.hp.temp ? ` +${c.hp.temp}` : ''}</dd>
        <dt className="text-mist/70">CA</dt><dd className="text-right font-semibold">{c.ac}</dd>
        <dt className="text-mist/70">Competencia</dt><dd className="text-right font-semibold">{fmtMod(prof(c))}</dd>
        {c.pactSlots && <><dt className="text-mist/70">Pacto</dt><dd className="text-right font-semibold">{c.pactSlots.max - c.pactSlots.used}/{c.pactSlots.max} (nv {c.pactSlots.level})</dd></>}
      </dl>
    </div>
  )
}

function CharacterSwitcher({ open, onClose, currentId }: { open: boolean; onClose: () => void; currentId: string }) {
  const chars = useCharacters()
  const nav = useNavigate()
  return (
    <Sheet open={open} onClose={onClose} title="Cambiar de personaje">
      <ul className="space-y-2">
        {(chars ?? []).filter(x => !x.archived).map(x => (
          <li key={x.id}>
            <button
              className={`card flex w-full items-center gap-3 p-3 text-left ${x.id === currentId ? 'border-crimson ring-2 ring-crimson/30' : ''}`}
              onClick={() => { onClose(); nav(`/p/${x.id}/resumen`) }}
            >
              <Portrait c={x} size={40} />
              <span className="min-w-0">
                <span className="block truncate font-serif font-bold">{x.name}</span>
                <span className="block truncate text-xs text-ink-soft">{classSummary(x)}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <Link to="/" className="btn-ghost mt-4 w-full" onClick={onClose}><Users size={18} /> Mis personajes</Link>
    </Sheet>
  )
}
