import { test,expect } from 'bun:test';
import { surveyPeaks } from '../../../scripts/maps/survey-peaks.ts';
import survey from '../../../src/engine/landform/summits.json';
import { ranges, reliefOf, above, nearestPeak } from '../../../src/engine/landform/mountains.ts';
import { heights } from '../../../src/engine/landform/index.ts';
import { towerHills, beacon } from '../../../src/engine/landform/towers.ts';
import { islandPeak } from '../../../src/engine/landform/island.ts';
import type { Pt } from '../../../src/engine/realm.ts';

const all=ranges.flatMap(g=>g.peaks);
const at=(p:Pt)=>nearestPeak(p,.01)!.peak;

test('用全境高程重建每個峰頂與關鍵鞍部，地理誌每點列一次，八處塔址各自對得上',()=>{
  expect(surveyPeaks()).toEqual(survey);
  expect(all.length).toBe(survey.length);
  expect(new Set(all.map(p=>p.at.join())).size).toBe(all.length);
  for(const peak of all){
    const {altitude,rise,base,lake}=reliefOf(peak);
    expect(rise).toBeGreaterThanOrEqual(20);
    if(peak.higher && !lake) {
      const higher=at(peak.higher);
      expect(heights().elevation(...higher.at)).toBeGreaterThan(altitude);
      expect(above(peak,base)).toBe(above(higher,base));
      expect(above(peak,base+.1)).not.toBe(above(higher,base+.1));
    }
  }
  for(const p of [...towerHills.map(t=>t.at),beacon]) expect(at(p).at).toEqual(p);
},30000);

test('銀脊雙峰與南嶺在不同高度分合；環形谷、湖心島和遠燈島各自辨認',()=>{
  const west=at([465,375]), east=at([685,295]), south=at([425,1135]), bend=at([525,1025]);
  expect(above(west,1550)).toBe(above(east,1550));
  expect(above(west,1600)).not.toBe(above(east,1600));
  expect(above(south,800)).toBe(above(bend,800));
  expect(above(south,1000)).not.toBe(above(bend,1000));
  expect(above(at([799,1118]),400)).toBe(above(at([848,1154]),400));
  expect(above(at(islandPeak),1)).not.toBe(above(west,1));
  expect(above(at(beacon),1)).not.toBe(above(at([645,1510]),1));
  expect(above(west,6500)).toBeUndefined();
});
