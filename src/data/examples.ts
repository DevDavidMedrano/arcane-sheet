// Eduard Bruen, "the last one": personaje real del usuario, tomado de su ficha PDF
// (Desktop/Eduard/eduard 2025 lv 7-1.pdf) y de su presentación (warlock Eduard 2-1.pptx).
import { newCharacter, uid } from '../domain/factory'
import type { Character, CharacterSpell, HouseAbility } from '../domain/types'

/** Tabla de Fobias y Manías (1d100), en el orden exacto del PDF del usuario. */
export const FOBIAS_Y_MANIAS: string[] = [
  'Acrofobia: miedo a las alturas.',
  'Aerofobia: miedo a volar.',
  'Alectorofobia: miedo a las gallinas.',
  'Horror Cósmico: «Soy el terror que asombra sus noches y la pesadilla de la que no pueden despertar».',
  'Androfobia: miedo a los hombres.',
  'Aracnofobia: miedo a las arañas.',
  'Arciarabdofobia: miedo a la magia arcana.',
  'Argentofobia: miedo a la plata.',
  'Astrafobia: miedo a los relámpagos.',
  'Amphiobiofobia: miedo a los anfibios.',
  'Balistofobia: miedo a los proyectiles o las balas.',
  'Basofobia: miedo a caerse.',
  'Caliginefobia: miedo a las mujeres hermosas.',
  'Ceraunofobia: miedo a los truenos.',
  'Cheimafobia: miedo al frío.',
  'Claustrofobia: miedo a los espacios cerrados.',
  'Demofobia: miedo a las multitudes.',
  'Demonofobia: miedo a los espíritus y los demonios.',
  'Dracofobia: miedo a los dragones.',
  'Eclesiofobia: miedo a la iglesia.',
  'Eisoptrofobia: miedo a los espejos.',
  'Entomofobia: miedo a los insectos.',
  'Escotofobia: miedo a la oscuridad o a la noche.',
  'Estenofobia: miedo a las cosas o lugares estrechos.',
  'Fasmofobia: miedo a los fantasmas.',
  'Fealtofobia: miedo a ser feo.',
  'Frigofobia: miedo al frío extremo.',
  'Folkofobia: miedo a las hadas.',
  'Gelotofobia: miedo a ser ridiculizado.',
  'Hematofobia: miedo a la sangre.',
  'Herpetofobia: miedo a los reptiles.',
  'Hidrofobia: miedo al agua.',
  'Hipnofobia: miedo a dormir o a ser hipnotizado.',
  'Homiclofobia: miedo a la niebla.',
  'Ictiofobia: miedo a los peces u hombres pez.',
  'Ligirofobia: miedo a los ruidos fuertes.',
  'Limnofobia: miedo a los lagos y ríos.',
  'Mantelofobia: miedo a las toallas.',
  'Meteorofobia: miedo a los meteoros y meteoritos.',
  'Misofobia: miedo a la suciedad o la contaminación.',
  'Monofobia: miedo a estar solo.',
  'Necrofobia: miedo a la muerte y a las cosas muertas.',
  'Pediofobia: miedo a las muñecas.',
  'Phidiofobia: miedo a las serpientes.',
  'Pirofobia: miedo al fuego.',
  'Pogonofobia: miedo a las barbas.',
  'Rabdofobia: miedo a ser severamente castigado.',
  'Selenofobia: miedo a la luna.',
  'Siderofobia: miedo a las estrellas.',
  'Spectofobia: miedo a los fantasmas.',
  'Talasofobia: miedo al mar.',
  'Tapefobia: miedo a los cementerios o a ser enterrado vivo.',
  'Tempestofobia: miedo a las tormentas.',
  'Xantofobia: miedo al color amarillo o a la palabra «amarillo».',
  'Ablutomanía: interés excesivo en la limpieza personal.',
  'Aboulomanía: indecisión patológica.',
  'Agromanía: deseo intenso de estar en espacios abiertos.',
  'Aicmomanía: obsesión por los objetos punzantes o afilados.',
  'Algomanía: obsesión por el dolor.',
  'Amenomanía: alegría irracional.',
  'Asoticamanía: gasto o despilfarro impulsivo y autodestructivo.',
  'Autolesionomanía: compulsión por autoinfligirse daño.',
  'Automanía: gusto excesivo por la soledad.',
  'Bruxomanía: compulsión por rechinar los dientes.',
  'Cacofonomanía: fascinación por los sonidos desagradables o discordantes.',
  'Calomanía: obsesión por la propia belleza.',
  'Catapedamanía: obsesión por saltar desde lugares elevados.',
  'Ceimatomanía: deseo anormal por el frío y/o las cosas frías.',
  'Cibomanía: obsesión con la comida o con consumir ciertos alimentos.',
  'Clazomanía: compulsión irracional por gritar.',
  'Coprolalia: tendencia incontrolable a decir obscenidades.',
  'Dacnomanía: obsesión por matar.',
  'Demonomanía: creencia patológica de estar poseído por demonios.',
  'Dipsomanía: deseo incontrolable de consumir alcohol.',
  'Egomanía: actitud ególatra irracional u obsesión por uno mismo.',
  'Eremiomanía: compulsión por permanecer inmóvil.',
  'Garabatomanía: obsesión por garabatear o pintarrajear.',
  'Geliomanía: compulsión incontrolable por reír.',
  'Geofagomanía: compulsión por comer tierra u otros elementos no comestibles.',
  'Gintomanía: compulsión por desnudarse.',
  'Habromanía: tendencia anormal a crear delirios placenteros (en sustitución de la realidad).',
  'Hematomanía: interés irracional por la sangre.',
  'Hidromanía: ansia irracional por beber agua.',
  'Hoplomanía: obsesión con las armas.',
  'Idolomanía: obsesión o devoción a un ídolo.',
  'Lipomanía: tendencia anormal hacia la melancolía.',
  'Melomanía: obsesión con la música.',
  'Misomanía: odio a todo, obsesión por odiar a un sujeto o grupo.',
  'Mitomanía: mentir o exagerar hasta un punto anormal.',
  'Nosomanía: delirio de padecer una enfermedad imaginaria.',
  'Onicotilomanía: compulsión por morderse o arrancarse las uñas.',
  'Paramanía: placer anormal por quejarse.',
  'Piromanía: compulsión por encender fuegos.',
  'Plutomanía: deseo obsesivo de dinero.',
  'Tanatomanía: obsesión por la muerte o el suicidio.',
  'Teomanía: creencia de ser un dios.',
  'Tiflomanía: ceguera patológica.',
  'Titilomanía: compulsión por rascarse.',
  'Teratofobia: miedo a los monstruos o criaturas deformes, como los seres de los mitos de Cthulhu.',
  'Se repite la tirada y se agrega otra fobia o manía.',
]

