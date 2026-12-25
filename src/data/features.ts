// Rasgos, dotes e invocaciones (reglas 2024). Resúmenes en español.
import type { Feature, Item } from '../domain/types'
import { FEATS } from './feats'

type F = Omit<Feature, 'source' | 'edition'> & { source?: string }
const f = (x: F): Feature => ({ source: 'PHB 2024', edition: '2024', ...x })

export const FEATURES: Feature[] = [
  // ----- Rasgos de clase frecuentes -----
  f({ id: 'srd-f-rage', name: { es: 'Furia', en: 'Rage' }, category: 'classFeature', className: 'Bárbaro', levelRequired: 1, activation: 'Acción adicional', duration: 'Hasta el final de tu siguiente turno (prorrogable hasta 10 min)', usesMax: 2, recovery: 'long', source: 'SRD 5.2',
    description: 'Sin armadura pesada: resistencia al daño contundente, cortante y perforante; bonificador al daño con ataques de Fuerza; ventaja en pruebas y salvaciones de Fuerza; no puedes concentrarte ni lanzar conjuros. Recuperas un uso con un descanso corto y todos con uno largo. Usos según nivel de Bárbaro (2 a 6).' }),
  f({ id: 'srd-f-second-wind', name: { es: 'Nuevas Energías', en: 'Second Wind' }, category: 'classFeature', className: 'Guerrero', levelRequired: 1, activation: 'Acción adicional', usesMax: 2, recovery: 'long', source: 'SRD 5.2',
    description: 'Recuperas 1d10 + tu nivel de Guerrero en Puntos de Golpe. Recuperas un uso con un descanso corto y todos con uno largo (2 usos, 3 a nivel 4, 4 a nivel 10).' }),
  f({ id: 'srd-f-action-surge', name: { es: 'Oleada de Acción', en: 'Action Surge' }, category: 'classFeature', className: 'Guerrero', levelRequired: 2, activation: 'Sin acción, en tu turno', usesMax: 1, recovery: 'short', source: 'SRD 5.2',
    description: 'Realizas una acción adicional en tu turno, salvo la acción de Magia. Dos usos a partir de nivel 17 (solo uno por turno).' }),
  f({ id: 'srd-f-sneak-attack', name: { es: 'Ataque Furtivo', en: 'Sneak Attack' }, category: 'classFeature', className: 'Pícaro', levelRequired: 1, recovery: 'none', source: 'SRD 5.2',
    description: 'Una vez por turno, haces daño adicional (1d6 a nivel 1, +1d6 cada dos niveles) a una criatura que impactes con un arma Sutil o a distancia si tienes ventaja, o si un aliado está a 5 pies del objetivo y no tienes desventaja.' }),
  f({ id: 'srd-f-bardic-inspiration', name: { es: 'Inspiración Bárdica', en: 'Bardic Inspiration' }, category: 'classFeature', className: 'Bardo', levelRequired: 1, activation: 'Acción adicional', range: '60 pies', usesFormula: 'cha', recovery: 'long', source: 'SRD 5.2',
    description: 'Das a una criatura un dado de Inspiración Bárdica (d6; d8 a nivel 5, d10 a 10, d12 a 15) durante 1 hora. Puede sumarlo a una prueba de d20 fallida. Usos = mod. de Carisma; se recuperan con descanso largo (y corto desde nivel 5, Fuente de inspiración).' }),
  f({ id: 'srd-f-channel-divinity', name: { es: 'Canalizar Divinidad', en: 'Channel Divinity' }, category: 'classFeature', className: 'Clérigo / Paladín', levelRequired: 2, usesMax: 2, recovery: 'short', source: 'SRD 5.2',
    description: 'Canalizas energía divina para efectos como Chispa divina o Expulsar muertos vivientes. Recuperas un uso con un descanso corto y todos con uno largo.' }),
  f({ id: 'srd-f-wild-shape', name: { es: 'Forma Salvaje', en: 'Wild Shape' }, category: 'classFeature', className: 'Druida', levelRequired: 2, activation: 'Acción adicional', usesMax: 2, recovery: 'long', source: 'SRD 5.2',
    description: 'Adoptas la forma de una Bestia que hayas aprendido. Obtienes PG temporales iguales a tu nivel de Druida. Recuperas un uso con un descanso corto y todos con uno largo.' }),
  f({ id: 'srd-f-lay-on-hands', name: { es: 'Imposición de Manos', en: 'Lay On Hands' }, category: 'classFeature', className: 'Paladín', levelRequired: 1, activation: 'Acción adicional', usesMax: 5, recovery: 'long', source: 'SRD 5.2',
    description: 'Tienes una reserva de curación igual a 5 × tu nivel de Paladín. Tocas a una criatura y le restauras PG de la reserva; con 5 puntos puedes eliminar la condición Envenenado.' }),
  f({ id: 'srd-f-focus', name: { es: 'Puntos de Concentración', en: 'Focus Points' }, category: 'classFeature', className: 'Monje', levelRequired: 2, usesMax: 2, recovery: 'short', source: 'SRD 5.2',
    description: 'Tienes puntos de Concentración iguales a tu nivel de Monje para Ráfaga de golpes, Defensa paciente y Paso del viento. Se recuperan con un descanso corto o largo.' }),
  f({ id: 'srd-f-sorcery-points', name: { es: 'Puntos de Hechicería', en: 'Sorcery Points' }, category: 'classFeature', className: 'Hechicero', levelRequired: 2, usesMax: 2, recovery: 'long', source: 'SRD 5.2',
    description: 'Tienes puntos de hechicería iguales a tu nivel de Hechicero. Puedes convertirlos en ranuras de conjuro, usar Metamagia o recuperarlos al convertir ranuras.' }),
  f({ id: 'srd-f-arcane-recovery', name: { es: 'Recuperación Arcana', en: 'Arcane Recovery' }, category: 'classFeature', className: 'Mago', levelRequired: 1, usesMax: 1, recovery: 'long', source: 'SRD 5.2',
    description: 'Al terminar un descanso corto, recuperas ranuras gastadas cuyo nivel combinado sea como máximo la mitad de tu nivel de Mago (redondeo arriba); ninguna de nivel 6 o superior. Una vez por descanso largo.' }),
  f({ id: 'srd-f-magical-cunning', name: { es: 'Astucia Mágica', en: 'Magical Cunning' }, category: 'classFeature', className: 'Brujo', levelRequired: 2, activation: 'Rito de 1 minuto', usesMax: 1, recovery: 'long', source: 'SRD 5.2',
    description: 'Realizas un rito esotérico de 1 minuto y recuperas ranuras de Magia de pacto gastadas hasta la mitad de tu máximo (redondeo arriba). Una vez por descanso largo.' }),
  f({ id: 'srd-f-pact-magic', name: { es: 'Magia de Pacto', en: 'Pact Magic' }, category: 'classFeature', className: 'Brujo', levelRequired: 1, recovery: 'none', source: 'SRD 5.2',
    description: 'Tus ranuras de Magia de pacto son todas del mismo nivel y se recuperan con un descanso corto o largo. Usas Carisma como atributo de lanzamiento.' }),

  f({ id: 'srd-f-eldritch-invocations', name: { es: 'Invocaciones Sobrenaturales', en: 'Eldritch Invocations' }, category: 'classFeature', className: 'Brujo', levelRequired: 1, source: 'SRD 5.2',
    description: 'Obtienes invocaciones: fragmentos de conocimiento prohibido que otorgan habilidades mágicas permanentes. Debes cumplir sus requisitos. Al subir de nivel de Brujo puedes cambiar una por otra válida, salvo que sea requisito de otra. El número aumenta según la tabla del Brujo.' }),

  // ----- Brujo: Gran Antiguo -----
  f({ id: 'phb-f-awakened-mind', name: { es: 'Mente Despertada', en: 'Awakened Mind' }, category: 'subclassFeature', className: 'Brujo', subclass: 'Patrón Gran Antiguo', levelRequired: 3, range: 'Millas iguales a tu mod. de Carisma', duration: 'Minutos iguales a tu nivel de Brujo', activation: 'Acción adicional',
    description: 'Formas un vínculo telepático con una criatura que veas a 30 pies. Podéis hablar telepáticamente mientras estéis a una distancia en millas igual a tu modificador de Carisma (mínimo 1). No necesitáis compartir idioma.' }),
  f({ id: 'phb-f-psychic-spells', name: { es: 'Conjuros Psíquicos', en: 'Psychic Spells' }, category: 'subclassFeature', className: 'Brujo', subclass: 'Patrón Gran Antiguo', levelRequired: 3,
    description: 'Al lanzar un conjuro de Brujo que haga daño, puedes cambiar el tipo de daño a psíquico. Al lanzar un conjuro de Encantamiento o Ilusión de Brujo, puedes hacerlo sin componentes verbales ni somáticos.' }),
  f({ id: 'phb-f-clairvoyant-combatant', name: { es: 'Combatiente Clarividente', en: 'Clairvoyant Combatant' }, category: 'subclassFeature', className: 'Brujo', subclass: 'Patrón Gran Antiguo', levelRequired: 6, save: 'SAB', usesMax: 1, recovery: 'short',
    description: 'Al formar el vínculo de Mente despertada, puedes forzar a la criatura a hacer una salvación de Sabiduría. Si falla, mientras dure el vínculo tiene desventaja en ataques contra ti y tú tienes ventaja en ataques contra ella. Una vez por descanso corto o largo, o gastando una ranura de Magia de pacto.' }),

  f({ id: 'phb-f-goo-spells', name: { es: 'Conjuros del Gran Antiguo', en: 'Great Old One Spells' }, category: 'subclassFeature', className: 'Brujo', subclass: 'Patrón Gran Antiguo', levelRequired: 3,
    description: 'Siempre tienes preparados: nivel 3 de Brujo: Detectar pensamientos, Susurros disonantes, Fuerza fantasmal, Risa horrible de Tasha; nivel 5: Clarividencia, Hambre de Hadar; nivel 7: Confusión, Invocar aberración; nivel 9: Modificar recuerdo, Telequinesis. No cuentan para tu límite de conjuros preparados.' }),

  // ----- Invocaciones sobrenaturales -----
  f({ id: 'phb-i-pact-tome', name: { es: 'Pacto del Tomo', en: 'Pact of the Tome' }, category: 'invocation', className: 'Brujo', levelRequired: 1,
    description: 'Creas un Libro de las sombras al terminar un descanso corto o largo. Contiene tres trucos y dos conjuros de nivel 1 con la etiqueta Ritual de cualquier clase; los tienes preparados y puedes usar el libro como canalizador.' }),
  f({ id: 'phb-i-pact-chain', name: { es: 'Pacto de la Cadena', en: 'Pact of the Chain' }, category: 'invocation', className: 'Brujo', levelRequired: 1,
    description: 'Aprendes Encontrar familiar y puedes lanzarlo como acción de Magia sin gastar ranura. Tu familiar puede adoptar formas especiales (diablillo, pseudodragón, quasit, esfinge de las maravillas, sprite, serpiente venenosa…). Al hacer la acción de Ataque, puedes renunciar a un ataque para que el familiar ataque con su reacción.' }),
  f({ id: 'phb-i-devils-sight', name: { es: 'Vista del Diablo', en: "Devil's Sight" }, category: 'invocation', className: 'Brujo', levelRequired: 2, range: '120 pies',
    description: 'Puedes ver con normalidad en luz tenue y en oscuridad, tanto mágica como no mágica, hasta 120 pies.' }),
  f({ id: 'phb-i-one-with-shadows', name: { es: 'Uno con las Sombras', en: 'One with Shadows' }, category: 'invocation', className: 'Brujo', levelRequired: 5, activation: 'Acción de Magia',
    description: 'Mientras estás en una zona de luz tenue u oscuridad, puedes lanzar Invisibilidad sobre ti mismo sin gastar ranura de conjuro.' }),
  f({ id: 'phb-i-agonizing-blast', name: { es: 'Explosión Agonizante', en: 'Agonizing Blast' }, category: 'invocation', className: 'Brujo', levelRequired: 2, prerequisites: 'Un truco de Brujo que haga daño',
    description: 'Elige un truco de Brujo que haga daño. Sumas tu modificador de Carisma a las tiradas de daño de ese truco (en Explosión sobrenatural, a cada rayo). Puedes elegir esta invocación varias veces con trucos distintos.' }),
  f({ id: 'phb-i-investment-chain', name: { es: 'Inversión del Maestro de la Cadena', en: 'Investment of the Chain Master' }, category: 'invocation', className: 'Brujo', levelRequired: 5, prerequisites: 'Pacto de la Cadena',
    description: 'Tu familiar obtiene velocidad de vuelo o nado de 40 pies; puedes ordenarle atacar con una acción adicional; sus ataques hacen daño necrótico o radiante si quieres y usan tu CD de conjuros; cuando recibe daño, puedes usar tu reacción para darle resistencia a ese daño.' }),
  f({ id: 'phb-i-eldritch-mind', name: { es: 'Mente Sobrenatural', en: 'Eldritch Mind' }, category: 'invocation', className: 'Brujo', levelRequired: 1,
    description: 'Tienes ventaja en las salvaciones de Constitución para mantener la concentración.' }),
  f({ id: 'phb-i-repelling-blast', name: { es: 'Explosión Repulsora', en: 'Repelling Blast' }, category: 'invocation', className: 'Brujo', levelRequired: 2, prerequisites: 'Un truco de Brujo que requiera tirada de ataque',
    description: 'Cuando impactas a una criatura Grande o menor con ese truco, puedes empujarla hasta 10 pies en línea recta alejándola de ti.' }),

  // ----- Dotes de origen -----
  f({ id: 'srd-feat-alert', name: { es: 'Alerta', en: 'Alert' }, category: 'feat', featType: 'origin', prerequisites: 'Dote de origen', source: 'SRD 5.2',
    description: 'Sumas tu bonificador de competencia a la iniciativa. Justo después de tirar iniciativa puedes intercambiarla con un aliado voluntario (ninguno Incapacitado).' }),
  f({ id: 'srd-feat-lucky', name: { es: 'Afortunado', en: 'Lucky' }, category: 'feat', featType: 'origin', prerequisites: 'Dote de origen', usesFormula: 'prof', recovery: 'long', source: 'PHB 2024',
    description: 'Tienes puntos de Suerte iguales a tu bonificador de competencia. Gasta uno para tener ventaja en una prueba de d20, o para imponer desventaja a una tirada de ataque contra ti.' }),
  f({ id: 'srd-feat-tough', name: { es: 'Duro', en: 'Tough' }, category: 'feat', featType: 'origin', prerequisites: 'Dote de origen', source: 'PHB 2024',
    description: 'Tu máximo de Puntos de Golpe aumenta en el doble de tu nivel de personaje al obtener la dote, y en 2 más cada vez que subas de nivel.' }),
  f({ id: 'srd-feat-magic-initiate', name: { es: 'Iniciado en la Magia', en: 'Magic Initiate' }, category: 'feat', featType: 'origin', prerequisites: 'Dote de origen', usesMax: 1, recovery: 'long', source: 'SRD 5.2',
    description: 'Elige Clérigo, Druida o Mago. Aprendes dos trucos y un conjuro de nivel 1 de esa lista; puedes lanzar el de nivel 1 una vez sin ranura por descanso largo, y también con tus ranuras.' }),
  f({ id: 'srd-feat-skilled', name: { es: 'Habilidoso', en: 'Skilled' }, category: 'feat', featType: 'origin', prerequisites: 'Dote de origen', source: 'SRD 5.2',
    description: 'Obtienes competencia en cualquier combinación de tres habilidades o herramientas. Puedes elegirla varias veces.' }),
  f({ id: 'srd-feat-savage-attacker', name: { es: 'Atacante Salvaje', en: 'Savage Attacker' }, category: 'feat', featType: 'origin', prerequisites: 'Dote de origen', source: 'SRD 5.2',
    description: 'Una vez por turno, al impactar con un arma, puedes tirar dos veces los dados de daño del arma y usar cualquiera de los resultados.' }),
  f({ id: 'phb-feat-healer', name: { es: 'Sanador', en: 'Healer' }, category: 'feat', featType: 'origin', prerequisites: 'Dote de origen',
    description: 'Con la acción de Utilizar un objeto y un botiquín, una criatura puede gastar un Dado de Golpe y recuperar PG (sumando tu bonificador de competencia). Al tirar dados para curar con un conjuro o esta dote, repites los 1.' }),
  f({ id: 'phb-feat-tavern-brawler', name: { es: 'Camorrista', en: 'Tavern Brawler' }, category: 'feat', featType: 'origin', prerequisites: 'Dote de origen',
    description: 'Tus impactos sin armas hacen 1d4 + mod. de Fuerza; repites los 1 de daño; tienes competencia con armas improvisadas; una vez por turno, al impactar sin armas puedes empujar 5 pies.' }),
  f({ id: 'phb-feat-crafter', name: { es: 'Artífice', en: 'Crafter' }, category: 'feat', featType: 'origin', prerequisites: 'Dote de origen',
    description: 'Competencia con tres herramientas de artesano, 20 % de descuento en objetos no mágicos y puedes fabricar ciertos objetos al terminar un descanso largo.' }),
  f({ id: 'phb-feat-musician', name: { es: 'Músico', en: 'Musician' }, category: 'feat', featType: 'origin', prerequisites: 'Dote de origen',
    description: 'Competencia con tres instrumentos. Al terminar un descanso corto o largo, puedes tocar y dar Inspiración heroica a tantos aliados como tu bonificador de competencia.' }),
  f({ id: 'srd-feat-war-caster', name: { es: 'Lanzador de Guerra', en: 'War Caster' }, category: 'feat', featType: 'general', levelRequired: 4, prerequisites: 'Nivel 4+, rasgo de Lanzamiento de conjuros o Magia de pacto', source: 'PHB 2024',
    description: '+1 a INT, SAB o CAR. Ventaja en salvaciones de Constitución para mantener la concentración. Puedes lanzar un conjuro como ataque de oportunidad. Puedes realizar componentes somáticos con las manos ocupadas.' }),

  // ----- Especie -----
  f({ id: 'phb-sp-resourceful', name: { es: 'Ingenioso', en: 'Resourceful' }, category: 'species', className: 'Humano',
    description: 'Obtienes Inspiración heroica cada vez que terminas un descanso largo.' }),
  f({ id: 'phb-sp-skillful', name: { es: 'Hábil', en: 'Skillful' }, category: 'species', className: 'Humano',
    description: 'Obtienes competencia en una habilidad de tu elección.' }),
  f({ id: 'phb-sp-versatile', name: { es: 'Versátil', en: 'Versatile' }, category: 'species', className: 'Humano',
    description: 'Obtienes una dote de origen de tu elección.' }),
  f({ id: 'phb-sp-relentless', name: { es: 'Aguante Implacable', en: 'Relentless Endurance' }, category: 'species', className: 'Orco', usesMax: 1, recovery: 'long',
    description: 'Cuando quedas a 0 PG sin morir en el acto, puedes pasar a 1 PG. Una vez por descanso largo.' }),

  // ----- Dotes generales, estilos de combate y dones épicos -----
  ...FEATS,
]

