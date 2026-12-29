import '../../../src/ui/packs-all.ts';
import { viewOf, completedOf } from '../../../src/ui/aims.ts';
import { defaultSave } from '../../../src/save/types.ts';
import { spritesOf } from '../../../src/ui/sprites.ts';
import { zoneSheets, SHEETS, spriteOf } from '../../../src/ui/world/props.ts';
import { detailOf } from '../details.ts';
import { expect, test } from 'bun:test';
import { files } from '../../../src/content/maps/index.ts';
import { zoneSchema } from '../../../src/content/schema.ts';
import { gatesOf, isBlocked, reachable, roomZone, TILE } from '../../../src/engine/map.ts';
import { inspect } from '../aisles/check.ts';
import { furnishings, furnish } from './plan.ts';
import { rooms } from './rooms.ts';

const towns = files.map(file => zoneSchema.parse(file));
test('每間可進入的屋子有專屬清單，進出、行走和互動都保留', () => {
  const keys: string[] = [];
  for (const zone of towns) for (const room of zone.rooms ?? []) {
    keys.push(zone.id + '/' + room.id);
    const map = roomZone(zone, room.id);
    const items = furnishings(zone, room.id);
    expect(items.length).toBeGreaterThanOrEqual(2);
    const walk = furnish(map, room.id, items);
    const cells = items.flatMap(piece => piece.solid);
    expect(walk.objects).toBe(map.objects);
    expect(reachable(walk).size).toBe(reachable(map).size - cells.length);
    expect(cells.every(at => !isBlocked(map, ...at) && isBlocked(walk, ...at))).toBe(true);
    const gates = gatesOf(zone, room.id);
    expect(inspect(walk, gates)).toEqual(inspect(map, gates));
  }
  expect(Object.keys(rooms).sort()).toEqual(keys.sort());
});
test('石磨鎮糧倉的委託道具優先，棧板讓開新線索，出入口不會移動', () => {
  const zone = towns.find(z => z.id === 'millstone')!, room = 'granary-hall';
  const map = roomZone(zone, room), items = furnishings(map, room);
  expect(items.length).toBeGreaterThanOrEqual(7);
  const at = items.find(p => p.id === 'pallet')!.solid[0]!;
  const revised = { ...map, objects: [...map.objects, { id: 'late', kind: 'clue' as const, at, sprite:'basket', name:'籃子' }] };
  expect(furnishings(revised,room).flatMap(p => p.solid)).not.toContainEqual(at);
  expect(furnish(revised,room).spawn).toEqual(map.spawn);
});

/** 走正式進度與讀圖流程，確認切換後的圖也在區域圖包內，沒有擋住後來才出現的人。 */
function visit(id:string, room:string, quest:string, ending?:string) {
  const zone=towns.find(z=>z.id===id)!, p=defaultSave().progress;
  if (ending) p.story[quest]={beat:1, at:null, ending, turns:[]};
  const view=viewOf(zone,p), map=roomZone(view,room), sheets=zoneSheets(spritesOf(zone));
  const items=furnishings(map,room), walk=furnish(map,room,items);
  expect(inspect(walk,gatesOf(view,room))).toEqual([]);
  const art=(key:string) => {
    const object=map.objects.find(o=>o.id===key)!;
    const sprite=detailOf(object,completedOf(p)) ?? spriteOf(object);
    expect(sheets.includes(sprite), sprite).toBe(true);
    return sprite;
  };
  return {map, art, items};
}

test('借火前後切換爐火、床墊、碗架，石磨鎮空屋保留冷爐', () => {
  const q='q4-borrowed-embers';
  const old=visit('everlight-oldwall','quiet-room',q);
  expect(SHEETS[old.art('quiet-hearth')]!.fire).toBeUndefined();
  expect(old.art('quiet-bed')).toBe('detail-quiet-bed');
  expect(old.art('quiet-shelf')).toBe('detail-quiet-shelf');
  const moved=visit('everlight-oldwall','quiet-room',q,'lid-name');
  expect(SHEETS[moved.art('quiet-hearth')]!.fire).toBeDefined();
  expect(moved.art('quiet-bed')).toBe('bed');
  expect(moved.art('quiet-shelf')).toBe('detail-quiet-shelf-after');
  expect(moved.map.objects.filter(o=>o.kind==='npc').map(o=>o.id)).toContain('betty-home');
  expect(SHEETS[visit('millstone','empty-house',q,'lid-name').art('guest-hearth')]!.fire).toBeUndefined();
});

test('第十一個鈴的布條依結局更換，木架保留且不增加碰撞', () => {
  for (const [ending,sprite] of [[undefined,'detail-chime-11'],['ribbon-loosened','trace-chime-two-rounds'],
    ['ribbon-cut','trace-chime-free'],['ribbon-untied','trace-chime-free']] as const) {
    const {art,items}=visit('chime-watch','tower-top','m3-eleventh-ring',ending);
    expect(art('chime-11')).toBe(sprite);
    expect(items.find(item=>item.id==='frame')!.solid).toEqual([]);
  }
});

test('教室兩側的通鋪留出人物、正門和中間三格走道', () => {
  const room='sleep-room', map=roomZone(towns.find(z=>z.id==='tower-square')!,room);
  const items=furnishings(map,room);
  const mat=map.objects.find(o=>o.id==='sleep-straw')!;
  expect(items.find(i=>i.id==='pear')!.y).toBeGreaterThan((mat.at[1]+1)*TILE);
  const beds=items.filter(i=>i.id==='blanket'||i.id==='bedroll');
  expect(beds.length).toBeGreaterThanOrEqual(7);
  for (const bed of beds) {
    const col=Math.floor(bed.x/TILE), row=Math.floor(bed.y/TILE);
    expect(bed.solid).toEqual([]);
    expect(isBlocked(map,col,row)).toBe(false);
    expect(Math.abs(col-map.spawn[0])).toBeGreaterThan(1);
  }
});
