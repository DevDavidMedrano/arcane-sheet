// Datos de referencia de las reglas 2024 (D&D 5.5e). Nombres en español con el original en inglés.
import type { Ability, BiName, ClassId, SkillId, SpellSchool, WeaponMastery, FeatureCategory } from '../domain/types'

export const ABILITY_NAMES: Record<Ability, { short: string; es: string; en: string }> = {
  str: { short: 'FUE', es: 'Fuerza', en: 'Strength' },
  dex: { short: 'DES', es: 'Destreza', en: 'Dexterity' },
  con: { short: 'CON', es: 'Constitución', en: 'Constitution' },
  int: { short: 'INT', es: 'Inteligencia', en: 'Intelligence' },
  wis: { short: 'SAB', es: 'Sabiduría', en: 'Wisdom' },
  cha: { short: 'CAR', es: 'Carisma', en: 'Charisma' },
}

export const SKILLS: { id: SkillId; name: BiName }[] = [
  { id: 'acrobatics', name: { es: 'Acrobacias', en: 'Acrobatics' } },
  { id: 'animalHandling', name: { es: 'Trato con Animales', en: 'Animal Handling' } },
  { id: 'arcana', name: { es: 'Conocimiento Arcano', en: 'Arcana' } },
  { id: 'athletics', name: { es: 'Atletismo', en: 'Athletics' } },
  { id: 'deception', name: { es: 'Engaño', en: 'Deception' } },
  { id: 'history', name: { es: 'Historia', en: 'History' } },
  { id: 'insight', name: { es: 'Perspicacia', en: 'Insight' } },
  { id: 'intimidation', name: { es: 'Intimidación', en: 'Intimidation' } },
  { id: 'investigation', name: { es: 'Investigación', en: 'Investigation' } },
  { id: 'medicine', name: { es: 'Medicina', en: 'Medicine' } },
  { id: 'nature', name: { es: 'Naturaleza', en: 'Nature' } },
  { id: 'perception', name: { es: 'Percepción', en: 'Perception' } },
  { id: 'performance', name: { es: 'Interpretación', en: 'Performance' } },
  { id: 'persuasion', name: { es: 'Persuasión', en: 'Persuasion' } },
  { id: 'religion', name: { es: 'Religión', en: 'Religion' } },
  { id: 'sleightOfHand', name: { es: 'Juego de Manos', en: 'Sleight of Hand' } },
  { id: 'stealth', name: { es: 'Sigilo', en: 'Stealth' } },
  { id: 'survival', name: { es: 'Supervivencia', en: 'Survival' } },
]
export const SKILL_NAME = Object.fromEntries(SKILLS.map(s => [s.id, s.name])) as Record<SkillId, BiName>

export const SCHOOLS: Record<SpellSchool, BiName> = {
  abjuration: { es: 'Abjuración', en: 'Abjuration' },
  conjuration: { es: 'Conjuración', en: 'Conjuration' },
  divination: { es: 'Adivinación', en: 'Divination' },
  enchantment: { es: 'Encantamiento', en: 'Enchantment' },
  evocation: { es: 'Evocación', en: 'Evocation' },
  illusion: { es: 'Ilusión', en: 'Illusion' },
  necromancy: { es: 'Nigromancia', en: 'Necromancy' },
  transmutation: { es: 'Transmutación', en: 'Transmutation' },
}

export interface ClassInfo {
  id: ClassId
  name: BiName
  hitDie: number
  saves: Ability[]
  primary: string
  subclasses: BiName[]
}

