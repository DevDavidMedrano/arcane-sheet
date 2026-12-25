import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Download, LogOut, Upload, UserPlus } from 'lucide-react'
import { setSetting, useSettings, type NameMode } from '../../application/settings'
import { addExample, exportAll, importFile } from '../../application/characters'
import { notify } from '../../application/toast'
import { TopBar } from './CharacterList'
import { SERVER_MODE, clearLocalData, logout, pendingCount } from '../../infrastructure/sync'

export function SettingsScreen() {
  const { nameMode } = useSettings()
  const nav = useNavigate()
  const fileRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)

  const doExport = async () => {
    const data = await exportAll()
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `arcane-sheet-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
    notify(`Exportados ${data.characters.length} personajes`)
  }

  const doImport = async (f: File) => {
    setBusy(true)
    try {
      if (f.size > 20 * 1024 * 1024) throw new Error('Archivo demasiado grande (máx. 20 MB).')
      const r = await importFile(JSON.parse(await f.text()))
      notify(`Importados ${r.characters} personajes y ${r.library} registros`)
    } catch (e) {
      notify('No se pudo importar', { tone: 'error', sub: e instanceof Error ? e.message : String(e) })
    } finally {
      setBusy(false)
    }
  }

  const modes: { v: NameMode; label: string; example: string }[] = [
    { v: 'both', label: 'Español (inglés)', example: 'Explosión Sobrenatural (Eldritch Blast)' },
    { v: 'es', label: 'Solo español', example: 'Explosión Sobrenatural' },
    { v: 'en', label: 'Inglés (español)', example: 'Eldritch Blast (Explosión Sobrenatural)' },
  ]

  return (
    <div className="parchment-texture min-h-dvh">
      <TopBar title="Configuración" back="/" />
      <main className="mx-auto max-w-2xl space-y-4 px-4 pb-20 pt-5">
        <section className="card space-y-2 p-4">
          <h2 className="section-title">Nombres de hechizos y habilidades</h2>
          {modes.map(m => (
            <label key={m.v} className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-lg border p-3 ${nameMode === m.v ? 'border-crimson bg-crimson/5' : 'border-gold/40'}`}>
              <input type="radio" name="nameMode" checked={nameMode === m.v} onChange={() => setSetting('nameMode', m.v)} className="size-5 accent-crimson" />
              <span><span className="block font-semibold">{m.label}</span><span className="block text-sm text-ink-soft">{m.example}</span></span>
            </label>
          ))}
        </section>

        <section className="card space-y-3 p-4">
          <h2 className="section-title">Copia de seguridad</h2>
          <p className="text-sm text-ink-soft">
            {SERVER_MODE
              ? 'Los personajes se guardan en el servidor de la mesa (con respaldo diario). Para traer personajes de otra copia de Arcane Sheet, expórtalos allá e impórtalos aquí: se suben solos.'
              : 'Los datos se guardan solo en este navegador. Exporta un archivo JSON para respaldarlos o pasarlos a otro dispositivo.'}
          </p>
          <div className="flex flex-wrap gap-2">
            <button className="btn-dark" onClick={doExport}><Download size={18} />Exportar todo</button>
            <button className="btn-ghost" disabled={busy} onClick={() => fileRef.current?.click()}><Upload size={18} />Importar JSON</button>
            <input ref={fileRef} type="file" accept="application/json,.json" className="sr-only" onChange={e => { const f = e.target.files?.[0]; if (f) doImport(f); e.target.value = '' }} />
          </div>
        </section>

        <section className="card space-y-3 p-4">
          <h2 className="section-title">Datos de prueba</h2>
          <p className="text-sm text-ink-soft">Añade otra copia del personaje de ejemplo de la guía (Eduard Bruen, Brujo 7 del Gran Antiguo).</p>
          <button className="btn-ghost" onClick={async () => { const id = await addExample(); nav(`/p/${id}/resumen`) }}><UserPlus size={18} />Añadir ejemplo</button>
        </section>

        {SERVER_MODE && (
          <section className="card space-y-3 p-4">
            <h2 className="section-title">Sesión</h2>
            <p className="text-sm text-ink-soft">Cerrar sesión borra la copia guardada en este navegador; los personajes siguen en el servidor.</p>
            <button
              className="btn-ghost"
              onClick={async () => {
                const n = pendingCount()
                if (n && !window.confirm(`Hay ${n} cambios que aún no llegan al servidor y se perderán. ¿Cerrar sesión de todos modos?`)) return
                await logout()
                await clearLocalData()
                window.location.reload()
              }}
            >
              <LogOut size={18} />Cerrar sesión
            </button>
          </section>
        )}

        <section className="space-y-1 px-1 text-xs text-ink-soft">
          <p>Arcane Sheet · reglas D&D 5.5e (2024). Contenido base resumido del SRD 5.2 (CC BY 4.0) y referencias al Player's Handbook 2024.</p>
          <p>Para el texto completo de reglas consulta <a className="text-crimson underline" href="https://5e.tools/" target="_blank" rel="noreferrer">5e.tools</a> o tus libros.</p>
        </section>
      </main>
    </div>
  )
}
