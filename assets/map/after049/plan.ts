import type { Zone, ZoneObject } from '../../../src/content/schema.ts';
import { artOf } from '../../../src/engine/trace.ts';
import { TILE } from '../../../src/engine/map.ts';

// 戶外在門兩側靠牆放，屋裡只放在指定桌面。長度採地圖像素，一公尺 32 像素。
// 沒寫任務代號就跟著當地第一幕。重訪仍可在後續任務後多出一處擺設。
type Accent = {
  host: string; art: string; x: number; width: number; room?: string;
  after?: string | undefined; up?: number;
};
const yard = (host: string, art: string, x: number, width: number, after?: string): Accent =>
  ({ host, art, x, width, after });
const table = (room: string, host: string, art: string, x: number, width: number, up = 30, after?: string): Accent =>
  ({ room, host, art, x, width, up, after });

export const plan: Readonly<Record<string, readonly Accent[]>> = {
  everlight: [
    yard('my-house', 'boots-door', -41, 24),
    table('classroom', 'desk-b', 'ink-bottles', -7, 14, 27),
  ],
  millstone: [
    yard('granary', 'straw-bales', -128, 39),
    table('schoolroom', 'school-table', 'pen-by-cover', 13, 20),
    yard('school', 'stool', 42, 26, 'm3-black-white'),
  ],
  'three-lamps-harbor': [
    yard('lost-found', 'red-buoys', 41, 38),
    table('inn-hall', 'inn-table', 'two-cups', 12, 20),
  ],
  'crossroads-inn': [
    yard('stable', 'boots-seventeen', 42, 26),
    table('inn-hall', 'hall-counter', 'pen-by-cover', 12, 17, 34),
  ],
  'chime-watch': [
    yard('watch-tower', 'stool-blanket', 43, 32),
    table('watch-hall', 'hall-table', 'two-cups', 8, 18, 26),
  ],
  'east-post': [
    yard('laundry', 'broom-pair', 42, 35),
    table('laundry-room', 'laundry-window', 'green-thread', -7, 17, 27),
  ],
  'seven-wells': [
    yard('kitchen', 'tag-line', 42, 40),
    table('dirk-room', 'dirk-table', 'pen-by-cover', 10, 19),
    yard('dirk-house', 'knots-stone', 43, 28, 'm4-thirty-sacks'),
  ],
  'evening-bell': [
    yard('galley-house', 'crate-bowl', 43, 34),
    table('galley', 'galley-table', 'open-notebook', 9, 24),
    yard('net-hut', 'red-buoys', -43, 37, 'm4-white-line'),
  ],
  'parchment-mill': [
    yard('paper-mill', 'white-sheet', -61, 44),
    table('mill-hall', 'new-copy-desk', 'ink-bottles', -7, 14, 27),
    yard('store-barn', 'note-line', 43, 39, 'm4-waiting-cabinet'),
  ],
  'cloud-pasture': [
    yard('barn', 'goose-ferry', 46, 39),
    table('barken-room', 'barken-table', 'warm-bowl', 10, 14, 26),
    yard('barken-house', 'laundry-line', -42, 42, 'm4-dry-the-lambs'),
  ],
  'old-ferry': [
    yard('ferry-hut', 'oar-rest', 40, 26),
    table('ferry-room', 'ferry-table', 'jar-open', 11, 19),
    yard('soldier-hut', 'boots-seventeen', 43, 23, 'm4-boot-mender'),
  ],
  'north-store': [
    yard('carter-house', 'stool-bowl', 42, 28),
    table('tower-hall', 'clerk-desk', 'ink-bottles', -7, 15, 27),
  ],
  'silent-granary': [
    yard('bin-3', 'iron-pot', 42, 32),
    table('bunk-hall', 'bunk-table', 'two-cups', -12, 18),
  ],
  'thunder-cliff': [
    yard('star-hut', 'note-line', -44, 36),
    table('fire-house', 'fire-table', 'open-notebook', 10, 24),
  ],
  'sealed-library': [
    yard('bindery', 'note-line', -43, 38),
    table('notice-room', 'notice-desk', 'ink-bottles', -9, 14, 33),
  ],
  'turnback-reef': [
    yard('captain-house', 'boots-door', -42, 25),
    table('cabin', 'lamp-drawer', 'ink-bottles', -7, 14, 27),
  ],
  'east-bridge': [
    yard('mason-shed', 'stake-row', -42, 40),
    table('inn-hall', 'long-table-west', 'pen-by-cover', 10, 17),
  ],
  'scale-tower': [
    yard('weigh-shed', 'wheat-six', -44, 43),
    table('account-room', 'cold-bread', 'bread-basket', 8, 24),
    yard('soup-shed', 'two-pots', -43, 42, 'm6-nine-short'),
  ],
  'star-tower': [
    yard('fire-hut', 'stake-row', 42, 33),
    table('star-room', 'star-desk', 'ink-bottles', -7, 14, 27),
    yard('market-house', 'stool', 40, 24, 'm6-question-day'),
  ],
  'book-tower': [
    yard('guest-house', 'stool-blanket', -44, 32),
    table('copy-hall', 'short-table', 'ink-bottles', 10, 18),
    yard('back-house', 'note-line', 42, 41, 'm6-ten-days'),
  ],
  'tide-tower': [
    yard('ship-shed', 'red-buoys', 42, 40),
    table('dock-hall', 'dock-tools', 'pen-by-cover', 9, 20),
    yard('net-house', 'tag-line', -42, 42, 'm6-one-ninety-one'),
  ],
  'road-tower': [
    yard('guard-house', 'boots-seventeen', -43, 24),
    table('map-room', 'floor-map', 'pen-by-cover', 12, 18),
    yard('boot-shop', 'shoe-row', -45, 43, 'm6-four-villages'),
  ],
  'pear-pass': [
    yard('rest-house', 'stools-teapot', -44, 44),
    table('rest-room', 'rest-table', 'two-cups', 9, 21),
  ],
  'late-pear': [
    yard('opal-house', 'stool', -42, 26),
    table('conrad-room', 'conrad-table', 'two-cups', 8, 18),
    yard('conrad-house', 'note-line', 43, 39, 'm7-read-the-road'),
  ],
  greyford: [
    yard('bakery7', 'crate-bowl', -44, 35),
    table('bakery-room', 'bakery-table', 'bread-basket', 10, 22),
    table('roll-room', 'roll-small-desk', 'open-notebook', 10, 22, 30, 'm7-river-register'),
  ],
  'everlight-tower': [
    yard('copy-house', 'note-line', 42, 41),
    table('round-room', 'round-table', 'pen-by-cover', 12, 18),
    yard('court-school', 'stool', -43, 24, 'm7-wrong-word'),
  ],
  'tower-square': [
    yard('last-copy-house', 'tag-line', 42, 38),
    table('page-room', 'wide-paper', 'ink-bottles', -14, 17),
    yard('last-bread-shop', 'two-pots', 43, 41, 'm7-open-granary'),
  ],
};

