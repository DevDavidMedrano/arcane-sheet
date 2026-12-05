import Dexie, { type Table } from 'dexie'
import type { Character, LibraryKind, LibraryRecord, RollEntry } from '../domain/types'

export interface CustomRecord {
  id: string
  kind: LibraryKind
  data: LibraryRecord
  updatedAt: number
}

export interface SettingRow {
  key: string
  value: unknown
}

class ArcaneDB extends Dexie {
  characters!: Table<Character, string>
  library!: Table<CustomRecord, string>
  rolls!: Table<RollEntry, string>
  settings!: Table<SettingRow, string>

  constructor() {
    super('arcane-sheet')
    this.version(1).stores({
      characters: 'id, name, archived, updatedAt',
      library: 'id, kind, updatedAt',
      rolls: 'id, characterId, at',
      settings: 'key',
    })
  }
}

export const db = new ArcaneDB()
