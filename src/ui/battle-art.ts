/** 喚名戰的圖片登記。主角、對手與背景缺圖時沿用墨線小人。 */
import halfThunderbird_blank from '../../assets/foes/half-thunderbird-blank.webp';
import halfThunderbird_charge from '../../assets/foes/half-thunderbird-charge.webp';
import halfThunderbird_restored from '../../assets/foes/half-thunderbird-restored.webp';
import juvenileHurt from '../../assets/battle/actors/juvenile-hurt.webp';
import juvenileBreath from '../../assets/battle/actors/juvenile-breath.webp';
import dragonHurt from '../../assets/battle/actors/dragon-hurt.webp';
import dragonBreath from '../../assets/battle/actors/dragon-breath.webp';
import sylvieHurt from '../../assets/battle/actors/sylvie-hurt.webp';
import sylvieGuard from '../../assets/battle/actors/sylvie-guard.webp';
import sylvieAttack from '../../assets/battle/actors/sylvie-attack.webp';
import sylvieWindup from '../../assets/battle/actors/sylvie-windup.webp';
import stoneOx_blank from '../../assets/foes/stone-ox-blank.webp';
import stoneOx_charge from '../../assets/foes/stone-ox-charge.webp';
import stoneOx_restored from '../../assets/foes/stone-ox-restored.webp';
import parchmentWyvern_blank from '../../assets/foes/parchment-wyvern-blank.webp';
import parchmentWyvern_charge from '../../assets/foes/parchment-wyvern-charge.webp';
import parchmentWyvern_restored from '../../assets/foes/parchment-wyvern-restored.webp';
import gateGargoyle_blank from '../../assets/foes/gate-gargoyle-blank.webp';
import gateGargoyle_charge from '../../assets/foes/gate-gargoyle-charge.webp';
import gateGargoyle_restored from '../../assets/foes/gate-gargoyle-restored.webp';
import strawGuard_blank from '../../assets/foes/straw-guard-blank.webp';
import strawGuard_charge from '../../assets/foes/straw-guard-charge.webp';
import strawGuard_restored from '../../assets/foes/straw-guard-restored.webp';
import cairnHound_blank from '../../assets/foes/cairn-hound-blank.webp';
import cairnHound_charge from '../../assets/foes/cairn-hound-charge.webp';
import cairnHound_restored from '../../assets/foes/cairn-hound-restored.webp';
import grainMeasure_blank from '../../assets/foes/grain-measure-blank.webp';
import grainMeasure_charge from '../../assets/foes/grain-measure-charge.webp';
import grainMeasure_restored from '../../assets/foes/grain-measure-restored.webp';
import loosePage_blank from '../../assets/foes/loose-page-blank.webp';
import loosePage_charge from '../../assets/foes/loose-page-charge.webp';
import loosePage_restored from '../../assets/foes/loose-page-restored.webp';
import netCrab_blank from '../../assets/foes/net-crab-blank.webp';
import netCrab_charge from '../../assets/foes/net-crab-charge.webp';
import netCrab_restored from '../../assets/foes/net-crab-restored.webp';
import fogBell_blank from '../../assets/foes/fog-bell-blank.webp';
import fogBell_charge from '../../assets/foes/fog-bell-charge.webp';
import fogBell_restored from '../../assets/foes/fog-bell-restored.webp';
import chestMimic_blank from '../../assets/foes/chest-mimic-blank.webp';
import chestMimic_charge from '../../assets/foes/chest-mimic-charge.webp';
import chestMimic_restored from '../../assets/foes/chest-mimic-restored.webp';
import oldTreant_blank from '../../assets/foes/old-treant-blank.webp';
import oldTreant_charge from '../../assets/foes/old-treant-charge.webp';
import oldTreant_restored from '../../assets/foes/old-treant-restored.webp';
import prowSiren_blank from '../../assets/foes/prow-siren-blank.webp';
import prowSiren_charge from '../../assets/foes/prow-siren-charge.webp';
import prowSiren_restored from '../../assets/foes/prow-siren-restored.webp';
import hollowArmor_blank from '../../assets/foes/hollow-armor-blank.webp';
import hollowArmor_charge from '../../assets/foes/hollow-armor-charge.webp';
import hollowArmor_restored from '../../assets/foes/hollow-armor-restored.webp';
import inkWraith_blank from '../../assets/foes/ink-wraith-blank.webp';
import inkWraith_charge from '../../assets/foes/ink-wraith-charge.webp';
import inkWraith_restored from '../../assets/foes/ink-wraith-restored.webp';
import bookworm_blank from '../../assets/foes/bookworm-blank.webp';
import bookworm_charge from '../../assets/foes/bookworm-charge.webp';
import bookworm_restored from '../../assets/foes/bookworm-restored.webp';
import lostCourierHorse_blank from '../../assets/foes/lost-courier-horse-blank.webp';
import lostCourierHorse_charge from '../../assets/foes/lost-courier-horse-charge.webp';
import lostCourierHorse_restored from '../../assets/foes/lost-courier-horse-restored.webp';
import tankardImp_blank from '../../assets/foes/tankard-imp-blank.webp';
import tankardImp_charge from '../../assets/foes/tankard-imp-charge.webp';
import tankardImp_restored from '../../assets/foes/tankard-imp-restored.webp';
import chainedTome_blank from '../../assets/foes/chained-tome-blank.webp';
import chainedTome_charge from '../../assets/foes/chained-tome-charge.webp';
import chainedTome_restored from '../../assets/foes/chained-tome-restored.webp';
import millBlade from '../../assets/items/item-mill-blade.webp';
import ridgeSword from '../../assets/items/item-ridge-sword.webp';
import doorShield from '../../assets/items/item-door-shield.webp';
import weirShield from '../../assets/items/item-weir-shield.webp';
import wheatKnot from '../../assets/items/item-wheat-knot.webp';
import blueQuill from '../../assets/items/item-blue-quill.webp';
import oldCompass from '../../assets/items/item-old-compass.webp';
import roadMap from '../../assets/items/item-road-map.webp';
import lookoutGlass from '../../assets/items/item-lookout-glass.webp';
import woolCape from '../../assets/items/item-wool-cape.webp';
import guardScarf from '../../assets/items/item-guard-scarf.webp';
import sheepBell from '../../assets/items/item-sheep-bell.webp';
import shipBell from '../../assets/items/item-ship-bell.webp';
import type { Perks } from '../engine/gear.ts';
import { itemFileSchema, type Gear } from '../content/schema.ts';
import gearFile from '../content/gear.json';
import { type DragonStage, type SaveData, type Slot } from '../save/types.ts';
import { BACKDROP, LOOK } from './art-list.ts';
import dragonIdle from '../../assets/battle/actors/dragon-idle.webp';
import juvenileIdle from '../../assets/battle/actors/juvenile-idle.webp';
import sylvieIdle from '../../assets/battle/actors/sylvie-idle.webp';