// Subclases del Player's Handbook 2024 (todas se eligen a nivel 3).
export const CLASSES: ClassInfo[] = [
  { id: 'barbarian', name: { es: 'Bárbaro', en: 'Barbarian' }, hitDie: 12, saves: ['str', 'con'], primary: 'FUE',
    subclasses: [{ es: 'Senda del Berserker', en: 'Path of the Berserker' }, { es: 'Senda del Corazón Salvaje', en: 'Path of the Wild Heart' }, { es: 'Senda del Árbol del Mundo', en: 'Path of the World Tree' }, { es: 'Senda del Fanático', en: 'Path of the Zealot' }] },
  { id: 'bard', name: { es: 'Bardo', en: 'Bard' }, hitDie: 8, saves: ['dex', 'cha'], primary: 'CAR',
    subclasses: [{ es: 'Colegio de la Danza', en: 'College of Dance' }, { es: 'Colegio del Glamour', en: 'College of Glamour' }, { es: 'Colegio del Conocimiento', en: 'College of Lore' }, { es: 'Colegio del Valor', en: 'College of Valor' }] },
  { id: 'cleric', name: { es: 'Clérigo', en: 'Cleric' }, hitDie: 8, saves: ['wis', 'cha'], primary: 'SAB',
    subclasses: [{ es: 'Dominio de la Vida', en: 'Life Domain' }, { es: 'Dominio de la Luz', en: 'Light Domain' }, { es: 'Dominio del Engaño', en: 'Trickery Domain' }, { es: 'Dominio de la Guerra', en: 'War Domain' }] },
  { id: 'druid', name: { es: 'Druida', en: 'Druid' }, hitDie: 8, saves: ['int', 'wis'], primary: 'SAB',
    subclasses: [{ es: 'Círculo de la Tierra', en: 'Circle of the Land' }, { es: 'Círculo de la Luna', en: 'Circle of the Moon' }, { es: 'Círculo del Mar', en: 'Circle of the Sea' }, { es: 'Círculo de las Estrellas', en: 'Circle of the Stars' }] },
  { id: 'fighter', name: { es: 'Guerrero', en: 'Fighter' }, hitDie: 10, saves: ['str', 'con'], primary: 'FUE o DES',
    subclasses: [{ es: 'Maestro de Batalla', en: 'Battle Master' }, { es: 'Campeón', en: 'Champion' }, { es: 'Caballero Arcano', en: 'Eldritch Knight' }, { es: 'Guerrero Psiónico', en: 'Psi Warrior' }] },
  { id: 'monk', name: { es: 'Monje', en: 'Monk' }, hitDie: 8, saves: ['str', 'dex'], primary: 'DES y SAB',
    subclasses: [{ es: 'Guerrero de la Misericordia', en: 'Warrior of Mercy' }, { es: 'Guerrero de la Sombra', en: 'Warrior of Shadow' }, { es: 'Guerrero de los Elementos', en: 'Warrior of the Elements' }, { es: 'Guerrero de la Mano Abierta', en: 'Warrior of the Open Hand' }] },
  { id: 'paladin', name: { es: 'Paladín', en: 'Paladin' }, hitDie: 10, saves: ['wis', 'cha'], primary: 'FUE y CAR',
    subclasses: [{ es: 'Juramento de Devoción', en: 'Oath of Devotion' }, { es: 'Juramento de Gloria', en: 'Oath of Glory' }, { es: 'Juramento de los Antiguos', en: 'Oath of the Ancients' }, { es: 'Juramento de Venganza', en: 'Oath of Vengeance' }] },
  { id: 'ranger', name: { es: 'Explorador', en: 'Ranger' }, hitDie: 10, saves: ['str', 'dex'], primary: 'DES y SAB',
    subclasses: [{ es: 'Señor de las Bestias', en: 'Beast Master' }, { es: 'Errante Feérico', en: 'Fey Wanderer' }, { es: 'Acechador en la Penumbra', en: 'Gloom Stalker' }, { es: 'Cazador', en: 'Hunter' }] },
  { id: 'rogue', name: { es: 'Pícaro', en: 'Rogue' }, hitDie: 8, saves: ['dex', 'int'], primary: 'DES',
    subclasses: [{ es: 'Embaucador Arcano', en: 'Arcane Trickster' }, { es: 'Asesino', en: 'Assassin' }, { es: 'Cuchilla Psíquica', en: 'Soulknife' }, { es: 'Ladrón', en: 'Thief' }] },
  { id: 'sorcerer', name: { es: 'Hechicero', en: 'Sorcerer' }, hitDie: 6, saves: ['con', 'cha'], primary: 'CAR',
    subclasses: [{ es: 'Hechicería Aberrante', en: 'Aberrant Sorcery' }, { es: 'Hechicería Mecánica', en: 'Clockwork Sorcery' }, { es: 'Hechicería Dracónica', en: 'Draconic Sorcery' }, { es: 'Magia Salvaje', en: 'Wild Magic Sorcery' }] },
  { id: 'warlock', name: { es: 'Brujo', en: 'Warlock' }, hitDie: 8, saves: ['wis', 'cha'], primary: 'CAR',
    subclasses: [{ es: 'Patrón Archifeérico', en: 'Archfey Patron' }, { es: 'Patrón Celestial', en: 'Celestial Patron' }, { es: 'Patrón Infernal', en: 'Fiend Patron' }, { es: 'Patrón Gran Antiguo', en: 'Great Old One Patron' }] },
  { id: 'wizard', name: { es: 'Mago', en: 'Wizard' }, hitDie: 6, saves: ['int', 'wis'], primary: 'INT',
    subclasses: [{ es: 'Abjurador', en: 'Abjurer' }, { es: 'Adivino', en: 'Diviner' }, { es: 'Evocador', en: 'Evoker' }, { es: 'Ilusionista', en: 'Illusionist' }] },
]
export const CLASS_BY_ID = Object.fromEntries(CLASSES.map(c => [c.id, c])) as Record<ClassId, ClassInfo>

