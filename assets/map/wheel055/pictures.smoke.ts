import { expect, test } from 'bun:test';
import { statSync } from 'node:fs';
import { overheard } from '../../../src/ui/content.ts';
import { heardTalks } from '../../../src/engine/overheard.ts';
import { defaultSave } from '../../../src/save/types.ts';
import { pictures } from './Picture.tsx';

test('旅途圖按對話代號選擇，四地都有圖，分支不套用別的結局', () => {
  const ids=Object.keys(pictures), seen=new Set<string>();
  const lines=overheard.overheard.flatMap(z=>z.talks);
  expect(ids.length).toBe(17);
  for (const id of ids) {
    const talk=lines.find(t=>t.id===id)!;
    expect(talk.id).toBe(id);
    expect(talk.versions?.length ?? 0).toBe(0);
    const [path,alt]=pictures[id]!;
    expect(statSync(path).size).toBeLessThan(85000);
    expect(alt.length).toBeGreaterThan(5);
    seen.add(id.split('/')[0]!);
  }
  expect(seen.size).toBe(4);
});
test('只聽第一段時，手札不會先看到新木板。重遊後兩幅都能回看', () => {
  const p=defaultSave().progress;
  const old='millstone/wheel/0', next='millstone/wheel/1';
  const pages=()=>heardTalks(overheard,p).map(t=>pictures[t.id]?.[0]);
  p.talks[old]='';
  expect(pages()).toEqual([pictures[old]![0]]);
  p.talks[next]='';
  expect(pages()).toEqual([pictures[old]![0],pictures[next]![0]]);
  expect(new Set(pages()).size).toBe(2);
});