/** 定案身高（公尺）。每公尺的像素數用原圖待機高度換算，各姿勢和裝備共用同一倍率。 */
export const HEIGHT = { sylvie: 1.60, dragon: 0.70, juvenile: 1.50 } as const;
export const ACTOR_ART: Record<string, { perMeter: number; foot: readonly [number, number]; poses: { idle: string } & Record<string, string> }> = {
  sylvie: { perMeter: 850 / HEIGHT.sylvie, foot: [480, 992], poses: { idle: sylvieIdle, windup: sylvieWindup, attack: sylvieAttack, guard: sylvieGuard, hurt: sylvieHurt } },
  dragon: { perMeter: 700 / HEIGHT.dragon, foot: [480, 992], poses: { idle: dragonIdle, breath: dragonBreath, hurt: dragonHurt } },
  juvenile: { perMeter: 840 / HEIGHT.juvenile, foot: [480, 992], poses: { idle: juvenileIdle, breath: juvenileBreath, hurt: juvenileHurt } },
};

/** 目前有圖的龍階段；青年龍以上先沿用少年龍 */
export const dragonActor = (stage: DragonStage): 'dragon' | 'juvenile' => (stage === 'egg' || stage === 'hatchling' ? 'dragon' : 'juvenile');

/** 三個姿勢共用一個外觀。載入不全時整套退回銀白，避免換動作時忽然變色。 */
export function lookTextures(stage: DragonStage, look?: string): [string, string][] {
  if (!look || look === 'silver' || dragonActor(stage) !== 'juvenile') return [];
  const entries: [string, string][] = [];
  for (const pose of ['idle', 'breath', 'hurt']) {
    const url = LOOK[look + '-' + pose];
    if (!url) return [];
    entries.push(['actor-juvenile-' + look + '-' + pose, url]);
  }
  return entries;
}

