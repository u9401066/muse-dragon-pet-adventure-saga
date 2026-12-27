import { expect, test } from 'bun:test';
import '../../../src/ui/packs-all.ts';
import { markObject, roadTraces } from '../../../src/ui/realm.ts';
import { quests } from '../../../src/ui/content.ts';
import { bodyOf, SHEETS, zoneSheets } from '../../../src/ui/world/props.ts';
import { detailOf } from '../details.ts';
import { artPacks } from '../../../scripts/art-packs.ts';

test('百塘田使用木碗和泥洞專圖，兩種借圖都不會蓋過它', () => {
  const packs=artPacks();
  for (const id of ['tr-r-row-of-bowls','tr-r-twenty-steps']) {
    const trace=roadTraces.find(t=>t.id===id)!;
    const key=bodyOf(markObject(trace));
    expect(key).toBe('detail-'+id);
    expect(packs['map-marks']).toContain(SHEETS[key]!.url);
  }
});
test('四年級雞舍、水尺、腳印、黃鳥與通風口跟著支線進度換圖，立牌都在原區圖包', () => {
  const packs=artPacks();
  for (const id of ['os-coop','os-coop-bare','ss-board','cl-gauge','qb-cage','qb-vent']) {
    const q=quests.find(e=>e.adds?.some(a=>a.id===id))!;
    const o=q.adds!.find(a=>a.id===id)!;
    const first=bodyOf(o), last=detailOf(o,[q.questId])!;
    expect(first).toBe('detail-'+id);
    expect(last).toBe(first+(id==='qb-cage'?'-singing':id==='qb-vent'?'-clear':''));
    for (const k of [first,last]) {
      expect(zoneSheets([first])).toContain(k);
      // 三區的小圖合計超過上限時，會各自留在原區的圖包
      expect(['map-g4-stops','map-seven-wells','map-evening-bell','map-cloud-pasture'].flatMap(name=>packs[name]??[])).toContain(SHEETS[k]!.url);
    }
  }
});
