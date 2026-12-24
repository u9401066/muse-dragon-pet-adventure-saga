import type { Gear, Item } from '../../../src/content/schema.ts';
import { cursed } from '../../../src/engine/gear.ts';
import { bareSlots, SLOTS, type Slot } from '../../../src/save/types.ts';
import gear from '../../../src/content/gear.json';
import goods from '../../../src/content/items.json';

// 只供試穿，正式部位與能力由主線決定。測試品不流入商店、任務或正式存檔。
const samples: Gear[] = [
  ['helm', '緋羽騎士盔', '紅羽在風裡一動，走散的同伴就知道往哪裡看。', 'time', .06],
  ['armor', '長明銀鎧', '胸口的花紋磨淺了，那是騎士行禮時右手碰到的地方。', 'guard', .05],
  ['gloves', '銀鱗手甲', '指節的薄片一層壓一層，握拳時才看得出像龍鱗。', 'slash', .04],
  ['boots', '遠行長靴', '鞋底縫了兩層皮，山路上的碎石不再扎腳。', 'pace', .07],
  ['belt', '旅人皮帶', '皮帶上最後一個孔，是借給同行的小學徒時打的。', 'guard', .03],
  ['ring', '林間翠戒', '戒面裡夾著一點青苔，對著光看，像極了低語林。', 'time', .04],
  ['crest', '晨星額飾', '額飾的兩側做成小翅膀，剛好繞過幼龍的角。', 'breath', .04],
].map(([slot, name, text, kind, amount]) => ({
  id: 'try-' + slot, kind: 'gear', slot, name, text, price: null, perk: { kind, amount },
} as Gear));

// 每一單位為 100 克，避免反覆存取時出現浮點誤差。
export const LIMIT = 300;
export const weight: Record<string, number> = {
  'try-helm': 16, 'try-armor': 75, 'try-gloves': 9, 'try-boots': 18, 'try-belt': 5, 'try-ring': 1, 'try-crest': 3,
  'mill-blade': 15, 'ridge-sword': 18, 'door-shield': 21, 'weir-shield': 48, 'wheat-knot': 1,
  'blue-quill': 2, 'old-compass': 3, 'road-map': 2, 'lookout-glass': 6, 'wool-cape': 8,
  'guard-scarf': 4, 'sheep-bell': 5, 'ship-bell': 12, 'clinging-ring': 1,
  'star-berry': 1, 'mill-loaf': 4, 'ridge-pear': 2, 'harbor-fish': 3, 'grove-honey': 3, 'star-tart': 3,
  'wheat-nest': 18, 'mill-wheel': 20, 'tower-lamp': 9, 'ridge-pine': 45, 'wind-chime': 12,
  'red-sail': 16, 'proof-slip': 1, 'soup-jar': 8, 'homing-stone': 3,
};
export const kg = (units: number) => String(units / 10);
const catalog = new Map([...goods.items, ...gear.items, ...samples].map(row => [row.id, row as Item]));
export function item(id: string): Item {
  const row = catalog.get(id);
  if (!row || !weight[id]) throw new Error('試玩版缺少資料 ' + id);
  return row;
}
export const slots: Record<Slot, string> = {
  helm:'頭盔', armor:'鎧甲', weapon:'劍', shield:'盾', gloves:'手套', boots:'靴子',
  ring:'戒指', charm:'飾品', belt:'腰帶', cape:'披風', crest:'額飾', bell:'鈴',
};
export type Place = 'bag' | 'vault' | 'worn';
type Stock = Record<string, number>;
export interface Pack { bag: Stock; vault: Stock; worn: ReturnType<typeof bareSlots> }
export function startingPack(): Pack {
  const worn = bareSlots();
  for (const id of ['try-helm','try-armor','try-gloves','try-boots','try-belt','try-ring','try-crest',
    'mill-blade','weir-shield','wheat-knot','wool-cape','sheep-bell']) {
    const g = item(id) as Gear;
    worn[g.slot] = id;
  }
  return { worn, bag: {
    'ridge-sword':1, 'door-shield':1, 'old-compass':1, 'road-map':1, 'tower-lamp':1,
    'ridge-pear':6, 'star-berry':9, 'soup-jar':4, 'harbor-fish':2, 'grove-honey':5,
    'mill-loaf':7, 'star-tart':2, 'proof-slip':3, 'ship-bell':1, 'guard-scarf':1,
  }, vault: {
    'blue-quill':1, 'lookout-glass':1, 'homing-stone':2, 'wheat-nest':1, 'mill-wheel':1,
    'ridge-pine':1, 'wind-chime':1, 'red-sail':1, 'clinging-ring':1,
    'soup-jar':16, 'star-berry':20, 'ridge-pear':5, 'mill-loaf':12,
  } };
}
export const load = (p: Pack) => Object.entries(p.bag).reduce((s,[id,n]) => s + weight[id]! * n, 0);
export type Move = { id: string; from: Place; to: Place; count: number };
type Result = { ok: true; pack: Pack } | { ok: false; reason: string };
const fail = (reason: string): Result => ({ ok:false, reason });
export function move(p: Pack, {id, from, to, count}: Move): Result {
  if (!Object.hasOwn(weight,id) || !Number.isSafeInteger(count) || count < 1 || from === to) return fail('移動的數量有誤。');
  const row = item(id);
  const next = { bag:{...p.bag}, vault:{...p.vault}, worn:{...p.worn} };
  if (from === 'worn' || to === 'worn') {
    if (row.kind !== 'gear' || count !== 1) return fail('只能穿戴一件裝備。');
    const old = p.worn[row.slot];
    if (old && cursed(item(old), [])) return fail('這個部位已被詛咒鎖住。正式遊戲需完成解咒戰，試玩可從說明重設。');
    if (from === 'worn' && old !== id) return fail('尚未穿戴這件裝備。');
    if (to === 'worn' && from !== 'worn' && old) next[from][old] = (next[from][old] ?? 0) + 1;
    next.worn[row.slot] = to === 'worn' ? id : null;
  }
  if (from !== 'worn') {
    const left = (p[from][id] ?? 0) - count;
    if (left < 0) return fail('物品數量不足。');
    if (!left) delete next[from][id];
    else next[from][id] = left;
  }
  if (to !== 'worn') next[to][id] = (next[to][id] ?? 0) + count;
  const excess = load(next) - LIMIT;
  return excess > 0 ? fail('還差 ' + kg(excess) + ' 公斤空間，請先存回倉庫或少取一些。') : {ok:true, pack:next};
}

// 試玩只允許在三個位置間移動，重新開啟時逐件核對總數和部位。
export function valid(p: Pack) {
  if (!p || !p.worn || !p.bag || !p.vault) return false;
  const total = (s: Pack, id: string) => (s.bag[id] ?? 0) + (s.vault[id] ?? 0) + Number(Object.values(s.worn).includes(id));
  const start = startingPack();
  return [p.bag,p.vault].every(stock => typeof stock === 'object' && !Array.isArray(stock)
    && Object.entries(stock).every(([id,n]) => Object.hasOwn(weight,id) && Number.isSafeInteger(n) && n > 0))
    && Object.keys(p.worn).length === SLOTS.length && SLOTS.every(slot => {
      const id = p.worn[slot];
      if (id === null) return true;
      const g = id && catalog.get(id);
      return g && g.kind === 'gear' && g.slot === slot;
    }) && load(p) <= LIMIT && Object.keys(weight).every(id => total(p,id) === total(start,id));
}
