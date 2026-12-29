/** 電子小說（docs/ebook.md） */
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'bun:test';
import '../src/ui/packs-all.ts';
import { novelIndex } from '../scripts/novel.ts';
import type { Volume } from '../src/engine/novel.ts';
import { lay, lead, LAST, quoted, readAll, route, words } from '../src/engine/novel.ts';
import { nested } from '../src/engine/typeset.ts';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { paras } from '../src/ui/paras.tsx';
import { retell } from '../src/engine/retell.ts';
import { quests, scriptOf, scripts, tales, zones } from '../src/ui/content.ts';
import { finishedOf } from '../src/ui/book/Novel.tsx';
import { latest } from '../src/ui/Title.tsx';
import { packsOf } from '../scripts/list-content.ts';
import { defaultSave } from '../src/save/types.ts';

const text = readFileSync(`${import.meta.dir}/../src/content/novel.json`, 'utf-8'), book = JSON.parse(text) as Volume[];
const main = book.flatMap((v) => v.main), side = book.flatMap((v) => v.side), leaves = [...main, ...side].flatMap((s) => s.leaves);

describe('目錄', () => {
  test('和劇本對得上（改了劇本要重跑 bun run content）', () => expect(novelIndex()).toBe(text));
  test('序章加二十章，每一篇故事剛好出現一次，支線都在外傳', () => {
    expect(main.length).toBe(21);
    expect(leaves.length).toBe(scripts.length);
    expect(new Set(leaves.map((l) => l.id)).size).toBe(leaves.length);
    const story = new Set([...zones.map((z) => z.story), ...quests.filter((q) => q.thread === 'main').map((q) => q.questId)]);
    expect(side.flatMap((s) => s.leaves).filter((l) => story.has(l.id))).toEqual([]);
    expect(side.flatMap((s) => s.leaves).filter((l) => tales.some((t) => t.taleId === l.id)).length).toBe(tales.length);
    expect(main.at(-1)!.leaves.at(-1)!.id).toBe(LAST);
  });
  test('每一篇都記得自己在哪一包', () => {
    const packs = packsOf(), at = (pack: string) => { const p = packs[pack]!; return JSON.stringify([p.stories, p.quests, p.tales]); };
    for (const pack of new Set(leaves.map((l) => l.pack))) { const all = at(pack); for (const l of leaves) if (l.pack === pack) expect(all.includes(`"${l.id}"`), l.id).toBe(true); }
  });
});

