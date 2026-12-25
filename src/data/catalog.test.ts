import { describe, expect, it } from 'vitest'
import { FEATURES } from './features'
import { SPECIES, findLineage, speciesLabel } from './rules2024'

describe('catálogo de dotes 2024', () => {
  const feats = FEATURES.filter(f => f.category === 'feat')
  const count = (t: string) => feats.filter(f => f.featType === t).length

  it('ids únicos en todos los rasgos', () => {
    const ids = FEATURES.map(f => f.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('todas las dotes tienen tipo, y están las del PHB 2024', () => {
    expect(feats.every(f => f.featType)).toBe(true)
    expect(count('origin')).toBe(10)
    expect(count('general')).toBe(43)
    expect(count('fightingStyle')).toBe(10)
    expect(count('epicBoon')).toBe(12)
  })

  it('las generales piden nivel 4 y los dones épicos nivel 19', () => {
    expect(feats.filter(f => f.featType === 'general').every(f => f.levelRequired === 4)).toBe(true)
    expect(feats.filter(f => f.featType === 'epicBoon').every(f => f.levelRequired === 19)).toBe(true)
  })

  it('las dotes de los trasfondos existen en el catálogo', async () => {
    const { BACKGROUNDS } = await import('./rules2024')
    const names = new Set(feats.map(f => f.name.en))
    for (const b of BACKGROUNDS) expect(names.has(b.feat.en!.replace(/ \(.*\)$/, ''))).toBe(true)
  })
})

describe('subrazas 2024', () => {
  it('especies con linaje, legado o ascendencia', () => {
    const n = (es: string) => SPECIES.find(s => s.name.es === es)?.lineages?.length
    expect(n('Elfo')).toBe(3)
    expect(n('Gnomo')).toBe(2)
    expect(n('Tiflin')).toBe(3)
    expect(n('Goliat')).toBe(6)
    expect(n('Dracónido')).toBe(10)
    expect(n('Humano')).toBeUndefined()
  })

  it('el elfo silvano cambia la velocidad y la etiqueta muestra la subraza', () => {
    expect(findLineage('elfo', 'Elfo silvano')?.speed).toBe(35)
    expect(speciesLabel({ species: 'Elfo', lineage: 'Drow' })).toBe('Elfo (Drow)')
    expect(speciesLabel({ species: 'Humano' })).toBe('Humano')
  })
})
