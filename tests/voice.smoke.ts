/** 石磨鎮英文口白、對話和聽寫必須指向同一份 Muse 錄音。 */
import { expect, test } from 'bun:test';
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
