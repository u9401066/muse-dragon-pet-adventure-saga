/** 物品圖登記（Codex 交件後在這裡加一行 import）。沒有登記的用下面的墨線圖示 */
import blueQuill from '../../assets/items/item-blue-quill.webp';
import groveHoney from '../../assets/items/item-grove-honey.webp';
import harborFish from '../../assets/items/item-harbor-fish.webp';
import lookoutGlass from '../../assets/items/item-lookout-glass.webp';
import millLoaf from '../../assets/items/item-mill-loaf.webp';
import millWheel from '../../assets/items/item-mill-wheel.webp';
import oldCompass from '../../assets/items/item-old-compass.webp';
import redSail from '../../assets/items/item-red-sail.webp';
import ridgePear from '../../assets/items/item-ridge-pear.webp';
import ridgePine from '../../assets/items/item-ridge-pine.webp';
import roadMap from '../../assets/items/item-road-map.webp';
import starTart from '../../assets/items/item-star-tart.webp';
import towerLamp from '../../assets/items/item-tower-lamp.webp';
import wheatNest from '../../assets/items/item-wheat-nest.webp';
import windChime from '../../assets/items/item-wind-chime.webp';
import proofSlip from '../../assets/items/item-proof-slip.webp';
import soupJar from '../../assets/items/item-soup-jar.webp';
import homingStone from '../../assets/items/item-homing-stone.webp';
import millBlade from '../../assets/items/item-mill-blade.webp';
import ridgeSword from '../../assets/items/item-ridge-sword.webp';
import doorShield from '../../assets/items/item-door-shield.webp';
import weirShield from '../../assets/items/item-weir-shield.webp';
import wheatKnot from '../../assets/items/item-wheat-knot.webp';
import woolCape from '../../assets/items/item-wool-cape.webp';
import guardScarf from '../../assets/items/item-guard-scarf.webp';
import sheepBell from '../../assets/items/item-sheep-bell.webp';
import shipBell from '../../assets/items/item-ship-bell.webp';
import starBerry from '../../assets/items/item-star-berry.webp';
import type { Item } from '../content/schema.ts';
import { dataUri } from './world/figures.ts';

const ART: Record<string, string> = {
  'proof-slip': proofSlip,
  'soup-jar': soupJar,
  'homing-stone': homingStone,
  'mill-blade': millBlade,
  'ridge-sword': ridgeSword,
  'door-shield': doorShield,
  'weir-shield': weirShield,
  'wheat-knot': wheatKnot,
  'wool-cape': woolCape,
  'guard-scarf': guardScarf,
  'sheep-bell': sheepBell,
  'ship-bell': shipBell,
  'star-berry': starBerry,
  'mill-loaf': millLoaf,
  'ridge-pear': ridgePear,
  'harbor-fish': harborFish,
  'grove-honey': groveHoney,
  'star-tart': starTart,
  'wheat-nest': wheatNest,
  'mill-wheel': millWheel,
  'tower-lamp': towerLamp,
  'ridge-pine': ridgePine,
  'wind-chime': windChime,
  'red-sail': redSail,
  'blue-quill': blueQuill,
  'old-compass': oldCompass,
  'road-map': roadMap,
  'lookout-glass': lookoutGlass,
};

const I = '#3a2817';
const svg = (body: string) => dataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="96" height="96"><g stroke="${I}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" fill="none">${body}</g></svg>`);
const ICON: Record<string, string> = {
  weapon: svg('<path d="M35 5l7-1-1 7-21 22-6-6z" fill="#dfe3ea"/><path d="M38 8L18 29" stroke-width="1"/><path d="M10 23l14 14M14 33l-7 7 2 2 7-7" fill="#b78b32"/>'),
  shield: svg('<path d="M24 5l16 5q1 23-16 33Q7 33 8 10z" fill="#b8ab8e"/><path d="M24 5v38M8 20h32" stroke-width="1.4"/><circle cx="24" cy="20" r="4" fill="#b78b32"/>'),
  charm: svg('<path d="M10 6q14 12 28 0" /><path d="M24 13v6"/><circle cx="24" cy="30" r="11" fill="#e7c676"/><path d="M24 23l3 7-3 7-3-7z" fill="#8f2d1b" stroke-width="1.4"/>'),
  cape: svg('<path d="M15 8q9 6 18 0l9 32q-18 6-36 0z" fill="#9c2b26"/><path d="M18 12l-4 27M30 12l4 27M24 13v28" stroke-width="1.2"/><circle cx="24" cy="11" r="3" fill="#e7c676"/>'),
  bell: svg('<path d="M24 6v4M12 34q3-4 3-12 0-12 9-12t9 12q0 8 3 12z" fill="#e2b84f"/><path d="M12 34h24"/><circle cx="24" cy="38" r="3.500" fill="#8a6a2a"/>'),
  hint: svg('<path d="M12 40L30 5l7 4-19 35z" fill="#e6d2a2"/><path d="M29 12l4 2M26 18l4 2M23 24l4 2" stroke-width="1.400"/><path d="M20 30l4 2" stroke="#8f2d1b" stroke-width="3"/>'),
  heal: svg('<path d="M11 20h26l-3 20q-10 4-20 0z" fill="#b8674a"/><path d="M9 16h30v5H9z" fill="#e6d2a2"/><path d="M18 11q-3-3 0-6M25 11q-3-3 0-6M32 11q-3-3 0-6" stroke-width="1.400"/>'),
  home: svg('<path d="M8 30q2-14 16-16 16 0 17 14-2 12-17 12T8 30z" fill="#b8ab8e"/><path d="M18 33v-8l6-5 6 5v8z" fill="#ffd873" stroke-width="1.500"/>'),
  food: svg('<path d="M9 26h30q-2 15-15 15T9 26z" fill="#e6d2a2"/><path d="M13 26q2-12 11-12t11 12z" fill="#c98a4a"/>'),
  decor: svg('<path d="M12 42h24l-3-18H15z" fill="#b8674a"/><path d="M24 24q-12-4-9-15 10 2 9 15 0-14 10-15 1 12-10 15z" fill="#7f8f62"/>'),
};
export const iconOf = (item: Item): string => ART[item.id] ?? ICON[item.kind === 'gear' ? item.slot : item.kind === 'tool' ? item.use : item.kind]!;
export const slotIcon = (slot: string): string => ICON[slot]!;
