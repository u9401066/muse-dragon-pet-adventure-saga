import { expect, test } from 'bun:test';
import { atGate } from './gate.ts';
import { lens } from '../../maps/expedition/scale.ts';

test('從長明城出發，隊伍維持近景，各方向逐步回到王國大道的取景', () => {
  for (const [w,h] of [[320,568],[390,844],[430,932],[844,390]] as const) {
    expect(atGate(0,0,w,h).zoom).toBeGreaterThanOrEqual(.86);
    if(h>=800) expect(atGate(0,0,w,h).zoom).toBe(1);
    for (const dir of [-1,1]) {
      let last = atGate(0,0,w,h);
      for (let i=1;i<=440;i++) {
        const f = atGate(i*dir,0,w,h);
        expect(Math.abs(last.zoom-f.zoom)).toBeLessThan(.002);
        expect(Math.abs(f.dx*f.zoom)).toBeLessThan(w*.12);
        last=f;
      }
      expect(last.zoom).toBeCloseTo(lens(w,h));
      expect(last.dy).toBe(24);
      expect(Math.abs(last.dx)).toBe(0);
    }
  }
});
