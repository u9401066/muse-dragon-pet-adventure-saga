import { armorFor, armors } from './armor/atlas.ts';
import { expect, test } from 'bun:test';
import { files } from '../../../src/content/goods/index.ts';
import gear from '../../../src/content/gear.json';
import items from '../../../src/content/items.json';
import { itemFileSchema } from '../../../src/content/schema.ts';
import { bareSlots, SLOTS } from '../../../src/save/types.ts';
import { bodyPiece, suitOf, wardrobe, wornItems } from '../../../src/ui/battle-art.ts';
import { signature, mapSuit, type Dress } from '../../map/party/appearance.ts';
import { thread } from './thread.ts';

test('全圖鑑逐一穿上，戰鬥、地圖與走路圖都能辨認。貼身件須有對應材質', () => {
  const every = [gear, items, ...files].flatMap(f => itemFileSchema.parse(f).items).filter(i => i.kind === 'gear');
  // 四、六年級與國一的圖還在畫。沒有圖的先不穿在身上，三、五年級與早期的裝備一件都不能少
  const drawn = new Set(wardrobe.map(i => i.id)), waiting = every.filter(i => !drawn.has(i.id));
  const later = new Set(files.flatMap(f => f.items.filter(i => /^g[467]-/.test(i.plan)).map(i => i.id)));
  expect(waiting.filter(i => !later.has(i.id)).map(i => i.id)).toEqual([]);
  const all = every.filter(i => drawn.has(i.id));
  const start: Dress = {gear:bareSlots(),stage:'juvenile',look:'silver'};
  const keys = new Set([signature(start)]);
  expect(wardrobe.length).toBe(all.length);
  expect(new Set(wardrobe.map(item => item.slot))).toEqual(new Set(SLOTS));
  for (const i of all) {
    const dressed = {...start.gear,[i.slot]:i.id};
    const worn = wornItems(dressed);
    expect(worn.map(w => w.id)).toEqual([i.id]);
    expect(mapSuit(dressed)).toBe(suitOf(worn));
    if (i.slot === 'armor') expect(mapSuit(dressed)).toBe('road-3-coat');
    if (bodyPiece(worn[0]!) && !['rain-brim-helm','wayfarer-quilted-coat'].includes(i.id)) {
      expect(thread[i.id]).toMatch(/^#[0-9a-f]{6}$/);
    }
    keys.add(signature({...start,gear:dressed}));
  }
  expect(keys.size).toBe(all.length+1);
});

test('每件新甲各一張四面透明圖，空甲與厚布甲不讀圖，尺寸錯誤或缺圖時沿用底衣', async () => {
  const ids = wardrobe.filter(i => i.slot === 'armor' && i.id !== 'wayfarer-quilted-coat').map(i => i.id);
  expect(Object.keys(armors).sort()).toEqual([...ids].sort());
  const hashes = new Set<string>();
  const read = async (width:number) => ({width,height:244}) as HTMLImageElement;
  for (const id of ids) {
    const bytes = await Bun.file(new URL('./armor/'+id+'.webp',import.meta.url)).arrayBuffer();
    const data = new DataView(bytes);
    expect(data.getUint32(12)).toBe(0x56503858); // VP8X
    expect(data.getUint8(20) & 16).toBe(16);
    expect(data.getUint32(24,true) & 0xffffff).toBe(768-1);
    expect(data.getUint32(27,true) & 0xffffff).toBe(244-1);
    hashes.add(new Bun.CryptoHasher('sha256').update(bytes).digest('hex'));
    expect((await armorFor(id,async url => read(url.endsWith(id+'.webp') ? 768 : 0)))?.id).toBe(id);
  }
  expect(hashes.size).toBe(ids.length);
  let count = 0;
  for (const id of [null,'wayfarer-quilted-coat']) {
    await armorFor(id,async () => { count++; return read(768); });
  }
  expect(count).toBe(0);
  expect(await armorFor(ids[0],() => read(192))).toBeUndefined();
  expect(await armorFor(ids[0],async () => { throw Error('404'); })).toBeUndefined();
});
