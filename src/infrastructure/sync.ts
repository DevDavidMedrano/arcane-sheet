// Sincronización con el servidor (solo en el build "server"). IndexedDB sigue siendo la fuente
// local (la app funciona igual y sin conexión); cada cambio local a personajes o a la biblioteca
// propia se marca como pendiente y se sube, y cada pocos segundos se bajan los cambios de los demás.
// Conflictos: gana la última escritura que llega al servidor (documento completo).
import type { Table, Transaction } from 'dexie'
import { db } from './db'

export const SERVER_MODE = import.meta.env.MODE === 'server'

type Kind = 'character' | 'library'
const TABLE: Record<Kind, Table<{ id: string }, string>> = {
  character: db.characters as unknown as Table<{ id: string }, string>,
  library: db.library as unknown as Table<{ id: string }, string>,
}
const PATH: Record<Kind, string> = { character: 'characters', library: 'library' }

const STATE_KEY = 'arcane-sync'
interface SyncState {
  rev: number
  /** "kind:id" -> número de cambio local (para no borrar una marca que llegó mientras se subía) */
  pending: Record<string, number>
}

function loadState(): SyncState {
  try {
    const s = JSON.parse(localStorage.getItem(STATE_KEY) ?? '') as SyncState
    if (s && typeof s.rev === 'number' && s.pending && typeof s.pending === 'object') return s
  } catch { /* vacío o dañado */ }
  return { rev: 0, pending: {} }
}
let state = loadState()
const saveState = () => {
  try { localStorage.setItem(STATE_KEY, JSON.stringify(state)) } catch { /* sin almacenamiento */ }
}

// ----- Estado visible -----
export type SyncStatus = 'idle' | 'syncing' | 'offline' | 'unauthorized'
let status: SyncStatus = 'idle'
const listeners = new Set<() => void>()
const setStatus = (s: SyncStatus) => {
  if (s === status) return
  status = s
  listeners.forEach(l => l())
}
export const getSyncStatus = () => status
export const subscribeSync = (l: () => void) => {
  listeners.add(l)
  return () => { listeners.delete(l) }
}
export const pendingCount = () => Object.keys(state.pending).length

// ----- API -----
class HttpError extends Error {
  constructor(public status: number, msg: string) { super(msg) }
}

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const r = await fetch(`./api/${path}`, {
    credentials: 'same-origin',
    ...init,
    headers: { 'content-type': 'application/json', ...init?.headers },
  })
  if (!r.ok) {
    const body = await r.json().catch(() => ({})) as { error?: string }
    throw new HttpError(r.status, body.error ?? r.statusText)
  }
  return r.json() as Promise<T>
}

export async function checkSession(): Promise<boolean | 'offline'> {
  try {
    await api('session')
    return true
  } catch (e) {
    return e instanceof HttpError && e.status === 401 ? false : 'offline'
  }
}

export async function login(password: string): Promise<void> {
  await api('login', { method: 'POST', body: JSON.stringify({ password }) })
}

export async function logout() {
  stopSync()
  await api('logout', { method: 'POST' }).catch(() => undefined)
}

// ----- Marcas de cambios locales (hooks de Dexie) -----
const REMOTE = Symbol('remote')
const isRemote = (tx: Transaction | undefined) => !!tx && (tx as unknown as Record<symbol, boolean>)[REMOTE]
let counter = Date.now()

function markPending(kind: Kind, id: string) {
  state.pending[`${kind}:${id}`] = ++counter
  saveState()
  schedulePush()
}

let hooksInstalled = false
function installHooks() {
  if (hooksInstalled) return
  hooksInstalled = true
  for (const kind of Object.keys(TABLE) as Kind[]) {
    const t = TABLE[kind]
    t.hook('creating', function (key, obj, tx) {
      if (!isRemote(tx)) this.onsuccess = () => markPending(kind, String(key ?? obj.id))
    })
    t.hook('updating', function (_mods, key, _obj, tx) {
      if (!isRemote(tx)) this.onsuccess = () => markPending(kind, String(key))
    })
    t.hook('deleting', function (key, _obj, tx) {
      if (!isRemote(tx)) this.onsuccess = () => markPending(kind, String(key))
    })
  }
}

