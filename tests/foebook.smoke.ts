/** 失名者圖鑑與證詞關 */
import { expect, test } from 'bun:test';
import '../src/ui/packs-all.ts';
import { foes, quests, scripts, tales } from '../src/ui/content.ts';
import { metFoes } from '../src/ui/FoeBook.tsx';

test('圖鑑只列遇過的：叫回真名的看得到全部，輸過的還沒有真名', () => {
  const [a, b] = foes as [typeof foes[number], typeof foes[number]];
  expect(metFoes({ restored: [], losses: {} })).toEqual([]);
  expect(metFoes({ restored: [b.id, '不存在'], losses: { [a.id]: { times: 1, kept: 0 }, [b.id]: { times: 2, kept: 0 } } }).map((m) => [m.foe.id, m.named])).toEqual([[a.id, false], [b.id, true]]);
});

test('證詞關的每一句錯話，都有一張找得到的紀錄和一句回話；紀錄不重複', () => {
  let seen = 0;
  for (const s of [...scripts, ...quests, ...tales]) for (const n of Object.values(s.nodes)) if (n.type === 'testify') {
    seen++;
    const wrong = n.claims.filter((c) => c.evidence);
    expect(wrong.length).toBeGreaterThan(0);
    for (const c of wrong) { expect(n.evidence.some((e) => e.id === c.evidence)).toBe(true); expect(c.reply).toBeTruthy(); }
    expect(new Set(n.evidence.map((e) => e.title + e.quote)).size).toBe(n.evidence.length);
    expect(new Set(n.claims.map((c) => c.text)).size).toBe(n.claims.length);
  }
  expect(seen).toBeGreaterThan(60);
});
