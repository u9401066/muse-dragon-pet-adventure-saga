/** 石磨鎮英文口白、對話和聽寫必須指向同一份 Muse 錄音。 */
import { expect, test } from 'bun:test';
import { clips } from '../assets/voice/clips.ts';
import { heardIn, scriptOf } from '../src/ui/content.ts';
import '../src/ui/packs-all.ts';

test('石磨鎮每句英文都能找到原聲，聽寫只選已配音台詞', () => {
  const script = scriptOf('ch-g3-millstone-wall');
  const lines = Object.entries(script.nodes).filter(([, n]) => (n.type === 'line' || n.type === 'narration') && n.en);
  expect(lines).toHaveLength(48);
  // 台詞改寫後等 Muse 重錄。重錄前播放時會改用裝置語音，不會念出舊句子
  const redo = ['n04', 'n07d', 'n12', 'n13a'];
  for (const [id, node] of lines) {
    if (node.type !== 'line' && node.type !== 'narration') throw Error('非對話節點');
    const key = script.id + '/' + id;
    if (redo.includes(id)) { expect(clips[key]!.en).not.toBe(node.en); continue; }
    expect(clips[key]).toMatchObject({ speaker: node.type === 'line' ? node.speaker : 'narrator', en: node.en });
    expect(clips[key]!.src).toBeTruthy();
  }
  const prompts = heardIn(script);
  expect(prompts).toHaveLength(15);
  for (const h of prompts.filter((p) => !redo.some((id) => p.key === `${script.id}/${id}`))) expect(clips[h.key]).toMatchObject({ en:h.en, speaker:h.speaker });
});
