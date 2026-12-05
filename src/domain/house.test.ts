import { describe, expect, it } from 'vitest'
import { counterThreshold, isRerollEntry, onSpellAttackNatural, tableDie, tableEntry } from './house'
import { exampleEduard, FOBIAS_Y_MANIAS } from '../data/examples'
import { skillBonus, saveBonus, longRest } from './rules'
import { SPELLS } from '../data/spells'
import { FEATURES } from '../data/features'
import type { CharacterFeature, Feature } from './types'

describe('Horror Cósmico (SHC)', () => {
  it('el umbral baja 1 por cada SHC: 0→20, 2→18, 3→17', () => {
    const k = { label: 'SHC', value: 0, thresholdBase: 20, thresholdStep: 1 }
    expect(counterThreshold(k)).toBe(20)
    expect(counterThreshold({ ...k, value: 2 })).toBe(18)
    expect(counterThreshold({ ...k, value: 3 })).toBe(17)
    expect(counterThreshold({ ...k, value: 40 })).toBe(2)
    expect(counterThreshold({ label: 'x', value: 3 })).toBeUndefined()
  })
  it('Eduard: el jugador lleva la cuenta (sin suma automática)', () => {
    expect(onSpellAttackNatural(exampleEduard(), 20).gained).toBe(false)
  })
  it('con suma automática activada, natural ≥ umbral suma una SHC', () => {
    const base = exampleEduard()
    const e = { ...base, houseAbility: { ...base.houseAbility!, counter: { ...base.houseAbility!.counter!, autoOnSpellAttack: true } } }
    expect(onSpellAttackNatural(e, 19).gained).toBe(false)
    const a = onSpellAttackNatural(e, 20)
    expect(a.gained).toBe(true)
    expect(a.c.houseAbility?.counter?.value).toBe(1)
    // con 1 SHC basta un 19
    expect(onSpellAttackNatural(a.c, 19).c.houseAbility?.counter?.value).toBe(2)
  })
  it('sin habilidad o sin auto no cambia nada', () => {
    const e = { ...exampleEduard(), houseAbility: undefined }
    expect(onSpellAttackNatural(e, 20).gained).toBe(false)
  })
  it('tabla de fobias y manías', () => {
    const h = exampleEduard().houseAbility!
    expect(h.table?.entries.length).toBe(FOBIAS_Y_MANIAS.length)
    expect(tableEntry(h, 1)).toMatch(/^Acrofobia/)
    expect(isRerollEntry(tableEntry(h, FOBIAS_Y_MANIAS.length))).toBe(true)
    expect(tableDie(h)).toBe(100)
    expect(h.table?.entries.length).toBe(100)
    // numeración exacta del PDF del usuario
    expect(tableEntry(h, 4)).toMatch(/^Horror Cósmico/)
    expect(tableEntry(h, 5)).toMatch(/^Androfobia/)
    expect(tableEntry(h, 54)).toMatch(/^Xantofobia/)
    expect(tableEntry(h, 71)).toMatch(/^Coprolalia/)
    expect(tableEntry(h, 98)).toMatch(/^Titilomanía/)
    expect(tableEntry(h, 99)).toMatch(/^Teratofobia/)
    expect(isRerollEntry(tableEntry(h, 99))).toBe(false)
    expect(isRerollEntry(tableEntry(h, 100))).toBe(true)
    expect(isRerollEntry('Pirofobia: miedo al fuego.')).toBe(false)
  })
  it('el descanso largo no reinicia las SHC', () => {
    const e = exampleEduard()
    const withShc = { ...e, houseAbility: { ...e.houseAbility!, counter: { ...e.houseAbility!.counter!, value: 3 } } }
    const ctx = { featureLookup: (cf: CharacterFeature) => FEATURES.find(f => f.id === cf.libraryId) ?? (cf.override as Feature) }
    expect(longRest(withShc, ctx).houseAbility?.counter?.value).toBe(3)
  })
})

describe('Eduard según su ficha', () => {
  const e = exampleEduard()
  it('competencias de la ficha PDF', () => {
    expect(skillBonus(e, 'deception')).toBe(7)
    expect(skillBonus(e, 'intimidation')).toBe(7)
    expect(skillBonus(e, 'persuasion')).toBe(7)
    expect(skillBonus(e, 'performance')).toBe(4)
    expect(skillBonus(e, 'investigation')).toBe(3)
    expect(skillBonus(e, 'religion')).toBe(3)
    expect(saveBonus(e, 'cha')).toBe(7)
    expect(e.heroicInspiration).toBe(true)
  })
  it('todos sus hechizos y rasgos existen en el catálogo', () => {
    for (const s of e.spells) expect(SPELLS.some(x => x.id === s.libraryId), s.libraryId).toBe(true)
    for (const f of e.features) expect(FEATURES.some(x => x.id === f.libraryId), f.libraryId).toBe(true)
  })
})

describe('Explosión Sobrenatural de Eduard', () => {
  it('2 rayos de 1d10+4 (Explosión Agonizante)', async () => {
    const { spellDamageFormula } = await import('./rules')
    const { resolve } = await import('./rules')
    const e = exampleEduard()
    const cs = e.spells.find(s => s.libraryId === 'srd-eldritch-blast')!
    const s = resolve(SPELLS.find(x => x.id === cs.libraryId), cs.override)
    expect(spellDamageFormula(s, 7, 0, 4)).toEqual({ formula: '1d10+4', beams: 2, type: 'fuerza' })
  })
})