describe('內文', () => {
  test('每一篇都從頭走到結局，段落不是空的，也沒有留下操作說明的記號', () => {
    for (const l of leaves) {
      const s = scriptOf(l.id), told = retell(s, { beat: s.beats.length, at: null, ending: l.ending, turns: l.turns }), body = lay(told);
      expect(told.at(-1)?.node.type, l.id).toBe('ending');
      expect(body.at(-1)?.kind, l.id).toBe('diary');
      expect(words(body), l.id).toBeGreaterThan(300);
      expect(body.filter((p) => 'text' in p && !p.text.trim()), l.id).toEqual([]);
    }
  });
  test('猜錯會繞回來的選項都走一遍，題目只寫一次', () => {
    const line = (t: string, next: string) => ({ type: 'line', speaker: 'a', text: t, next }) as const;
    const s = { id: 't', beats: [{ at: 'q' }] as never, nodes: { q: { type: 'choice', prompt: '他看著你。要選哪一個？', options: [{ text: '「對的。」', next: 'c' }, { text: '錯的', next: 'b' }] }, b: line('再想想。', 'q'), c: line('好。', 'z'), z: { type: 'ending', endingId: 'z', title: '結束', entry: '寫完了' } } as never };
    const r = route(s, () => false);
    expect(r).toEqual({ ending: 'z', turns: ['b/1', 'c/0'] });
    expect(lay(retell(s, { beat: 9, at: null, ending: 'z', turns: r.turns })).map((p) => [p.kind, 'text' in p ? p.text : ''])).toEqual([['tells', '他看著你。'], ['did', '錯的'], ['says', '再想想。'], ['you', '「對的。」'], ['says', '好。'], ['diary', '寫完了']]);
  });
  test('回到長明城的那一幕留在原來的先後：六年級最後一幕收在第十六章最後，不會提早說破', () => {
    const six = book.find((v) => v.volume === 6)!.main;
    expect(six.at(-1)!.leaves.at(-1)!.id).toBe('m6-beside-the-gate');
    expect(six[0]!.leaves.map((l) => l.id)).not.toContain('m6-beside-the-gate');
  });
  test('提示只留故事，引號放進引號', () => {
    expect(lead('船停了。你要怎麼做？')).toBe('船停了。');
    expect(lead('你要怎麼做？')).toBe('');
    expect(lead('把五張紙排好。')).toBe('');
    // 引號裡的問句是角色說的話；外面那一句才是問孩子的
    expect(lead('他蹲下來。「外面有很多東西。你願意去嗎？」')).toBe('他蹲下來。「外面有很多東西。你願意去嗎？」');
    expect(lead('「快一點，」他說，「太陽要掉下去了！」這次要掛哪裡？')).toBe('「快一點，」他說，「太陽要掉下去了！」');
    expect(lead('要不要寫「夠了」？')).toBe('');
    expect(quoted('他說「好」。')).toBe('「他說『好』。」');
    expect(quoted('“Ahoy!”')).toBe('“Ahoy!”');
    expect(quoted('第二題：「寫『可能』不就好了嗎？」')).toBe('「第二題：『寫「可能」不就好了嗎？』」');
    expect(nested('「匙的前面是「一」。」')).toBe('「匙的前面是『一』。」');
    expect(nested('「第一段。\n\n「第二段。」')).toBe('「第一段。\n\n「第二段。」');
    expect(nested('（只寫了一個字）\n「下')).toBe('（只寫了一個字）\n「下');
  });
  test('燈語的長行可以折，用空格推到右邊的署名真的靠右', () => {
    const page = renderToStaticMarkup(createElement('div', null, paras(`岸答：No●●●Help\n\n你們比我熟。\n${'　'.repeat(22)}漢克\n${'　'.repeat(15)}不可以。大船會撞破。`)));
    expect(page).toContain('No●●●\u200bHelp');
    expect(page).toContain('你們比我熟。<span class="by">漢克</span>');
    // 對照表的下半句也空很多格，那不是署名
    expect(page).not.toContain('不可以。大船會撞破。</span>');
  });
  test('整本書每一段的「」『』都成對，兩層不會一樣；一個人連說好幾段的，最後一段才關', () => {
    // 故意寫到一半的字條：第七次只寫了一個「下」字
    const half = new Set(['q4-leaky-kettles/p01']), wrong: string[] = [];
    for (const l of leaves) {
      const s = scriptOf(l.id);
      for (const p of lay(retell(s, { beat: s.beats.length, at: null, ending: l.ending, turns: l.turns }))) {
        if (half.has(`${l.id}/${p.id}`)) continue;
        for (const t of p.kind === 'says' ? [quoted(p.text)] : 'text' in p ? [p.text] : p.kind === 'lines' ? p.lines : p.kind === 'name' ? [p.part ?? ''] : []) {
          const open: string[] = [];
          let ok = true;
          for (const m of nested(t).matchAll(/(^|\n)?\s*([「『」』])/g)) {
            const c = m[2]!, last = open.at(-1);
            if (c === '「' || c === '『') { if (c !== last) open.push(c); else if (m[1] === undefined) ok = false; }
            else if (open.pop() !== (c === '」' ? '「' : '『')) ok = false;
          }
          if (!ok || open.length) wrong.push(`${l.id}/${p.id}：${t.slice(0, 60)}`);
        }
      }
    }
    expect(wrong).toEqual([]);
  });
});

describe('首頁', () => {
  const at = (day: string, ...done: string[]) => { const save = defaultSave(); save.sync.updatedAt = day; for (const id of done) save.progress.story[id] = { beat: 1, at: null, ending: 'x', turns: [] }; return { save }; };
  test('「繼續」是最近玩的那一本，讀不懂的存檔跳過', () => {
    expect(latest([at('2026-01-01'), { broken: true, raw: null, later: false }, at('2026-02-01')])?.slot).toBe(2);
    expect(latest([null, null, null])).toBeUndefined();
  });
  test('走完最後一幕才有全書，用讀完的那一本', () => {
    const done = at('2026-01-01', LAST);
    expect(readAll(done.save.progress)).toBe(true);
    expect(finishedOf([at('2026-03-01', 'm3-line-46'), done, null])).toBe(done.save);
    expect(finishedOf([at('2026-03-01'), null, null])).toBeNull();
  });
});
