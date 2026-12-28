import { greySection } from "./grey-section.ts";
import { expect, test } from 'bun:test';
import shape from '../../../src/content/maps/kingdom-shape.json';
import { paceOf, type Pt } from '../../../src/engine/realm.ts';
import { defaultSave } from '../../../src/save/types.ts';
import { realm } from '../../../src/ui/realm.ts';
import { stopNamed } from '../../../src/ui/content.ts';
import { riverHistory, riverHint } from '../../../src/ui/river-history.ts';

test('製圖腳本單獨匯出的故道與遊戲資料一致', () => {
  const script = new URL('../../../scripts/maps/draw-kingdom.ts', import.meta.url);
  const check = Bun.spawnSync([process.execPath, Bun.fileURLToPath(script), '--old-river']);
  expect(check.exitCode).toBe(0);
  expect(JSON.parse(check.stdout.toString())).toEqual(shape.oldRiver);
});

test('舊渡口和斷橋在故道旁。乾河床與大道相交時仍能通行', () => {
  const r = realm().retreat(0);
  for (const name of ['舊渡口', '東橋遺址']) {
    const at = stopNamed(name).at;
    expect(r.rivers.near(...at, 2)).toBeNull();
    expect(paceOf(r.ground(...at))).toBeGreaterThan(0);
    const bed = r.dry.near(...at, 2);
    expect(bed, name).not.toBeNull();
    expect(paceOf(r.ground(...bed!.at))).toBeGreaterThan(0);
  }
  const crossings = r.roads.lines.flat().filter(p => !r.fade(...p) && r.dry.near(...p, 1));
  expect(crossings.length).toBeGreaterThan(0);
  expect(crossings.every(p => paceOf(r.ground(...p)) > 0)).toBe(true);
});

test('兩條線分別貼合實際河道，五段退霧均不穿過霧區，退霧後才能連筆', () => {
  const r = realm(), progress = defaultSave().progress;
  try {
    for (const stage of [0,1,2,3,4]) {
      r.retreat(stage);
      const { old, current, marks } = riverHistory();
      expect(marks.map(m => m.label)).toEqual(['灰河', '故道']);
      expect(marks.every(m => !r.fade(...m.at))).toBe(true);
      for (const [d, lines, index] of [[old, r.dry, 0], [current, r.rivers, 1]] as const) {
        expect(d).toStartWith('M');
        expect(d).not.toMatch(/NaN|Infinity/);
        let previous: Pt | undefined;
        for (const [,op,x,y] of d.matchAll(/([ML])([\d.]+) ([\d.]+)/g)) {
          const p: Pt = [Number(x), Number(y)];
          if (r.fade(...p) || lines.near(...p,.1)?.line !== index)
            throw Error('線段偏離或穿霧 ' + p.join(','));
          if (op === 'L' && previous && Math.hypot(p[0]-previous[0],p[1]-previous[1]) > 3)
            throw Error('跨過霧區連線 ' + p.join(','));
          previous = p;
        }
      }
      if (stage === 0) {
        expect(old.match(/M/g)!.length).toBeGreaterThan(1);
        const hidden = r.dry.lines[0]!.find(p => r.fade(...p) > .8)!;
        expect(riverHint(hidden, progress)).toBeUndefined();
      }
      if (stage === 4) expect(old.match(/M/g)).toHaveLength(1);
    }
  } finally { r.retreat(0); }
});

test('船和門板分別等讀完自己的章節才出現，別處不蓋過地形提示', () => {
  const p = defaultSave().progress;
  const ferry = stopNamed('舊渡口').at, bridge = stopNamed('東橋遺址').at;
  expect(riverHint(ferry,p)).not.toMatch(/埃德|60 公尺|393 年|413 年/);
  expect(riverHint(bridge,p)).not.toContain('羅恩');
  p.story['ch-g4-grass-boat'] = {beat:1, at:null, ending:'done', turns:[]};
  expect(riverHint(ferry,p)).toContain('埃德');
  expect(riverHint(bridge,p)).not.toContain('羅恩');
  p.story['ch-g5-river-moved'] = {beat:1, at:null, ending:'done', turns:[]};
  expect(riverHint(bridge,p)).toContain('407 年');
  expect(riverHint([903,1220],p)).toContain('臺江內海');
  expect(riverHint([600,800],p)).toBeUndefined();
});

test('舊渡口先量乾河床，再讀兩張歷史草稿。未讀完時不揭露各題答案', () => {
  const p = defaultSave().progress, ferry = stopNamed('舊渡口').at;
  const boat = 'ch-g4-grass-boat', maps = 'm4-two-maps';
  p.story[boat] = {beat:1, at:'b13', ending:null, turns:[]};
  expect(riverHint(ferry,p)).not.toContain('60 公尺');
  p.story[boat].ending = 'twenty-strokes';
  p.story[maps] = {beat:1, at:'p01', ending:null, turns:[]};
  expect(riverHint(ferry,p)).toContain('乾河床寬約 60 公尺');
  expect(riverHint(ferry,p)).not.toMatch(/393 年|413 年/);
  p.story[maps].ending = 'asked-everyone';
  const history = riverHint(ferry,p);
  expect(history).toContain('乾河床寬約 60 公尺');
  expect(history).toMatch(/舊圖.*393 年冬天.*東邊 1 公里.*413 年春天.*東邊 6 公里/);
  const hidden = realm().dry.lines[0]!.find(pt => realm().fade(...pt) > .8)!;
  expect(riverHint(hidden,p)).toBeUndefined();
  delete p.story[boat];
  expect(riverHint(ferry,p)).not.toContain('60 公尺');
});

test('灰河新舊槽剖面以固定槽底回算年均流量',()=>{
  const {check,reach,atSill,atThree,rise}=greySection();
  expect(check).toBeCloseTo(reach.flow,5);
  expect(rise).toBeGreaterThan(reach.depth);
  expect(atSill).toBeGreaterThan(check);
  expect(atThree).toBeGreaterThan(atSill);
});