export const afterKeys = (id: string): string[] => (plan[id] ?? []).map(a => 'trace-' + a.art);

export function positions(map: Zone, room: string | null, done: readonly string[] = []) {
  return (plan[map.id] ?? []).flatMap(a => {
    if ((a.room ?? null) !== room || !done.includes(a.after ?? map.story)) return [];
    const o: ZoneObject | undefined = map.objects.find(o => o.id === a.host);
    if (!o || o.buried || (room && o.changed)) return [];
    const [w, h] = o.size ?? [1, 1];
    const x = (o.at[0] + w / 2) * TILE + a.x;
    const foot = (o.at[1] + h) * TILE;
    // 保留原劇情的可讀掛件，留空給門口。室內桌面有正式線索時一律讓出。
    if (o.left?.some(t => t.sprite && (room || Math.abs(((t.at?.[0] ?? o.at[0]) + .5) * TILE - x) < a.width/2 + 22))) return [];
    return [{ key: 'trace-' + a.art, host: a.host, x, y: foot - (a.up ?? 0), depth: foot - (room ? 2 : 4), width: a.width }];
  });
}

// 已掛在建築上的故事物件，按建築中線和窗臺離地高度校正。沿用原圖和原本的互動格。
const windows: Record<string, { host: string; keys: string[]; dx: number; up: number; width: number }> = {
  'tower-square': { host: 'last-tower', keys: ['trace-glove-flower'], dx: -4, up: 114, width: 35 },
  'everlight-eastgate': { host: 'dye-yard', keys: ['trace-swallow-dye-1', 'trace-swallow-dye-2'], dx: 44, up: 39, width: 39 },
};

export function windowOf(map: Zone) {
  const w = windows[map.id];
  if (!w) return;
  const o: ZoneObject | undefined = map.objects.find(item => item.id === w.host);
  if (!o?.size || o.buried) return;
  const key = w.keys.find(k => o.left?.some(t => artOf(t).split('|')[0] === k));
  if (!key) return;
  return { key, x: (o.at[0] + o.size[0] / 2) * TILE + w.dx, y: (o.at[1] + o.size[1]) * TILE - w.up, width: w.width };
}
