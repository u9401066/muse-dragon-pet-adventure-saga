/** 套用 ollie.patch 並執行 bun run content 後，從根目錄用 bun assets/ref/cast070/check.ts 查核。 */
import { readFileSync } from 'node:fs';
import { strict as assert } from 'node:assert';
import '../../../src/ui/packs-all.ts';
import { quests } from '../../../src/ui/content.ts';
import { PORTRAIT } from '../../../src/ui/art-list.ts';
import { PEOPLE, faceOf, portraitOf } from '../../../src/ui/art.ts';
import { bodyOf, SHEETS } from '../../../src/ui/world/props.ts';

const notes = readFileSync('docs/npc-list.md','utf8');
const chapters = notes.split(/^## /m).filter(x => x.startsWith('國一支線的新人物'));
const people = new Set(chapters.flatMap(text => Array.from(text.matchAll(/^### [^\n`]*`([a-z0-9-]+)`/gm), m => m[1]!)));
assert.equal(people.size,80);
const codeOf = (id: string) => id === 'ollie' ? 'ollie-boy' : id;
const artOnly = new Set(['nobi','feig']);
const expressions = new Set<string>();
const active = new Set<string>(), speaking = new Set<string>(), standing = new Set<string>();
const q7 = quests.filter(q => q.questId.startsWith('q7-'));
for(const k of people){
  if (artOnly.has(k)) continue;
  const code=codeOf(k);
  active.add(code);
  assert.ok(portraitOf(code), code+' 缺立繪');
  for (const side of ['', '-side', '-back']) assert.ok(SHEETS['npc-'+code+side]?.url,code+' 缺立牌 '+side);
}
assert.equal(PEOPLE['歐麗'],'ollie');
assert.equal(PEOPLE['奧利'],'ollie-boy');
assert.notEqual(portraitOf('ollie'),portraitOf('ollie-boy'));
for (const q of q7) {
  for (const n of Object.values(q.nodes)) if (n.type === 'line' && n.expr && people.has(n.speaker)) {
    const key = codeOf(n.speaker) + '-' + n.expr;
    assert.ok(PORTRAIT[key], q.questId+' 缺表情 '+key);
    if (n.expr !== 'neutral') expressions.add(key);
  }
  for (const [k,name] of Object.entries(q.cast ?? {})) {
    if (!people.has(k) || artOnly.has(k)) continue;
    assert.equal(faceOf(k,q.cast),codeOf(k),q.questId+' '+name);
    speaking.add(codeOf(k));
  }
  for (const o of q.adds ?? []) if (o.kind==='npc' && active.has(PEOPLE[o.name]!)) {
    assert.equal(bodyOf(o),'npc-'+PEOPLE[o.name],q.questId+' '+o.name);
    standing.add(PEOPLE[o.name]!);
  }
}
console.log('國一支線共 '+q7.length+' 篇，已核對 '+active.size+' 組四圖。劇本人物表對到 '+speaking.size+' 個代號，任務新增地圖人物對到 '+standing.size+' 個代號。');
console.log('另有 '+expressions.size+' 組表情指定', [...expressions].sort());
