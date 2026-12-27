import { existsSync } from 'node:fs';
import { hatPair } from '../assets/map/party/caps/index.ts';
import { expect, test } from 'bun:test';
import { baseMount, bodyPiece, mountOf, suitPoses, wardrobe } from '../src/ui/battle-art.ts';
import { crowns, helmClip } from '../assets/battle/worn/headwear.ts';
import { stepMount } from '../assets/battle/worn/placement.ts';
import { inherits } from '../assets/battle/worn/templates.ts';
import { walkingHead } from '../assets/map/party/head.ts';
import { bounds, count } from '../assets/map/party/frames/play.ts';

const hats = wardrobe.filter(i => i.slot === 'helm' && !bodyPiece(i));
const bodies = ['sylvie','road-3-coat'];
const faces = ['', '-side', '-back'];

test('每頂外掛頭盔都有帽緣和頭寬。新增裝備須量測或指定既有樣板', () => {
  expect(hats.length).toBeGreaterThanOrEqual(14);
  for (const hat of hats) {
    expect(existsSync(hatPair(hat.id) ?? ''),hat.id).toBe(true);
    const ref = crowns[hat.id] ?? crowns[inherits(hat.id) ?? ''];
    expect(ref, hat.id).toBeDefined();
    const [x,y,w,a] = ref!;
    expect(x > 0 && x < 1 && y > .5 && y < 1 && w > 0 && w <= 1 && Number.isFinite(a)).toBe(true);
  }
});

test('兩種底衣各有三面站姿和八格步態，帽緣隨眉心移動，雨盔不會再疊帽', () => {
  for (const suit of ['road-3','road-3-helm']) for (const face of faces)
    expect(stepMount(suit,face,0,'helm','ask-way-cap')).toBeUndefined();
  for (const suit of bodies) for (const face of faces) {
    const box = bounds(suit);
    const positions = new Set<number>();
    for (let frame = -1; frame < count; frame++) {
      const p = walkingHead(suit,face,frame)!;
      positions.add(p.x);
      expect(p.y > box.top && p.y < 44).toBe(true);
      for (const hat of hats) {
        const m = stepMount(suit,face,frame,'helm',hat.id)!;
        const [ox,oy,w,a] = (crowns[hat.id] ?? crowns[inherits(hat.id) ?? ''])!;
        expect([m.x,m.y,m.originX,m.originY]).toEqual([p.x,p.y,ox,oy]);
        expect(m.width*w).toBeCloseTo(p.width);
        expect(m.angle-a).toBeCloseTo(p.angle);
        // 缺圖時用上述側面圖，正常時正背圖必須使用共同的額頭基準。
        const oriented = stepMount(suit,face,frame,'helm',hat.id,true)!;
        if (face === '-side') expect(oriented).toEqual(m);
        else {
          expect([oriented.x,oriented.y,oriented.originX,oriented.originY]).toEqual([p.x,p.y,.5,88/128]);
          expect(oriented.width*78/128).toBeCloseTo(p.width);
        }
      }
    }
    expect(positions.size).toBeGreaterThan(1);
  }
});

test('戰鬥與行囊依姿勢套帽，只有舉劍時由近側手臂遮住帽緣', () => {
  for (const suit of bodies) for (const pose of suitPoses) for (const hat of hats) {
    const key = suit+'-'+pose;
    const m = mountOf('actor-'+key,hat)!;
    expect(baseMount(key,hat)).toBeDefined();
    const clip = helmClip('actor-'+key,m);
    expect(!!clip).toBe(pose==='windup');
    if (clip) expect(clip.every(pt => pt.every(Number.isFinite))).toBe(true);
    expect(mountOf('actor-road-3-'+pose,hat)).toBeUndefined();
  }
});
