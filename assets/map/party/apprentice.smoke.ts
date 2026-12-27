import { expect, test } from 'bun:test';
import { ankle, childFrame, frames, stride } from './apprentice.ts';

test('路程一致就走到同一格，兩腳相差半個週期', () => {
  expect(childFrame(0)).toBe(0);
  expect(childFrame(stride)).toBe(0);
  for (const face of ['', '-side', '-back'] as const) for (let i=0;i<frames;i++) {
    expect(childFrame(i * stride / frames + stride)).toBe(i);
    const l = ankle(i,false,face), r = ankle(i+frames/2,true,face);
    expect(l.y).toBeCloseTo(r.y);
    expect(l.up).toBeCloseTo(r.up);
    expect(Math.min(l.up,ankle(i,true,face).up)).toBeCloseTo(0);
    if (face !== '-side') {
      expect(l.x).toBe(66);
      expect(r.x).toBe(84);
    }
  }
});

test('支撐腳在地上後送，背面與正面方向相反，換腳銜接', () => {
  for (let i=0;i<frames/2;i++) {
    const at = (n:number, back:boolean)=>ankle(n,false,back?'-back':'');
    expect(at(i,false).up).toBe(0);
    expect(at(i,false).y).toBeGreaterThan(at(i+1,false).y);
    expect(at(i,true).y).toBeLessThan(at(i+1,true).y);
  }
});