export interface SpeciesInfo { name: BiName; speed: number; size: string; traits: string }
export const SPECIES: SpeciesInfo[] = [
  { name: { es: 'Aasimar', en: 'Aasimar' }, speed: 30, size: 'Mediano o Pequeño', traits: 'Resistencia celestial (necrótico y radiante), Manos curativas, Portador de luz, Visión en la oscuridad 60 pies, Revelación celestial (nivel 3).' },
  { name: { es: 'Dracónido', en: 'Dragonborn' }, speed: 30, size: 'Mediano', traits: 'Ascendencia dracónica, Ataque de aliento (sustituye un ataque), Resistencia al daño de tu ascendencia, Visión en la oscuridad 60 pies, Vuelo dracónico (nivel 5).' },
  { name: { es: 'Enano', en: 'Dwarf' }, speed: 30, size: 'Mediano', traits: 'Visión en la oscuridad 120 pies, Resiliencia enana (resistencia y ventaja contra veneno), Dureza enana (+1 PG por nivel), Afinidad con la piedra (Sentir temblores).' },
  { name: { es: 'Elfo', en: 'Elf' }, speed: 30, size: 'Mediano', traits: 'Visión en la oscuridad 60 pies, Linaje élfico (Alto elfo, Drow o Elfo silvano), Ascendencia feérica, Sentidos agudos, Trance.' },
  { name: { es: 'Gnomo', en: 'Gnome' }, speed: 30, size: 'Pequeño', traits: 'Visión en la oscuridad 60 pies, Astucia gnómica (ventaja en salvaciones de INT, SAB y CAR), Linaje gnómico (del bosque o de las rocas).' },
  { name: { es: 'Goliat', en: 'Goliath' }, speed: 35, size: 'Mediano', traits: 'Ascendencia gigante (Nube, Fuego, Escarcha, Colina, Piedra o Tormenta), Forma grande (nivel 5), Constitución poderosa.' },
  { name: { es: 'Mediano', en: 'Halfling' }, speed: 30, size: 'Pequeño', traits: 'Valiente, Agilidad mediana, Suerte (repite 1 natural en pruebas de d20), Sigilo natural.' },
  { name: { es: 'Humano', en: 'Human' }, speed: 30, size: 'Mediano o Pequeño', traits: 'Ingenioso (Inspiración heroica al terminar un descanso largo), Hábil (competencia en una habilidad), Versátil (una dote de origen).' },
  { name: { es: 'Orco', en: 'Orc' }, speed: 30, size: 'Mediano', traits: 'Oleada de adrenalina (Carrera como acción adicional + PG temporales), Visión en la oscuridad 120 pies, Aguante implacable.' },
  { name: { es: 'Tiflin', en: 'Tiefling' }, speed: 30, size: 'Mediano o Pequeño', traits: 'Visión en la oscuridad 60 pies, Legado infernal (Abisal, Ctónico o Infernal), Presencia sobrenatural (Taumaturgia).' },
]

