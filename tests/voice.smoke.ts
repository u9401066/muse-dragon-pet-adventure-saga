/** 石磨鎮英文口白、對話和聽寫必須指向同一份 Muse 錄音。 */
import { expect, test } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { clips } from '../assets/voice/clips.ts';
import { heardIn, scriptOf } from '../src/ui/content.ts';
import '../src/ui/packs-all.ts';

test('石磨鎮沒改過的英文都對到自己的原聲，聽寫的錄音和句子一致', () => {
  const script = scriptOf('ch-g3-millstone-wall');
  const lines = Object.entries(script.nodes).filter(([, n]) => (n.type === 'line' || n.type === 'narration') && n.en);
  // 台詞改寫或新增後，等 Muse 補錄。補錄前改用裝置語音，不會念出舊句子；原句沒動的，一定要對到自己的錄音
  const ready = lines.filter(([id, node]) => clips[`${script.id}/${id}`]?.en === (node as { en?: string }).en);
  expect(ready.length).toBeGreaterThan(15);
  for (const [id, node] of ready) {
    if (node.type !== 'line' && node.type !== 'narration') throw Error('非對話節點');
    expect(clips[`${script.id}/${id}`]).toMatchObject({ speaker: node.type === 'line' ? node.speaker : 'narrator', en: node.en });
    expect(clips[`${script.id}/${id}`]!.src).toBeTruthy();
  }
  const prompts = heardIn(script), recorded = new Set(ready.map(([id]) => `${script.id}/${id}`));
  expect(prompts.length).toBeGreaterThanOrEqual(10);
  for (const h of prompts.filter((p) => recorded.has(p.key))) expect(clips[h.key]).toMatchObject({ en: h.en, speaker: h.speaker });
});

interface Node { type: string; speaker?: string; en?: string }
/** 直接讀劇本的檔，不經過 scripts/list-voice.ts：拿產生器來比，產生器自己標錯人就看不出來 */
test('要錄音的清單：每一句是誰說的、說什麼，都和劇本一樣，也沒有漏掉誰', () => {
  const scripts = new Map<string, { hush?: boolean; nodes: Record<string, Node> }>();
  for (const [dir, key] of [['story', 'chapterId'], ['quests', 'questId'], ['roads', 'taleId']] as const)
    for (const f of readdirSync(`src/content/${dir}`)) if (f.endsWith('.json')) { const s = JSON.parse(readFileSync(`src/content/${dir}/${f}`, 'utf-8')); scripts.set(s[key], s); }
  const wrong: string[] = [], listed = new Set<string>();
  for (const row of readFileSync('docs/voice-lines.tsv', 'utf-8').trimEnd().split('\n').slice(1)) {
    const [file, speaker, en] = row.split('\t') as [string, string, string], [id, at] = file.replace('.mp3', '').split('/') as [string, string], n = scripts.get(id)?.nodes[at];
    listed.add(`${id}/${at}`);
    const who = n?.type === 'line' ? n.speaker : n?.type === 'narration' ? 'narrator' : '劇本裡沒有這一句';
    if (who !== speaker || n?.en !== en) wrong.push(`${file} 清單寫 ${speaker}，劇本是 ${who}`);
  }
  expect(wrong.slice(0, 20)).toEqual([]);
  // 不錄的只有兩種：要填進孩子或小龍名字的，和靜音那一幕的旁白
  const left = [...scripts].flatMap(([id, s]) => Object.entries(s.nodes).filter(([at, n]) => n.en && !listed.has(`${id}/${at}`) && !/\{(name|dragon)\}/.test(n.en) && !(s.hush && n.type === 'narration')).map(([at]) => `${id}/${at}`));
  expect(left).toEqual([]); expect(listed.size).toBeGreaterThan(20_000);
});