export const HORROR_COSMICO: HouseAbility = {
  name: 'Secuelas de Horror Cósmico (SHC)',
  description:
    'Secuelas de Horror Cósmico (SHC): cada vez que el Brujo obtiene un 20 natural en una tirada de ataque de un hechizo o truco, ' +
    'o cuando una criatura falla una tirada de salvación contra uno de sus Hechizos Lovecraftianos, gana una SHC.\n\n' +
    'Efecto acumulativo: por cada SHC acumulada, se reduce en 1 el número necesario en el dado para ganar una nueva SHC ' +
    'al hacer una tirada de ataque con un hechizo que pueda generarlas. Ejemplo: con 2 SHC el valor baja de 20 a 18; ' +
    'con 3 SHC sería 17; con 4 SHC, 16.',
  // El jugador lleva la cuenta: la app solo la muestra (sin suma automática).
  counter: { label: 'SHC', value: 0, thresholdBase: 20, thresholdStep: 1, autoOnSpellAttack: false },
  // 1d100: 100 entradas; la 100 es «Se repite la tirada».
  table: { title: 'Fobias y Manías', entries: FOBIAS_Y_MANIAS, die: 100 },
  results: [],
  extras: [
    {
      name: 'Cunning Profana',
      description: 'Tu habilidad Astucia Mágica (Magical Cunning) ahora te otorga el doble de espacios de conjuro. Además, su tiempo de lanzamiento cambia a 1 acción.',
    },
  ],
  notes: 'Las SHC y las tiradas en la tabla las lleva el jugador. Pendiente: qué es «Conocimiento Prohibido».',
}

