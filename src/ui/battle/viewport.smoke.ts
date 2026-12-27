import { expect, test } from 'bun:test';
import { battleView } from './viewport.ts';

test('戰鬥維持同一場景，縮放後人物、地面和題目都留在各自範圍', () => {
  for (const [w,h,top] of [[390,380,113], [320,256,105], [480,162,60]] as const)
    for (const [width,height,hud] of [[320,199,110], [390,380,123], [480,182,138], [320,256,164]] as const) {
      const {zoom,x,y,wide,tall} = battleView(w,h,top,width,height,hud);
      expect((top-y)*zoom).toBeGreaterThanOrEqual(hud);
      expect((h-y)*zoom).toBeCloseTo(height);
      expect((w/2-x)*zoom).toBeCloseTo(width/2);
      expect(w*zoom).toBeLessThanOrEqual(width);
      expect(wide*zoom).toBeCloseTo(width);
      expect(tall*zoom).toBeCloseTo(height);
    }
});
