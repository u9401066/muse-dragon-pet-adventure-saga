import { expect, test } from 'bun:test';
import { deckLayout, deckScale } from '../../../map/crossings070/deck.ts';
import { formKey, sourceHeight } from '../../../maps/grounding/community.ts';
import { nativeSpan } from '../../../maps/turns/roadside.ts';
import { sizes } from '../../../maps/station-fit/sizes.ts';
import { roadFile } from '../../../../src/ui/road/art.ts';
import { clearTown } from '../../../map/millstone/sheet.ts';
import { inspect, size } from './survey.ts';

test('退霧後的東橋、晚鐘號和回頭礁沿用舊落點、腳底與遠近取景，桌機和手機的原圖像素都夠用', () => {
  const { plan } = inspect();
  for (const [key,x,y,width,oldW,oldH,phone] of [
    ['relief-east-bridge',42480,51664,372,356,312,.74],
    ['relief-evening-bell',29056,60496,348,332,386,.7779341097017222],
    ['relief-turnback-reef',23792,66480,390,376,386,.6839186691312384],
  ] as const) {
    const f=plan.fixtures.find(f=>f.key===key)!;
    const {at,height}=f.gate!;
    const [w,h]=size(f.url);
    expect([w,h]).toEqual([...sizes[key]!]);
    expect([f.x,f.y,f.width,height]).toEqual([x,y,width,width*oldH/oldW]);
    expect(h*oldW).toBe(w*oldH);
    expect(w).toBeGreaterThanOrEqual(width*2);
    expect(plan.camera(at.x,at.y,1366,1024).zoom).toBeCloseTo(oldW/width,8);
    expect(plan.camera(at.x,at.y,390,844).zoom).toBeCloseTo(phone,8);
    expect(plan.camera(at.x+440,at.y,1366,1024).zoom).toBe(1);
  }
  const memory = new Map<boolean,number>();
  for (const { span,gate } of plan.ground.crossings) {
    const stone=gate.material==='stone';
    const { density,pixels,width,rail,edge }=deckLayout(stone);
    const scale=deckScale(stone,span);
    expect(pixels*scale).toBeCloseTo(472*(span+12)/(stone?430:410),8);
    expect(rail+edge).toBeLessThanOrEqual(width/2);
    if (!stone) expect(density*228).toBeGreaterThanOrEqual(592);
    memory.set(stone,pixels*2*(width+rail)*4);
  }
  expect(memory.size).toBe(2);
  expect(memory.get(true)!+memory.get(false)!).toBeLessThan(472*2*(400+264)*4);
});

test('林地原畫重製後仍沿用舊樹高與佔地，欒樹冬季不會疊上秋果', () => {
  for (const [key,oldW,oldH] of [
    ['fir',208,228], ['red-cypress',260,294], ['rain-tree',324,320], ['rain-tree-winter',324,320],
    ['cypress',305,324], ['fern-tree',323,324], ['banyan',312,271], ['fir-snow',260,324],
  ] as const) {
    const [w,h]=size(roadFile(key));
    expect(w*oldH).toBe(h*oldW);
    expect(sourceHeight(key,h)).toBe(oldH);
    expect(h).toBeGreaterThanOrEqual(2*nativeSpan(Infinity,oldH));
  }
  expect(formKey('rain-tree','first')).toBe('form-autumn');
  expect(formKey('rain-tree','winter')).toBe('form-winter');
  expect(formKey('rain-tree','second')).toBe('form-rain-tree');
  expect(formKey('rain-tree','summer')).toBe('form-rain-tree');
  expect(formKey('fir-snow','winter')).toBe('form-snow');
  expect(size(clearTown['town-fir-snow']!)).toEqual(size(roadFile('fir-snow')));
});
