/** 0.2 的路邊故事不應誤用其他人的臉，或只靠 neutral 掩蓋缺漏。 */
import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { files } from '../../src/content/roads/index.ts';
import { roadTaleSchema } from '../../src/content/schema.ts';
import { faceOf, taleArt } from '../../src/ui/art.ts';
import { PORTRAIT } from '../../src/ui/art-list.ts';

test('長路分鏡表逐張對到可看圖的節點，人物台詞有原表情', () => {
  const list = readFileSync(new URL('../../docs/scene-list.md', import.meta.url), 'utf8');
  const scenes = [...list.matchAll(/^\| `(w[35]-[a-z0-9-]+)--([a-z0-9]+)`/gm)];
  const stories = files.map(file => roadTaleSchema.parse(file)).filter(t => t.status === 'published');
  const covered = new Set<string>();
  for (const [, id, shot] of scenes) {
    const story = stories.find(t => t.taleId === id);
    const key = id + '--' + shot;
    expect(['narration','line','passage','tale'], key).toContain(story?.nodes[shot!]?.type);
    expect(taleArt(id!, shot!), key).toEndWith('/' + key + '.webp');
    covered.add(id!);
  }
  expect(covered.size).toBeGreaterThanOrEqual(50);
  expect(scenes.length).toBeGreaterThanOrEqual(101);
  for (const t of stories) {
    if (!covered.has(t.taleId)) continue;
    for (const actor of Object.keys(t.cast)) {
      const code = faceOf(actor, t.cast);
      expect(PORTRAIT[code + '-neutral'], t.taleId + '/' + actor).toBeTruthy();
    }
    for (const n of Object.values(t.nodes)) {
      if (n.type !== 'line' || !t.cast[n.speaker]) continue;
      const key = faceOf(n.speaker, t.cast) + '-' + (n.expr ?? 'neutral');
      expect(PORTRAIT[key], t.taleId + '/' + key).toEndWith('/' + key + '.webp');
    }
  }
});
