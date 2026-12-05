import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import type { Character } from '../domain/types'
import type { Library } from '../application/library'
import { updateCharacter } from '../application/characters'
import { doRoll } from '../application/roller'
import type { RollMode } from '../domain/dice'

interface SheetCtx {
  c: Character
  lib: Library
  update: (fn: (c: Character) => Character, opts?: { silent?: boolean }) => Promise<void>
  rollMode: RollMode
  setRollMode: (m: RollMode) => void
  /** Tirada de d20 (aplica el modo ventaja/desventaja y luego vuelve a normal). */
  rollD20: (label: string, formula: string) => Promise<unknown>
  rollDamage: (label: string, formula: string, critical?: boolean) => Promise<unknown>
}

const Ctx = createContext<SheetCtx | null>(null)

export function SheetProvider({ c, lib, children }: { c: Character; lib: Library; children: ReactNode }) {
  const [rollMode, setRollMode] = useState<RollMode>('normal')
  const update = useCallback((fn: (c: Character) => Character, opts?: { silent?: boolean }) => updateCharacter(c.id, fn, opts), [c.id])
  const rollD20 = useCallback(async (label: string, formula: string) => {
    const mode = rollMode
    setRollMode('normal')
    return doRoll({ label, formula, characterId: c.id, mode, d20: true })
  }, [c.id, rollMode])
  const rollDamage = useCallback((label: string, formula: string, critical?: boolean) =>
    doRoll({ label, formula, characterId: c.id, critical }), [c.id])
  const value = useMemo(() => ({ c, lib, update, rollMode, setRollMode, rollD20, rollDamage }), [c, lib, update, rollMode, rollD20, rollDamage])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useSheet() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useSheet fuera de SheetProvider')
  return v
}
