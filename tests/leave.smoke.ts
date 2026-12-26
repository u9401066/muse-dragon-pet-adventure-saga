/** Smoke：每個出題的畫面都離得開，字和位置都一樣（docs/leave.md） */
import { describe, expect, test } from 'bun:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { StoryNode } from '../src/content/schema.ts';
import '../src/ui/packs-all.ts';
import { questZones, roadTales } from '../src/content/catalog.ts';
import { scriptOf, zones, type Script } from '../src/ui/content.ts';
import { StoryPanel } from '../src/ui/StoryPanel.tsx';

const none = () => undefined;
const page = (story: Script, at: string, again?: true) => renderToStaticMarkup(h(StoryPanel, {
  story, at, again, hear: false, finder: '回來找「湯瑪」', holds: () => false, told: () => [{ id: '前一頁' }] as never, onLeave: none,
  onAt: none, onAnswer: none, onBattle: none, onFlag: none, onGrade: none, onStop: none, onShut: none, onEnding: none,
}));
const scripts = [...zones.map((z) => z.story), ...questZones.map((q) => q.id), ...roadTales.map((r) => r.id)].map(scriptOf);
const first = (type: StoryNode['type']) => { for (const s of scripts) for (const [id, n] of Object.entries(s.nodes)) if (n.type === type) return { s, id }; throw new Error(`全作沒有 ${type}`); };

describe('先離開', () => {
  test.each(['narration', 'line', 'tale', 'passage', 'choice', 'testify', 'order', 'mend', 'recall', 'write'] as const)('故事讀到 %s 可以先停下來', (type) => {
    const { s, id } = first(type);
    expect(page(s, id).match(/>先離開</g)).toHaveLength(1);
    expect(page(s, id, true)).toContain('>先離開<');
  });
  test('結局和闔書本來就有自己的按鈕，不多放一顆', () => {
    for (const type of ['ending', 'close'] as const) { const { s, id } = first(type); expect(page(s, id)).not.toContain('>先離開<'); }
  });
  test('會出題的檔案都用同一顆「先離開」；新增出題畫面要一起放', async () => {
    // 戰鬥有自己的「離開・重來」（battle/Leave.tsx）；其餘幾個是積木，由用它們的畫面負責離開
    const own = ['battle/Question.tsx', 'NameCall.tsx', 'Quiz.tsx', 'Hands.tsx', 'Coda.tsx'], ui = `${import.meta.dir}/../src/ui`;
    expect(await Bun.file(`${ui}/battle/Leave.tsx`).text()).toContain('離開・重來');
    expect(await Bun.file(`${ui}/BattlePanel.tsx`).text() + await Bun.file(`${ui}/battle/Question.tsx`).text()).toMatch(/<Leave\b/);
    const missing: string[] = [];
    for (const f of new Bun.Glob('**/*.tsx').scanSync(ui)) {
      const text = await Bun.file(`${ui}/${f}`).text();
      if (/<(Choices|Hands|Reading)\b|className="tiles"/.test(text) && !/<Leave\b|onLeave=/.test(text) && !own.includes(f)) missing.push(f);
    }
    expect(missing).toEqual([]);
  });
});