export function juvenileArt(stage: DragonStage, look: string | undefined, loaded: (key: string) => boolean): string {
  const entries = lookTextures(stage, look);
  return entries.length && entries.every(([key]) => loaded(key)) ? 'actor-juvenile-' + look : 'actor-juvenile';
}

/** 對手姿勢：blank 失名、charge 蓄力、restored 復原 */
export const FOES: Record<string, { blank: string; charge: string; restored: string }> = {
  'half-thunderbird': { blank: halfThunderbird_blank, charge: halfThunderbird_charge, restored: halfThunderbird_restored },
  'stone-ox': { blank: stoneOx_blank, charge: stoneOx_charge, restored: stoneOx_restored },
  'parchment-wyvern': { blank: parchmentWyvern_blank, charge: parchmentWyvern_charge, restored: parchmentWyvern_restored },
  'gate-gargoyle': { blank: gateGargoyle_blank, charge: gateGargoyle_charge, restored: gateGargoyle_restored },
  'straw-guard': { blank: strawGuard_blank, charge: strawGuard_charge, restored: strawGuard_restored },
  'cairn-hound': { blank: cairnHound_blank, charge: cairnHound_charge, restored: cairnHound_restored },
  'grain-measure': { blank: grainMeasure_blank, charge: grainMeasure_charge, restored: grainMeasure_restored },
  'loose-page': { blank: loosePage_blank, charge: loosePage_charge, restored: loosePage_restored },
  'net-crab': { blank: netCrab_blank, charge: netCrab_charge, restored: netCrab_restored },
  'fog-bell': { blank: fogBell_blank, charge: fogBell_charge, restored: fogBell_restored },
  'chest-mimic': { blank: chestMimic_blank, charge: chestMimic_charge, restored: chestMimic_restored },
  'old-treant': { blank: oldTreant_blank, charge: oldTreant_charge, restored: oldTreant_restored },
  'prow-siren': { blank: prowSiren_blank, charge: prowSiren_charge, restored: prowSiren_restored },
  'hollow-armor': { blank: hollowArmor_blank, charge: hollowArmor_charge, restored: hollowArmor_restored },
  'ink-wraith': { blank: inkWraith_blank, charge: inkWraith_charge, restored: inkWraith_restored },
  'bookworm': { blank: bookworm_blank, charge: bookworm_charge, restored: bookworm_restored },
  'lost-courier-horse': { blank: lostCourierHorse_blank, charge: lostCourierHorse_charge, restored: lostCourierHorse_restored },
  'tankard-imp': { blank: tankardImp_blank, charge: tankardImp_charge, restored: tankardImp_restored },
  'chained-tome': { blank: chainedTome_blank, charge: chainedTome_charge, restored: chainedTome_restored },
};
export const SCENES: Record<string, string> = { ...BACKDROP, millstone: BACKDROP['millstone-dawn']! };

export type BattleEquipment = Partial<SaveData['equipment']>;
const icons: Record<string, string> = {
  'mill-blade': millBlade,
  'ridge-sword': ridgeSword,
  'door-shield': doorShield,
  'weir-shield': weirShield,
  'wheat-knot': wheatKnot,
  'blue-quill': blueQuill,
  'old-compass': oldCompass,
  'road-map': roadMap,
  'lookout-glass': lookoutGlass,
  'wool-cape': woolCape,
  'guard-scarf': guardScarf,
  'sheep-bell': sheepBell,
  'ship-bell': shipBell,
};
export const wardrobe = itemFileSchema.parse(gearFile).items
  .filter((g): g is Gear => g.kind === 'gear' && !!icons[g.id])
  .map((g) => ({ ...g, url: icons[g.id]! }));