// ----- Subir -----
let pushTimer: ReturnType<typeof setTimeout> | undefined
let running = false
function schedulePush(ms = 600) {
  if (!running) return
  clearTimeout(pushTimer)
  pushTimer = setTimeout(() => void syncNow(), ms)
}

async function push() {
  for (const [key, mark] of Object.entries(state.pending)) {
    const i = key.indexOf(':')
    const kind = key.slice(0, i) as Kind
    const id = key.slice(i + 1)
    if (!(kind in TABLE)) { delete state.pending[key]; continue }
    const doc = await TABLE[kind].get(id)
    const path = `${PATH[kind]}/${encodeURIComponent(id)}`
    try {
      if (doc) await api(path, { method: 'PUT', body: JSON.stringify({ data: doc }) })
      else await api(path, { method: 'DELETE' })
    } catch (e) {
      // 400/404/413: el servidor no lo aceptará nunca; se descarta para no bloquear la cola.
      if (e instanceof HttpError && [400, 404, 413].includes(e.status)) {
        console.warn('Sincronización: rechazado', key, e.message)
      } else throw e
    }
    if (state.pending[key] === mark) delete state.pending[key]
    saveState()
  }
}

// ----- Bajar -----
interface Changes { rev: number; changes: { kind: Kind; id: string; data: { id: string } | null }[] }

async function pull() {
  const r = await api<Changes>(`changes?since=${state.rev}`)
  const incoming = r.changes.filter(c => c.kind in TABLE && !state.pending[`${c.kind}:${c.id}`])
  if (incoming.length) {
    await db.transaction('rw', db.characters, db.library, async tx => {
      ;(tx as unknown as Record<symbol, boolean>)[REMOTE] = true
      for (const c of incoming) {
        // Un cambio local hecho durante la descarga tiene prioridad.
        if (state.pending[`${c.kind}:${c.id}`]) continue
        if (c.data) await TABLE[c.kind].put(c.data)
        else await TABLE[c.kind].delete(c.id)
      }
    })
  }
  state.rev = r.rev
  saveState()
}

let inFlight: Promise<void> | undefined
export function syncNow(): Promise<void> {
  if (!running) return Promise.resolve()
  if (inFlight) return inFlight.then(() => (pendingCount() ? syncNow() : undefined))
  inFlight = (async () => {
    setStatus('syncing')
    try {
      await push()
      await pull()
      setStatus('idle')
    } catch (e) {
      if (e instanceof HttpError && e.status === 401) {
        setStatus('unauthorized')
        stopSync()
      } else {
        setStatus('offline')
        schedulePush(15_000)
      }
    } finally {
      inFlight = undefined
    }
  })()
  return inFlight
}

// ----- Ciclo -----
let pollTimer: ReturnType<typeof setInterval> | undefined
const onVisible = () => { if (document.visibilityState === 'visible') void syncNow() }
const onOnline = () => void syncNow()

export async function startSync() {
  installHooks()
  if (running) return
  running = true
  await syncNow()
  pollTimer = setInterval(() => { if (document.visibilityState === 'visible') void syncNow() }, 10_000)
  document.addEventListener('visibilitychange', onVisible)
  window.addEventListener('online', onOnline)
}

export function stopSync() {
  running = false
  clearInterval(pollTimer)
  clearTimeout(pushTimer)
  document.removeEventListener('visibilitychange', onVisible)
  window.removeEventListener('online', onOnline)
}

/** Para "Cerrar sesión": borra la copia local (los datos siguen en el servidor). */
export async function clearLocalData() {
  stopSync()
  state = { rev: 0, pending: {} }
  saveState()
  await db.transaction('rw', db.characters, db.library, db.rolls, async tx => {
    ;(tx as unknown as Record<symbol, boolean>)[REMOTE] = true
    await db.characters.clear()
    await db.library.clear()
    await db.rolls.clear()
  })
}
