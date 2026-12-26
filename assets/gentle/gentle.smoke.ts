import { expect, test } from 'bun:test';
import { FOES, foeSkin, gentleUrl } from '../../src/ui/battle-art.ts';
import { foes } from '../../src/ui/content.ts';
import { BattleImages } from '../runtime/capacity/battle.ts';
import { tokens, wheel } from './art.ts';
import { gentle, setGentle } from './mode.ts';
import { familiar, gentleName, gentleText, shownMoves } from './display.ts';

test('全圖鑑都有核對過的替身，切換不改動題目、銘文、招式或原圖', () => {
  const before = JSON.stringify(foes), old = gentle();
  try {
    for (const foe of foes) {
      const { id, name, moves } = foe;
      setGentle(true);
      expect(familiar.has(id) || tokens.has(id)).toBe(true);
      const skin = foeSkin(id,'millstone');
      expect(gentleUrl(skin)).not.toBe(FOES[id]!.blank);
      expect(gentleUrl(skin)).not.toBe(FOES[id]!.charge);
      expect(gentleUrl(skin)).not.toBe(wheel);
      expect([gentleName(id,name), gentleName(id,foe.friend), gentleText(foe.intro), gentleText(foe.restored),
        ...Object.values(shownMoves(id,moves)), foe.inscription].join('')).not.toMatch(/蛛|蜘蛛|書蠹|燈蛾|水蛇|鉗尖|鬼影|spider/i);
      setGentle(false);
      expect(foeSkin(id,'millstone')).toBe(id);
      expect(gentleName(id,name)).toBe(name);
      expect(shownMoves(id,moves)).toBe(moves);
    }
    expect(JSON.stringify(foes)).toBe(before);
  } finally { setGentle(old); }
});

test('七井的老馬保留毛色，未見過的蜘蛛用紡車，細絲和茶樹天敵仍是線索', () => {
  const old = gentle();
  try {
    setGentle(true);
    expect(gentleUrl(foeSkin('lost-courier-horse','seven-wells'))).toBe(FOES['lost-courier-horse-grey']!.restored);
    expect(gentleUrl(foeSkin('cave-spider','millstone'))).toBe(wheel);
    expect(gentleName('cave-spider','迷路的蜘蛛')).toBe('紡車');
    expect(gentleText('蜘蛛網沒有破')).toBe('細絲沒有斷');
    expect(gentleText('一種會捕食小綠葉蟬的蜘蛛')).toBe('一種會捕食小綠葉蟬的天敵');
  } finally { setGentle(old); }
});

test('切換時保留原快取也只取一張新圖，下載失敗不會要求敵對姿勢', async () => {
  const old = gentle(), battle = new BattleImages(), store = new Set<string>(), requested: string[] = [];
  const data = { foe: {id:'net-crab'}, scene:'millstone', stage:'hatchling' as const };
  const run = () => battle.prepare(data, {
    exists: key=>store.has(key), remove: key=>store.delete(key), addImage: key=>store.add(key),
  }, async url => {
    requested.push(url);
    if (url === gentleUrl(data.foe.id)) throw Error('離線');
    return {} as HTMLImageElement;
  }, false);
  try {
    setGentle(false);
    await run();
    expect(store.has('art-net-crab-blank')).toBe(true);
    requested.length = 0;
    setGentle(true);
    await run();
    expect(requested).toEqual([gentleUrl(data.foe.id)]);
    expect(store.has('art-gentle-net-crab-blank')).toBe(false);
  } finally { setGentle(old); }
});
