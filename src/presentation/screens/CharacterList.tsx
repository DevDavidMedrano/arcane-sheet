import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Archive, ArchiveRestore, BookOpen, Copy, MoreVertical, Plus, Settings, Trash2, Users } from 'lucide-react'
import { createCharacter, duplicate, removeCharacter, saveCharacter, useCharacters } from '../../application/characters'
import { CLASS_BY_ID, speciesLabel } from '../../data/rules2024'
import { totalLevel } from '../../domain/rules'
import type { Character } from '../../domain/types'
import { Confirm, Empty } from '../components/ui'
import { Portrait } from '../components/Portrait'
import { SyncBadge } from '../components/AuthGate'
import { SERVER_MODE } from '../../infrastructure/sync'

export function classSummary(c: Character) {
  return c.classes
    .map(k => `${k.classId === 'custom' ? k.customName || 'Clase' : CLASS_BY_ID[k.classId].name.es} ${k.level}`)
    .join(' / ')
}

export function TopBar({ title, back, right }: { title: string; back?: string; right?: React.ReactNode }) {
  return (
    <header className="pt-safe sticky top-0 z-30 bg-charcoal text-parchment shadow-md">
      <div className="mx-auto flex h-14 max-w-5xl items-center gap-2 px-4">
        {back && (
          <Link to={back} className="btn-icon -ml-3 text-parchment hover:bg-white/10" aria-label="Volver">
            <span aria-hidden className="text-2xl leading-none">‹</span>
          </Link>
        )}
        <h1 className="min-w-0 flex-1 truncate text-lg font-bold text-gold">{title}</h1>
        {right}
      </div>
    </header>
  )
}

export function CharacterList() {
  const chars = useCharacters()
  const nav = useNavigate()
  const [showArchived, setShowArchived] = useState(false)
  const [menu, setMenu] = useState<string | null>(null)
  const [toDelete, setToDelete] = useState<Character | null>(null)

  const list = (chars ?? []).filter(c => c.archived === showArchived)
  const archivedCount = (chars ?? []).filter(c => c.archived).length

  const create = async () => {
    const id = await createCharacter()
    nav(`/p/${id}/editar?nuevo=1`)
  }

  return (
    <div className="parchment-texture min-h-dvh">
      <TopBar
        title="Arcane Sheet"
        right={
          <>
            {SERVER_MODE && <SyncBadge />}
            <Link to="/biblioteca" className="btn-icon text-parchment hover:bg-white/10" aria-label="Biblioteca"><BookOpen size={20} /></Link>
            <Link to="/ajustes" className="btn-icon text-parchment hover:bg-white/10" aria-label="Configuración"><Settings size={20} /></Link>
          </>
        }
      />
      <main className="mx-auto max-w-3xl px-4 pb-28 pt-5">
        <div className="mb-4 flex items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold">{SERVER_MODE ? 'Personajes de la mesa' : 'Mis personajes'}</h2>
            <p className="text-sm text-ink-soft">D&D 5.5e · reglas 2024</p>
          </div>
          {archivedCount > 0 && (
            <button className="chip min-h-9" onClick={() => setShowArchived(s => !s)}>
              {showArchived ? 'Ver activos' : `Archivados (${archivedCount})`}
            </button>
          )}
        </div>

        {chars && list.length === 0 && (
          <Empty
            icon={<Users size={40} />}
            title={showArchived ? 'No hay personajes archivados' : 'Aún no tienes personajes'}
            text={showArchived ? undefined : 'Crea tu primera ficha para guardar estadísticas, hechizos, armas y rasgos.'}
            action={!showArchived && <button className="btn-primary" onClick={create}><Plus size={18} />Crear personaje</button>}
          />
        )}

        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {list.map(c => (
            <li key={c.id} className="card relative flex min-w-0 items-center gap-3 p-3">
              <Link to={`/p/${c.id}/resumen`} className="flex min-w-0 flex-1 items-center gap-3 rounded-lg">
                <Portrait c={c} size={56} />
                <div className="min-w-0">
                  <p className="truncate font-serif text-lg font-bold leading-tight">{c.name}</p>
                  <p className="truncate text-sm text-ink-soft">
                    {[speciesLabel(c), classSummary(c)].filter(Boolean).join(' · ')}
                  </p>
                  <p className="truncate text-xs text-ink-soft">
                    Nivel {totalLevel(c)}{c.campaign ? ` · ${c.campaign}` : ''} · PG {c.hp.current}/{c.hp.max}
                  </p>
                </div>
              </Link>
              <button className="btn-icon" aria-label={`Opciones de ${c.name}`} aria-expanded={menu === c.id} onClick={() => setMenu(menu === c.id ? null : c.id)}>
                <MoreVertical size={20} />
              </button>
              {menu === c.id && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setMenu(null)} aria-hidden />
                  <div className="card absolute right-2 top-14 z-20 w-48 overflow-hidden bg-parchment p-1 shadow-xl" role="menu">
                    <MenuItem icon={<Copy size={16} />} onClick={async () => { setMenu(null); await duplicate(c.id) }}>Duplicar</MenuItem>
                    <MenuItem icon={c.archived ? <ArchiveRestore size={16} /> : <Archive size={16} />} onClick={async () => { setMenu(null); await saveCharacter({ ...c, archived: !c.archived }) }}>
                      {c.archived ? 'Restaurar' : 'Archivar'}
                    </MenuItem>
                    <MenuItem icon={<Trash2 size={16} />} danger onClick={() => { setMenu(null); setToDelete(c) }}>Eliminar</MenuItem>
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      </main>

      {!showArchived && list.length > 0 && (
        <button className="btn-primary pb-safe fixed bottom-5 right-5 z-20 h-14 rounded-full px-6 shadow-xl" onClick={create}>
          <Plus size={20} /> Nuevo
        </button>
      )}

      <Confirm
        open={!!toDelete}
        title="Eliminar personaje"
        text={<>Se borrará <b>{toDelete?.name}</b> con todos sus datos e historial de tiradas{SERVER_MODE ? ' para todos los jugadores de la mesa' : ''}. No se puede deshacer.</>}
        onConfirm={() => toDelete && removeCharacter(toDelete.id)}
        onClose={() => setToDelete(null)}
      />
    </div>
  )
}

function MenuItem({ icon, children, onClick, danger }: { icon: React.ReactNode; children: React.ReactNode; onClick: () => void; danger?: boolean }) {
  return (
    <button role="menuitem" onClick={onClick} className={`flex min-h-11 w-full items-center gap-2 rounded-lg px-3 text-left hover:bg-black/5 ${danger ? 'text-crimson' : ''}`}>
      {icon}{children}
    </button>
  )
}
