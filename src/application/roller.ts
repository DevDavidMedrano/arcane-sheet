// Tiradas: ejecuta la fórmula, registra en el historial del personaje y muestra el resultado.
import { roll, type RollMode } from '../domain/dice'
import { uid } from '../domain/factory'
import { logRoll } from './characters'
import { notify } from './toast'

export interface RollRequest {
  label: string
  formula: string
  characterId?: string
  mode?: RollMode
  critical?: boolean
  /** true si es una tirada de d20 (ataque/prueba) para marcar críticos */
  d20?: boolean
}

export async function doRoll(req: RollRequest) {
  const r = roll(req.formula, { mode: req.mode, critical: req.critical })
  if (!r) {
    notify('Fórmula no válida', { tone: 'error', sub: req.formula })
    return undefined
  }
  const crit = req.d20 ? r.crit : undefined
  const modeTxt = req.mode === 'advantage' ? ' · ventaja' : req.mode === 'disadvantage' ? ' · desventaja' : ''
  const critTxt = req.critical ? ' · crítico' : ''
  notify(`${req.label}: ${r.total}`, {
    tone: crit === 'hit' ? 'crit' : crit === 'miss' ? 'fail' : 'roll',
    sub: `${req.formula}${modeTxt}${critTxt} → ${r.detail}${crit === 'hit' ? ' · ¡20 natural!' : crit === 'miss' ? ' · 1 natural' : ''}`,
  })
  const entry = {
    id: uid(),
    characterId: req.characterId,
    label: req.label + modeTxt + critTxt,
    formula: req.formula,
    detail: r.detail,
    total: r.total,
    crit,
    at: Date.now(),
  }
  if (req.characterId) await logRoll(entry)
  return { ...entry, natural: r.natural }
}

export const d20 = (mod: number) => `1d20${mod >= 0 ? '+' : ''}${mod}`
