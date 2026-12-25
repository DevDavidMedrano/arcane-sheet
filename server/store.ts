// Almacén en SQLite (node:sqlite, sin dependencias nativas). Guarda documentos JSON por tipo
// con un número de revisión global: los clientes piden "lo que cambió desde la revisión N".
import { DatabaseSync } from 'node:sqlite'
import { mkdirSync, readdirSync, rmSync } from 'node:fs'
import { dirname, join } from 'node:path'

export type DocKind = 'character' | 'library'
export const DOC_KINDS: DocKind[] = ['character', 'library']

export interface Change {
  kind: DocKind
  id: string
  /** null = borrado */
  data: unknown | null
  rev: number
}

export class Store {
  readonly db: DatabaseSync

  constructor(file: string) {
    if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true })
    this.db = new DatabaseSync(file)
    this.db.exec(`
      PRAGMA journal_mode = WAL;
      PRAGMA busy_timeout = 5000;
      CREATE TABLE IF NOT EXISTS docs (
        kind TEXT NOT NULL,
        id TEXT NOT NULL,
        data TEXT,
        rev INTEGER NOT NULL,
        updated_at INTEGER NOT NULL,
        PRIMARY KEY (kind, id)
      );
      CREATE INDEX IF NOT EXISTS docs_rev ON docs (rev);
    `)
  }

  currentRev(): number {
    const r = this.db.prepare('SELECT COALESCE(MAX(rev), 0) AS rev FROM docs').get() as { rev: number }
    return Number(r.rev)
  }

  /** Guarda (data) o borra (null) un documento. Devuelve la nueva revisión. */
  put(kind: DocKind, id: string, data: unknown | null): number {
    // node:sqlite es síncrono y el proceso es único: leer MAX y escribir no se intercalan.
    const rev = this.currentRev() + 1
    this.db
      .prepare(`INSERT INTO docs (kind, id, data, rev, updated_at) VALUES (?, ?, ?, ?, ?)
                ON CONFLICT (kind, id) DO UPDATE SET data = excluded.data, rev = excluded.rev, updated_at = excluded.updated_at`)
      .run(kind, id, data === null ? null : JSON.stringify(data), rev, Date.now())
    return rev
  }

  changesSince(since: number): { rev: number; changes: Change[] } {
    const rows = this.db
      .prepare('SELECT kind, id, data, rev FROM docs WHERE rev > ? ORDER BY rev')
      .all(since) as { kind: DocKind; id: string; data: string | null; rev: number }[]
    return {
      rev: this.currentRev(),
      changes: rows.map(r => ({ kind: r.kind, id: r.id, data: r.data === null ? null : JSON.parse(r.data), rev: Number(r.rev) })),
    }
  }

  count(kind: DocKind): number {
    const r = this.db.prepare('SELECT COUNT(*) AS n FROM docs WHERE kind = ? AND data IS NOT NULL').get(kind) as { n: number }
    return Number(r.n)
  }

  /** Copia consistente de la base (VACUUM INTO) y conserva solo las últimas `keep`. */
  backup(dir: string, keep = 14): string {
    mkdirSync(dir, { recursive: true })
    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 23)
    const file = join(dir, `arcane-${stamp}.db`)
    this.db.exec(`VACUUM INTO '${file.replace(/'/g, "''")}'`)
    const old = readdirSync(dir).filter(f => /^arcane-.*\.db$/.test(f)).sort().slice(0, -keep)
    for (const f of old) rmSync(join(dir, f))
    return file
  }

  close() {
    this.db.close()
  }
}
