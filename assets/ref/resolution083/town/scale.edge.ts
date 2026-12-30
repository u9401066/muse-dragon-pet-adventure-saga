import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { dimensions } from '../../../../scripts/webp.ts';
import { files } from '../../../../src/content/maps/index.ts';
import { zoneSchema } from '../../../../src/content/schema.ts';
import { roomZone } from '../../../../src/engine/map.ts';
import { outskirts } from '../../../map/horizon/terrain.ts';
import { courtyard, roomEdges } from '../../../map/verge/room.ts';
import { scenerySheets } from '../../../map/millstone/scenery.ts';
import { facadeSize } from '../../../map/ratio048/facades.ts';

const zones = files.map(f => zoneSchema.parse(f));

test('大街多取樣不會移動門或地面，包含切片的重疊也守住單城預算', () => {
  for (const zone of zones) {
    const old = outskirts(zone, 1), dense = outskirts(zone, 2);
    expect(dense.floor).toEqual(old.floor);
    expect(dense.scale).toBeGreaterThanOrEqual(old.scale);
    expect(dense.parts.reduce((sum,p) => sum + 4*p.w*p.h, 0)).toBeLessThanOrEqual(72*1024*1024);
  }
});

test('寬房間庭院的階梯保持在正門，直拿時用原生像素就能蓋住可見的前庭', () => {
  for (const zone of zones) for (const room of zone.rooms ?? []) {
    const map = roomZone(zone, room.id);
    const [w] = dimensions(readFileSync('assets/map/verge/'+courtyard(map,room.id)+'.webp'))!;
    const plan = roomEdges(map, 390, 844, 74, 150, w);
    expect(plan.door).toBe(roomEdges(map, 390, 844, 74, 150).door);
    expect(Math.max(plan.roofArt,plan.pathArt)*2).toBeLessThanOrEqual(w);
    expect(plan.pathArt*1.5).toBeGreaterThanOrEqual(plan.path);
  }
});

test('換過原稿的三棟房屋在門板補高後仍有足夠像素，門檻留在原位置', () => {
  for (const [key,w,h,scale] of [
    ['town-quayinn',379,309,.4], ['town-ivyinn',338,321,.45], ['town-binder',283,338,.51],
  ] as const) {
    const sheet = scenerySheets[key]!;
    const [width,height] = dimensions(readFileSync(sheet.url))!;
    const now = facadeSize(key,sheet,{width,height});
    const old = facadeSize(key,{...sheet,scale},{width:w,height:h});
    expect(now.width).toBeCloseTo(old.width);
    expect(now.height*(1-now.foot)).toBeCloseTo(old.height*(1-old.foot));
    expect(now.lift).toBe(old.lift);
    const band = now.opening! - 9;
    expect(band / now.scale).toBeGreaterThanOrEqual(2 * (band + now.lift));
  }
});
