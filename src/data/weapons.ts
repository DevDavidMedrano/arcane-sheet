// Armas del Player's Handbook 2024 / SRD 5.2, con su propiedad de Maestría.
import type { Weapon, WeaponCategory, WeaponMastery } from '../domain/types'

type Row = [id: string, es: string, en: string, dmg: string, type: string, props: string, mastery: WeaponMastery, lb: number, gp: number, extra?: { versatile?: string; range?: [number, number]; reach?: boolean }]

const P = 'perforante', C = 'cortante', B = 'contundente'

const make = (category: WeaponCategory, rows: Row[]): Weapon[] =>
  rows.map(([id, es, en, damage, damageType, props, mastery, weightLb, priceGp, extra]) => ({
    id: `srd-w-${id}`,
    name: { es, en },
    category,
    damage,
    damageType,
    versatile: extra?.versatile,
    properties: props ? props.split(', ') : [],
    range: extra?.range ? { normal: extra.range[0], long: extra.range[1] } : undefined,
    reach: extra?.reach,
    mastery,
    weightLb,
    priceGp,
    source: 'SRD 5.2',
    edition: '2024',
  }))

export const WEAPONS: Weapon[] = [
  ...make('simpleMelee', [
    ['club', 'Clava', 'Club', '1d4', B, 'Ligera', 'slow', 2, 0.1],
    ['dagger', 'Daga', 'Dagger', '1d4', P, 'Sutil, Ligera, Arrojadiza (20/60)', 'nick', 1, 2, { range: [20, 60] }],
    ['greatclub', 'Gran Clava', 'Greatclub', '1d8', B, 'A dos manos', 'push', 10, 0.2],
    ['handaxe', 'Hacha de Mano', 'Handaxe', '1d6', C, 'Ligera, Arrojadiza (20/60)', 'vex', 2, 5, { range: [20, 60] }],
    ['javelin', 'Jabalina', 'Javelin', '1d6', P, 'Arrojadiza (30/120)', 'slow', 2, 0.5, { range: [30, 120] }],
    ['light-hammer', 'Martillo Ligero', 'Light Hammer', '1d4', B, 'Ligera, Arrojadiza (20/60)', 'nick', 2, 2, { range: [20, 60] }],
    ['mace', 'Maza', 'Mace', '1d6', B, '', 'sap', 4, 5],
    ['quarterstaff', 'Bastón', 'Quarterstaff', '1d6', B, 'Versátil (1d8)', 'topple', 4, 0.2, { versatile: '1d8' }],
    ['sickle', 'Hoz', 'Sickle', '1d4', C, 'Ligera', 'nick', 2, 1],
    ['spear', 'Lanza', 'Spear', '1d6', P, 'Arrojadiza (20/60), Versátil (1d8)', 'sap', 3, 1, { versatile: '1d8', range: [20, 60] }],
  ]),
  ...make('simpleRanged', [
    ['dart', 'Dardo', 'Dart', '1d4', P, 'Sutil, Arrojadiza (20/60)', 'vex', 0.25, 0.05, { range: [20, 60] }],
    ['light-crossbow', 'Ballesta Ligera', 'Light Crossbow', '1d8', P, 'Munición (80/320; virote), Carga, A dos manos', 'slow', 5, 25, { range: [80, 320] }],
    ['shortbow', 'Arco Corto', 'Shortbow', '1d6', P, 'Munición (80/320; flecha), A dos manos', 'vex', 2, 25, { range: [80, 320] }],
    ['sling', 'Honda', 'Sling', '1d4', B, 'Munición (30/120; bala)', 'slow', 0, 0.1, { range: [30, 120] }],
  ]),
  ...make('martialMelee', [
    ['battleaxe', 'Hacha de Batalla', 'Battleaxe', '1d8', C, 'Versátil (1d10)', 'topple', 4, 10, { versatile: '1d10' }],
    ['flail', 'Mangual', 'Flail', '1d8', B, '', 'sap', 2, 10],
    ['glaive', 'Guja', 'Glaive', '1d10', C, 'Pesada, Alcance, A dos manos', 'graze', 6, 20, { reach: true }],
    ['greataxe', 'Gran Hacha', 'Greataxe', '1d12', C, 'Pesada, A dos manos', 'cleave', 7, 30],
    ['greatsword', 'Espadón', 'Greatsword', '2d6', C, 'Pesada, A dos manos', 'graze', 6, 50],
    ['halberd', 'Alabarda', 'Halberd', '1d10', C, 'Pesada, Alcance, A dos manos', 'cleave', 6, 20, { reach: true }],
    ['lance', 'Lanza de Caballería', 'Lance', '1d10', P, 'Pesada, Alcance, A dos manos (salvo montado)', 'topple', 6, 10, { reach: true }],
    ['longsword', 'Espada Larga', 'Longsword', '1d8', C, 'Versátil (1d10)', 'sap', 3, 15, { versatile: '1d10' }],
    ['maul', 'Mazo', 'Maul', '2d6', B, 'Pesada, A dos manos', 'topple', 10, 10],
    ['morningstar', 'Lucero del Alba', 'Morningstar', '1d8', P, '', 'sap', 4, 15],
    ['pike', 'Pica', 'Pike', '1d10', P, 'Pesada, Alcance, A dos manos', 'push', 18, 5, { reach: true }],
    ['rapier', 'Estoque', 'Rapier', '1d8', P, 'Sutil', 'vex', 2, 25],
    ['scimitar', 'Cimitarra', 'Scimitar', '1d6', C, 'Sutil, Ligera', 'nick', 3, 25],
    ['shortsword', 'Espada Corta', 'Shortsword', '1d6', P, 'Sutil, Ligera', 'vex', 2, 10],
    ['trident', 'Tridente', 'Trident', '1d8', P, 'Arrojadiza (20/60), Versátil (1d10)', 'topple', 4, 5, { versatile: '1d10', range: [20, 60] }],
    ['warhammer', 'Martillo de Guerra', 'Warhammer', '1d8', B, 'Versátil (1d10)', 'push', 5, 15, { versatile: '1d10' }],
    ['war-pick', 'Pico de Guerra', 'War Pick', '1d8', P, 'Versátil (1d10)', 'sap', 2, 5, { versatile: '1d10' }],
    ['whip', 'Látigo', 'Whip', '1d4', C, 'Sutil, Alcance', 'slow', 3, 2, { reach: true }],
  ]),
  ...make('martialRanged', [
    ['blowgun', 'Cerbatana', 'Blowgun', '1', P, 'Munición (25/100; aguja), Carga', 'vex', 1, 10, { range: [25, 100] }],
    ['hand-crossbow', 'Ballesta de Mano', 'Hand Crossbow', '1d6', P, 'Munición (30/120; virote), Ligera, Carga', 'vex', 3, 75, { range: [30, 120] }],
    ['heavy-crossbow', 'Ballesta Pesada', 'Heavy Crossbow', '1d10', P, 'Munición (100/400; virote), Pesada, Carga, A dos manos', 'push', 18, 50, { range: [100, 400] }],
    ['longbow', 'Arco Largo', 'Longbow', '1d8', P, 'Munición (150/600; flecha), Pesada, A dos manos', 'slow', 2, 50, { range: [150, 600] }],
    ['musket', 'Mosquete', 'Musket', '1d12', P, 'Munición (40/120; bala), Carga, A dos manos', 'slow', 10, 500, { range: [40, 120] }],
    ['pistol', 'Pistola', 'Pistol', '1d10', P, 'Munición (30/90; bala), Carga', 'vex', 3, 250, { range: [30, 90] }],
  ]),
]

export const WEAPON_CATEGORY_NAMES: Record<WeaponCategory, string> = {
  simpleMelee: 'Sencilla cuerpo a cuerpo',
  simpleRanged: 'Sencilla a distancia',
  martialMelee: 'Marcial cuerpo a cuerpo',
  martialRanged: 'Marcial a distancia',
}