export interface BackgroundInfo { name: BiName; abilities: Ability[]; feat: BiName; skills: SkillId[]; tool: string }
export const BACKGROUNDS: BackgroundInfo[] = [
  { name: { es: 'Acólito', en: 'Acolyte' }, abilities: ['int', 'wis', 'cha'], feat: { es: 'Iniciado en la magia (Clérigo)', en: 'Magic Initiate (Cleric)' }, skills: ['insight', 'religion'], tool: 'Útiles de caligrafía' },
  { name: { es: 'Artesano', en: 'Artisan' }, abilities: ['str', 'dex', 'int'], feat: { es: 'Artífice', en: 'Crafter' }, skills: ['investigation', 'persuasion'], tool: 'Herramientas de artesano (una)' },
  { name: { es: 'Charlatán', en: 'Charlatan' }, abilities: ['dex', 'con', 'cha'], feat: { es: 'Habilidoso', en: 'Skilled' }, skills: ['deception', 'sleightOfHand'], tool: 'Útiles de falsificación' },
  { name: { es: 'Criminal', en: 'Criminal' }, abilities: ['dex', 'con', 'int'], feat: { es: 'Alerta', en: 'Alert' }, skills: ['sleightOfHand', 'stealth'], tool: 'Herramientas de ladrón' },
  { name: { es: 'Artista', en: 'Entertainer' }, abilities: ['str', 'dex', 'cha'], feat: { es: 'Músico', en: 'Musician' }, skills: ['acrobatics', 'performance'], tool: 'Instrumento musical' },
  { name: { es: 'Granjero', en: 'Farmer' }, abilities: ['str', 'con', 'wis'], feat: { es: 'Duro', en: 'Tough' }, skills: ['animalHandling', 'nature'], tool: 'Herramientas de carpintero' },
  { name: { es: 'Guardia', en: 'Guard' }, abilities: ['str', 'int', 'wis'], feat: { es: 'Alerta', en: 'Alert' }, skills: ['athletics', 'perception'], tool: 'Juego (uno)' },
  { name: { es: 'Guía', en: 'Guide' }, abilities: ['dex', 'con', 'wis'], feat: { es: 'Iniciado en la magia (Druida)', en: 'Magic Initiate (Druid)' }, skills: ['stealth', 'survival'], tool: 'Herramientas de cartógrafo' },
  { name: { es: 'Ermitaño', en: 'Hermit' }, abilities: ['con', 'wis', 'cha'], feat: { es: 'Sanador', en: 'Healer' }, skills: ['medicine', 'religion'], tool: 'Útiles de herborista' },
  { name: { es: 'Mercader', en: 'Merchant' }, abilities: ['con', 'int', 'cha'], feat: { es: 'Afortunado', en: 'Lucky' }, skills: ['animalHandling', 'persuasion'], tool: 'Herramientas de navegante' },
  { name: { es: 'Noble', en: 'Noble' }, abilities: ['str', 'int', 'cha'], feat: { es: 'Habilidoso', en: 'Skilled' }, skills: ['history', 'persuasion'], tool: 'Juego (uno)' },
  { name: { es: 'Sabio', en: 'Sage' }, abilities: ['con', 'int', 'wis'], feat: { es: 'Iniciado en la magia (Mago)', en: 'Magic Initiate (Wizard)' }, skills: ['arcana', 'history'], tool: 'Útiles de caligrafía' },
  { name: { es: 'Marinero', en: 'Sailor' }, abilities: ['str', 'dex', 'wis'], feat: { es: 'Camorrista', en: 'Tavern Brawler' }, skills: ['acrobatics', 'perception'], tool: 'Herramientas de navegante' },
  { name: { es: 'Escriba', en: 'Scribe' }, abilities: ['dex', 'int', 'wis'], feat: { es: 'Habilidoso', en: 'Skilled' }, skills: ['investigation', 'perception'], tool: 'Útiles de caligrafía' },
  { name: { es: 'Soldado', en: 'Soldier' }, abilities: ['str', 'dex', 'con'], feat: { es: 'Atacante salvaje', en: 'Savage Attacker' }, skills: ['athletics', 'intimidation'], tool: 'Juego (uno)' },
  { name: { es: 'Peregrino', en: 'Wayfarer' }, abilities: ['dex', 'wis', 'cha'], feat: { es: 'Afortunado', en: 'Lucky' }, skills: ['insight', 'stealth'], tool: 'Herramientas de ladrón' },
]

export const MASTERIES: Record<WeaponMastery, { name: BiName; text: string }> = {
  cleave: { name: { es: 'Hendir', en: 'Cleave' }, text: 'Si impactas a una criatura con un ataque cuerpo a cuerpo, puedes hacer otro ataque con el arma contra otra criatura a 5 pies de la primera y a tu alcance. Si impacta, no sumas tu modificador al daño (salvo que sea negativo). Una vez por turno.' },
  graze: { name: { es: 'Rozar', en: 'Graze' }, text: 'Si fallas el ataque, la criatura recibe daño igual al modificador de atributo usado en el ataque, del mismo tipo que el arma.' },
  nick: { name: { es: 'Mellar', en: 'Nick' }, text: 'El ataque extra de la propiedad Ligera se hace como parte de la acción de Ataque en vez de como acción adicional. Una vez por turno.' },
  push: { name: { es: 'Empujar', en: 'Push' }, text: 'Si impactas, puedes empujar a la criatura hasta 10 pies en línea recta alejándola de ti, si es Grande o menor.' },
  sap: { name: { es: 'Debilitar', en: 'Sap' }, text: 'Si impactas, la criatura tiene desventaja en su siguiente tirada de ataque antes del inicio de tu próximo turno.' },
  slow: { name: { es: 'Ralentizar', en: 'Slow' }, text: 'Si impactas y haces daño, la velocidad de la criatura se reduce 10 pies hasta el inicio de tu próximo turno (no acumulable).' },
  topple: { name: { es: 'Derribar', en: 'Topple' }, text: 'Si impactas, la criatura hace una salvación de Constitución (CD 8 + modificador del ataque + competencia) o queda Derribada.' },
  vex: { name: { es: 'Incordiar', en: 'Vex' }, text: 'Si impactas y haces daño, tienes ventaja en tu siguiente tirada de ataque contra esa criatura antes del final de tu próximo turno.' },
}