export type Worn = typeof wardrobe[number];

export function wornItems(gear: BattleEquipment): Worn[] {
  return wardrobe.filter((item) => gear[item.slot] === item.id);
}

/** 舊入口只傳能力總值。只顯示能唯一對應的裝備，不猜測一顆星來自船鐘或飾品。 */
export function outfitFromPerks(perks: Perks): BattleEquipment {
  const outfit: BattleEquipment = {};
  for (const item of wardrobe) {
    const { kind, amount } = item.perk;
    const matches = wardrobe.filter((g) => g.perk.kind === kind && g.perk.amount === amount);
    if (matches.length === 1 && perks[kind] === amount) outfit[item.slot] = item.id;
    if (kind === 'stars' && perks.stars === 2) outfit[item.slot] = item.id;
  }
  return outfit;
}

// 每張姿勢共用 1200 × 1024 畫布。座標量到劍鍔、劍尖、胸針、盾心或頸扣。
type Mount = { x: number; y: number; width: number; angle: number; originX: number; originY: number };
function knight(x: number, y: number, tx: number, ty: number, cx: number, cy: number, sx: number, sy: number, raised = false) {
  return {
    weapon: { x, y, width: Math.hypot(tx-x, ty-y) + 8, angle: Math.atan2(ty-y, tx-x), originX: 0, originY: .5 },
    charm: { x: cx, y: cy, width: 94, angle: 0, originX: .5, originY: .5 },
    shield: { x: sx, y: sy, width: raised ? 300 : 222, angle: raised ? .16 : -.24, originX: .5, originY: .5 },
  };
}
function neck(x: number, y: number, angle: number) {
  return {
    cape: { x, y, width: 344, angle, originX: .746, originY: .173 },
    scarf: { x: x - 16, y: y - 24, width: 292, angle, originX: .64, originY: .32 },
    bell: { x: x + 21, y: y + 25, width: 155, angle: 0, originX: .5, originY: .12 },
  };
}
const mounts: Record<string, Partial<Record<Slot | 'scarf', Mount>>> = {
  'sylvie-idle': knight(599,525,1004,666,498,348,354,500),
  'sylvie-windup': knight(416,171,79,362,580,445,423,452),
  'sylvie-attack': knight(759,658,994,862,562,464,533,506),
  'sylvie-guard': knight(395,404,766,262,490,414,678,469,true),
  'sylvie-hurt': knight(650,653,918,822,535,450,374,532),
  'dragon-idle': neck(548,640,.04),
  'dragon-breath': neck(596,714,.20),
  'dragon-hurt': neck(554,740,-.06),
  'juvenile-idle': neck(748,488,-.06),
  'juvenile-breath': neck(743,624,.39),
  'juvenile-hurt': neck(652,710,.2),
};
export function mountOf(texture: string, item: Worn): Mount | undefined {
  const slot = item.id === 'guard-scarf' ? 'scarf' : item.slot;
  const mount = mounts[texture.replace(/^actor-/, '').replace(/^juvenile-[a-z]+-/, 'juvenile-')]?.[slot];
  if (!mount || slot !== 'weapon') return mount;
  // 商品圖上劍身朝右上方，旋轉後讓劍鍔到劍尖對準底圖。
  const [gx, gy, tx, ty] = item.id === 'mill-blade' ? [151, 363, 470, 32] : [145, 361, 476, 32];
  const dx = tx - gx, dy = ty - gy;
  return {
    ...mount, originX: gx / 512, originY: gy / 512,
    angle: mount.angle - Math.atan2(dy, dx), width: mount.width * 512 / Math.hypot(dx, dy),
  };
}