export const ITEMS: Item[] = [
  { id: 'srd-i-leather', name: { es: 'Armadura de Cuero', en: 'Leather Armor' }, category: 'Armadura ligera', weightLb: 10, priceGp: 10, description: 'CA 11 + mod. de Destreza.', source: 'SRD 5.2', edition: '2024' },
  { id: 'srd-i-studded', name: { es: 'Cuero Tachonado', en: 'Studded Leather Armor' }, category: 'Armadura ligera', weightLb: 13, priceGp: 45, description: 'CA 12 + mod. de Destreza.', source: 'SRD 5.2', edition: '2024' },
  { id: 'srd-i-chain-shirt', name: { es: 'Camisote de Mallas', en: 'Chain Shirt' }, category: 'Armadura intermedia', weightLb: 20, priceGp: 50, description: 'CA 13 + mod. de Destreza (máx. 2).', source: 'SRD 5.2', edition: '2024' },
  { id: 'srd-i-breastplate', name: { es: 'Coraza', en: 'Breastplate' }, category: 'Armadura intermedia', weightLb: 20, priceGp: 400, description: 'CA 14 + mod. de Destreza (máx. 2).', source: 'SRD 5.2', edition: '2024' },
  { id: 'srd-i-half-plate', name: { es: 'Semiplacas', en: 'Half Plate Armor' }, category: 'Armadura intermedia', weightLb: 40, priceGp: 750, description: 'CA 15 + mod. de Destreza (máx. 2). Desventaja en Sigilo.', source: 'SRD 5.2', edition: '2024' },
  { id: 'srd-i-chain-mail', name: { es: 'Cota de Mallas', en: 'Chain Mail' }, category: 'Armadura pesada', weightLb: 55, priceGp: 75, description: 'CA 16. Requiere FUE 13. Desventaja en Sigilo.', source: 'SRD 5.2', edition: '2024' },
  { id: 'srd-i-plate', name: { es: 'Armadura de Placas', en: 'Plate Armor' }, category: 'Armadura pesada', weightLb: 65, priceGp: 1500, description: 'CA 18. Requiere FUE 15. Desventaja en Sigilo.', source: 'SRD 5.2', edition: '2024' },
  { id: 'srd-i-shield', name: { es: 'Escudo', en: 'Shield' }, category: 'Escudo', weightLb: 6, priceGp: 10, description: '+2 a la CA.', source: 'SRD 5.2', edition: '2024' },
  { id: 'srd-i-potion-healing', name: { es: 'Poción de Curación', en: 'Potion of Healing' }, category: 'Poción', weightLb: 0.5, priceGp: 50, description: 'Con una acción adicional, recuperas 2d4 + 2 PG.', source: 'SRD 5.2', edition: '2024' },
  { id: 'srd-i-explorers-pack', name: { es: 'Equipo de Explorador', en: "Explorer's Pack" }, category: 'Equipo', weightLb: 55, priceGp: 10, description: 'Mochila, saco de dormir, 2 odres, 10 días de raciones, aceite, yesquero, cuerda de cáñamo de 50 pies.', source: 'SRD 5.2', edition: '2024' },
  { id: 'srd-i-arcane-focus', name: { es: 'Canalizador Arcano', en: 'Arcane Focus' }, category: 'Canalizador', weightLb: 1, priceGp: 10, description: 'Orbe, cristal, vara, bastón o varita. Sustituye componentes materiales sin coste.', source: 'SRD 5.2', edition: '2024' },
  { id: 'srd-i-healers-kit', name: { es: 'Botiquín', en: "Healer's Kit" }, category: 'Equipo', weightLb: 3, priceGp: 5, charges: 10, description: '10 usos. Con la acción de Utilizar un objeto, estabilizas a una criatura con 0 PG sin prueba.', source: 'SRD 5.2', edition: '2024' },
  { id: 'srd-i-rope', name: { es: 'Cuerda (50 pies)', en: 'Rope' }, category: 'Equipo', weightLb: 5, priceGp: 1, description: 'Atar a una criatura requiere una prueba (CD 15 para liberarse).', source: 'SRD 5.2', edition: '2024' },
  { id: 'srd-i-thieves-tools', name: { es: 'Herramientas de Ladrón', en: "Thieves' Tools" }, category: 'Herramienta', weightLb: 1, priceGp: 25, description: 'Abrir cerraduras (DES) y desactivar trampas.', source: 'SRD 5.2', edition: '2024' },
]