export const FEATURE_CATEGORIES: Record<FeatureCategory, string> = {
  classFeature: 'Rasgos de clase',
  subclassFeature: 'Rasgos de subclase',
  invocation: 'Invocaciones',
  feat: 'Dotes',
  species: 'Rasgos de especie',
  background: 'Trasfondo',
  other: 'Otras habilidades',
}

export const CONDITIONS: { id: string; name: BiName; text: string }[] = [
  { id: 'blinded', name: { es: 'Cegado', en: 'Blinded' }, text: 'No puedes ver; fallas pruebas que requieran vista. Tus ataques tienen desventaja; los ataques contra ti, ventaja.' },
  { id: 'charmed', name: { es: 'Hechizado', en: 'Charmed' }, text: 'No puedes atacar ni dañar al hechizador. Él tiene ventaja en pruebas de interacción social contigo.' },
  { id: 'deafened', name: { es: 'Ensordecido', en: 'Deafened' }, text: 'No puedes oír; fallas pruebas que requieran oído.' },
  { id: 'frightened', name: { es: 'Asustado', en: 'Frightened' }, text: 'Desventaja en pruebas de característica y ataques mientras veas la fuente del miedo; no puedes acercarte voluntariamente a ella.' },
  { id: 'grappled', name: { es: 'Agarrado', en: 'Grappled' }, text: 'Velocidad 0. Desventaja en ataques contra objetivos que no sean quien te agarra. Quien te agarra puede moverte.' },
  { id: 'incapacitated', name: { es: 'Incapacitado', en: 'Incapacitated' }, text: 'No puedes realizar acciones, acciones adicionales ni reacciones. Pierdes la concentración. No puedes hablar. Desventaja en iniciativa.' },
  { id: 'invisible', name: { es: 'Invisible', en: 'Invisible' }, text: 'Ventaja en iniciativa. No te afectan efectos que requieran verte. Tus ataques tienen ventaja; los ataques contra ti, desventaja.' },
  { id: 'paralyzed', name: { es: 'Paralizado', en: 'Paralyzed' }, text: 'Incapacitado, velocidad 0. Fallas salvaciones de FUE y DES. Ataques contra ti con ventaja; impactos a 5 pies son críticos.' },
  { id: 'petrified', name: { es: 'Petrificado', en: 'Petrified' }, text: 'Transformado en sustancia inanimada. Incapacitado, velocidad 0, resistencia a todo daño, inmune a veneno.' },
  { id: 'poisoned', name: { es: 'Envenenado', en: 'Poisoned' }, text: 'Desventaja en tiradas de ataque y pruebas de característica.' },
  { id: 'prone', name: { es: 'Derribado', en: 'Prone' }, text: 'Solo puedes arrastrarte o levantarte (mitad de velocidad). Desventaja en tus ataques. Ataques a 5 pies contra ti con ventaja; más lejos, con desventaja.' },
  { id: 'restrained', name: { es: 'Apresado', en: 'Restrained' }, text: 'Velocidad 0. Tus ataques con desventaja; los ataques contra ti con ventaja. Desventaja en salvaciones de DES.' },
  { id: 'stunned', name: { es: 'Aturdido', en: 'Stunned' }, text: 'Incapacitado. Fallas salvaciones de FUE y DES. Ataques contra ti con ventaja.' },
  { id: 'unconscious', name: { es: 'Inconsciente', en: 'Unconscious' }, text: 'Incapacitado y Derribado, sueltas lo que sostienes. Fallas salvaciones de FUE y DES. Ataques con ventaja; impactos a 5 pies son críticos.' },
]

export const ALIGNMENTS = [
  'Legal bueno', 'Neutral bueno', 'Caótico bueno', 'Legal neutral', 'Neutral',
  'Caótico neutral', 'Legal malvado', 'Neutral malvado', 'Caótico malvado',
]

export const DAMAGE_TYPES = [
  'ácido', 'contundente', 'cortante', 'fuego', 'frío', 'fuerza', 'necrótico', 'perforante',
  'psíquico', 'radiante', 'relámpago', 'trueno', 'veneno',
]
