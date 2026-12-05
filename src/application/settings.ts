import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../infrastructure/db'
import type { BiName } from '../domain/types'

export type NameMode = 'both' | 'es' | 'en'

export interface Settings {
  nameMode: NameMode
}

const DEFAULTS: Settings = { nameMode: 'both' }

export function useSettings(): Settings {
  const rows = useLiveQuery(() => db.settings.toArray(), [], [])
  const s = { ...DEFAULTS }
  for (const r of rows) if (r.key in DEFAULTS) (s as Record<string, unknown>)[r.key] = r.value
  return s
}

export async function setSetting<K extends keyof Settings>(key: K, value: Settings[K]) {
  await db.settings.put({ key, value })
}

/** Nombre principal y secundario según la preferencia del usuario. */
export function displayName(n: BiName | undefined, mode: NameMode): { main: string; alt?: string } {
  if (!n) return { main: '' }
  const en = n.en && n.en !== n.es ? n.en : undefined
  if (mode === 'en') return { main: n.en || n.es, alt: n.en ? n.es : undefined }
  if (mode === 'es') return { main: n.es }
  return { main: n.es, alt: en }
}