/** Explosión Agonizante: suma CAR al daño de Explosión Sobrenatural. */
export const AGONIZING = { dice: '1d10', type: 'fuerza', addMod: true }

const spell = (id: string, opts: Partial<CharacterSpell> = {}): CharacterSpell =>
  ({ uid: uid(), libraryId: `srd-${id}`, override: {}, prepared: true, ...opts })
const always = (id: string, note?: string): CharacterSpell =>
  spell(id, { alwaysPrepared: true, override: note ? { notes: note } : {} })

/** Nota anterior, para actualizarla en personajes ya guardados (migración v6). */
export const OLD_REVIEW_NOTE = 'Revisar con la ficha: el campo Clase dice "Explorador" y los Dados de Golpe "5, D8" (un Brujo 7 tiene 7d8). '
export const NEW_REVIEW_NOTE = 'Brujo nivel 7 (confirmado): 7d8 Dados de Golpe. '

export function exampleEduard(): Character {
  return newCharacter({
    name: 'Eduard Bruen',
    player: '',
    campaign: '',
    species: 'Humano',
    background: 'The Last One',
    classes: [{ classId: 'warlock', subclass: 'Patrón Gran Antiguo', level: 7 }],
    abilities: { str: 10, dex: 16, con: 10, int: 10, wis: 13, cha: 18 },
    saveProficiencies: ['wis', 'cha'],
    skills: { investigation: 1, religion: 1, deception: 1, intimidation: 1, persuasion: 1 },
    otherProficiencies: 'Armadura: ligera. Armas: sencillas.',
    languages: 'Común, Infernal, Primordial, Élfico, Goblin',
    hp: { max: 59, current: 59, temp: 0 },
    ac: 16,
    speed: 30,
    initiativeBonus: 0,
    heroicInspiration: true,
    spellcastingAbility: 'cha',
    notes:
      'CA 16 = Armadura de Mago (13 + DES).\n\n' +
      'Brujo nivel 7 (confirmado): 7d8 Dados de Golpe. ' +
      'Shillelagh: la ficha dice +7 / 1d8+4; con reglas 2024 a nivel 7 el dado es d10.',
    spells: [
      // Trucos de Brujo
      spell('eldritch-blast', { alwaysPrepared: true, override: { damage: AGONIZING, notes: '+4 por rayo gracias a Explosión Agonizante.' } }),
      always('chill-touch'),
      always('prestidigitation'),
      always('mage-hand'),
      // Iniciado en la magia / Pacto del Tomo
      always('shillelagh', 'Iniciado en la magia. Según ficha: +7, 1d8+4.'),
      always('guidance', 'Pacto del Tomo / Iniciado en la magia.'),
      always('spare-the-dying', 'Pacto del Tomo / Iniciado en la magia.'),
      always('mind-sliver', 'Pacto del Tomo.'),
      always('mage-armor', 'CA 16 con Armadura de Mago.'),
      always('speak-with-animals', 'Ritual del Libro de las sombras (Pacto del Tomo).'),
      always('comprehend-languages', 'Ritual del Libro de las sombras (Pacto del Tomo).'),
      always('find-familiar', 'Pacto de la Cadena: sin gastar ranura.'),
      // Conjuros del Gran Antiguo (siempre preparados)
      always('detect-thoughts', 'Conjuros del Gran Antiguo.'),
      always('dissonant-whispers', 'Conjuros del Gran Antiguo.'),
      always('phantasmal-force', 'Conjuros del Gran Antiguo.'),
      always('tashas-hideous-laughter', 'Conjuros del Gran Antiguo.'),
      always('clairvoyance', 'Conjuros del Gran Antiguo.'),
      always('hunger-of-hadar', 'Conjuros del Gran Antiguo.'),
      always('confusion', 'Conjuros del Gran Antiguo.'),
      always('summon-aberration',
        'Conjuros del Gran Antiguo. Espíritu (ranura 4): Multiataque (2). Garra (Slaad) 1d10+3+4 cortante y no recupera PG; ' +
        'Rayo ocular (Contemplador, 150 pies) 1d8+3+4 psíquico; Golpe psíquico (Desollador) 1d8+3+4 psíquico. ' +
        'Slaad: Regeneración 5 PG. Desollador: Aura susurrante 2d6 psíquico (salv. SAB).'),
      // Hechizos de Brujo preparados
      spell('armor-of-agathys'),
      spell('hex'),
      spell('darkness'),
      spell('gaseous-form'),
      spell('magic-circle'),
      spell('banishment'),
      spell('blight'),
      spell('charm-monster'),
      spell('dimension-door'),
    ],
    weapons: [
      { uid: uid(), libraryId: 'srd-w-dagger', override: {}, quantity: 2, equipped: true, proficient: true, magicBonus: 0 },
      { uid: uid(), libraryId: 'srd-w-club', override: {}, quantity: 1, equipped: true, proficient: true, magicBonus: 0, ability: 'str' },
    ],
    features: [
      { uid: uid(), libraryId: 'srd-f-eldritch-invocations', override: {}, used: 0 },
      { uid: uid(), libraryId: 'srd-f-pact-magic', override: {}, used: 0 },
      { uid: uid(), libraryId: 'srd-f-magical-cunning', override: {}, used: 0 },
      { uid: uid(), libraryId: 'phb-f-awakened-mind', override: {}, used: 0 },
      { uid: uid(), libraryId: 'phb-f-goo-spells', override: {}, used: 0 },
      { uid: uid(), libraryId: 'phb-f-psychic-spells', override: {}, used: 0 },
      { uid: uid(), libraryId: 'phb-f-clairvoyant-combatant', override: {}, used: 0 },
      { uid: uid(), libraryId: 'phb-i-pact-tome', override: {}, used: 0 },
      { uid: uid(), libraryId: 'phb-i-pact-chain', override: {}, used: 0 },
      { uid: uid(), libraryId: 'phb-i-devils-sight', override: {}, used: 0 },
      { uid: uid(), libraryId: 'phb-i-one-with-shadows', override: {}, used: 0 },
      { uid: uid(), libraryId: 'phb-i-agonizing-blast', override: {}, used: 0 },
      { uid: uid(), libraryId: 'phb-i-eldritch-mind', override: { name: { es: 'Mente Arcana', en: 'Eldritch Mind' } }, used: 0 },
      { uid: uid(), libraryId: 'phb-i-repelling-blast', override: { name: { es: 'Expulsión de Choque', en: 'Repelling Blast' } }, used: 0 },
      { uid: uid(), libraryId: 'phb-i-investment-chain', override: {}, used: 0 },
      { uid: uid(), libraryId: 'phb-sp-resourceful', override: {}, used: 0 },
      { uid: uid(), libraryId: 'phb-sp-skillful', override: {}, used: 0 },
      { uid: uid(), libraryId: 'phb-sp-versatile', override: {}, used: 0 },
      { uid: uid(), libraryId: 'srd-feat-magic-initiate', override: {}, used: 0 },
      { uid: uid(), libraryId: 'srd-feat-tough', override: {}, used: 0 },
    ],
    items: [
      { uid: uid(), libraryId: 'srd-i-arcane-focus', override: {}, quantity: 1 },
    ],
    coins: { cp: 0, sp: 0, ep: 0, gp: 0, pp: 0 },
    houseAbility: structuredClone(HORROR_COSMICO),
    familiar: {
      name: 'Familiar',
      kind: 'Pendiente (Pacto de la Cadena)',
      ac: 13, hpMax: 1, hpCurrent: 1, speed: '', senses: '',
      abilities: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
      actions: '', notes: 'Completar con el perfil del familiar elegido. Con Inversión del Maestro de la Cadena: vuelo o nado 40 pies, ataque como acción adicional, daño necrótico/radiante, usa tu CD, resistencia como reacción.',
    },
  })
}
