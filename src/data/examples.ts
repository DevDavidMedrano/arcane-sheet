// Personaje de prueba tomado de la guía Arcane Sheet (pág. 7). Es un ejemplo, no un límite del sistema.
import { newCharacter, uid } from '../domain/factory'
import type { Character, Feature } from '../domain/types'

/** Rasgos homebrew del ejemplo. Se guardan como rasgos propios del personaje (sin biblioteca). */
const homebrewCunning: Partial<Feature> = {
  name: { es: 'Cunning Profana', en: 'Profane Cunning' },
  category: 'other',
  source: 'Homebrew (DM)',
  edition: 'homebrew',
  activation: 'Acción',
  usesMax: 1,
  recovery: 'long',
  description: 'Homebrew: duplica la recuperación de Astucia Mágica y cambia su activación a una acción. PENDIENTE: validar límites exactos con el DM antes de automatizar.',
}

const homebrewSHC: Partial<Feature> = {
  name: { es: 'Secuelas de Horror Cósmico (SHC)', en: 'Cosmic Horror Sequels' },
  category: 'other',
  source: 'Homebrew (DM)',
  edition: 'homebrew',
  counter: true,
  recovery: 'manual',
  description: 'Homebrew: contador acumulativo con umbral decreciente y tabla de fobias/manías. PENDIENTE: reglas completas del DM.',
}

export function exampleEduard(): Character {
  return newCharacter({
    name: 'Eduard Bruen',
    campaign: 'Campaña de ejemplo',
    species: 'Humano',
    background: '',
    classes: [{ classId: 'warlock', subclass: 'Patrón Gran Antiguo', level: 7 }],
    abilities: { str: 10, dex: 16, con: 10, int: 10, wis: 13, cha: 18 },
    saveProficiencies: ['wis', 'cha'],
    otherProficiencies: 'Armaduras ligeras; armas sencillas.',
    hp: { max: 59, current: 59, temp: 0 },
    ac: 16,
    speed: 30,
    initiativeBonus: 0,
    spellcastingAbility: 'cha',
    notes: 'Datos de prueba de la guía. Pendiente de validar: habilidades con competencia, trasfondo, nivel de las ranuras de pacto (inferido nivel 4) y escalado de Shillelagh (la ficha original dice 1d8+4; con reglas 2024 a nivel 7 sería 1d10+4).',
    spells: [
      { uid: uid(), libraryId: 'srd-eldritch-blast', override: { damage: { dice: '1d10', type: 'fuerza', addMod: true }, notes: '+4 por rayo gracias a Explosión Agonizante.' }, prepared: true, alwaysPrepared: true },
      { uid: uid(), libraryId: 'srd-shillelagh', override: { notes: 'Según ficha: +7, 1d8+4. Validar escalado.' }, prepared: true, alwaysPrepared: true },
      { uid: uid(), libraryId: 'srd-armor-of-agathys', override: {}, prepared: true },
      { uid: uid(), libraryId: 'srd-blight', override: {}, prepared: true },
      { uid: uid(), libraryId: 'srd-summon-aberration', override: {}, prepared: true },
      { uid: uid(), libraryId: 'srd-hex', override: {}, prepared: true },
      { uid: uid(), libraryId: 'srd-find-familiar', override: { notes: 'Gratuito por Pacto de la Cadena.' }, prepared: true, alwaysPrepared: true },
    ],
    weapons: [
      { uid: uid(), libraryId: 'srd-w-dagger', override: {}, quantity: 2, equipped: true, proficient: true, magicBonus: 0 },
      { uid: uid(), libraryId: 'srd-w-club', override: {}, quantity: 1, equipped: true, proficient: true, magicBonus: 0, ability: 'str' },
    ],
    features: [
      { uid: uid(), libraryId: 'srd-f-pact-magic', override: {}, used: 0 },
      { uid: uid(), libraryId: 'srd-f-magical-cunning', override: {}, used: 0 },
      { uid: uid(), libraryId: 'phb-i-pact-tome', override: {}, used: 0 },
      { uid: uid(), libraryId: 'phb-i-pact-chain', override: {}, used: 0 },
      { uid: uid(), libraryId: 'phb-i-devils-sight', override: {}, used: 0 },
      { uid: uid(), libraryId: 'phb-i-one-with-shadows', override: {}, used: 0 },
      { uid: uid(), libraryId: 'phb-i-agonizing-blast', override: {}, used: 0 },
      { uid: uid(), libraryId: 'phb-i-investment-chain', override: {}, used: 0 },
      { uid: uid(), libraryId: 'phb-f-awakened-mind', override: {}, used: 0 },
      { uid: uid(), libraryId: 'phb-f-psychic-spells', override: {}, used: 0 },
      { uid: uid(), libraryId: 'phb-f-clairvoyant-combatant', override: {}, used: 0 },
      { uid: uid(), override: homebrewCunning, used: 0 },
      { uid: uid(), override: homebrewSHC, used: 0 },
    ],
    items: [
      { uid: uid(), libraryId: 'srd-i-leather', override: {}, quantity: 1, equipped: true },
      { uid: uid(), libraryId: 'srd-i-arcane-focus', override: {}, quantity: 1 },
    ],
    coins: { cp: 0, sp: 0, ep: 0, gp: 0, pp: 0 },
    familiar: {
      name: 'Familiar',
      kind: 'Pendiente (Pacto de la Cadena)',
      ac: 13, hpMax: 1, hpCurrent: 1, speed: '', senses: '',
      abilities: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
      actions: '', notes: 'Completar con el perfil del familiar elegido.',
    },
  })
}
