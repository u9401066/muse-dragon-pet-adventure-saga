import { fieldNotes } from '../src/ui/Geology.tsx';
import { describe, expect, test } from 'bun:test';
import { readdirSync } from 'node:fs';
import marks from '../assets/notes/marks.json';
import '../src/ui/packs-all.ts';
import { readings, scripts } from '../src/ui/content.ts';
import { notesOf } from '../src/ui/Notes.tsx';
import { defaultSave } from '../src/save/types.ts';

const notes = [...scripts.flatMap((s) => (s.remark ? [{ id: 'chapterId' in s ? s.chapterId : 'questId' in s ? s.questId : s.taleId, of: s.remark }] : [])), ...readings.flatMap((r) => (r.remark ? [{ id: r.readingId, of: r.remark }] : []))];
const byId = new Map(notes.map((n) => [n.id, n.of]));

describe('手札小註', () => {
  test('題目不重複，來源都是 https', () => {
    const titles = notes.map((n) => n.of.title);
    expect(titles.filter((t, i) => titles.indexOf(t) !== i)).toEqual([]);
    for (const n of notes) for (const u of n.of.sources) expect(`${n.id} ${u.startsWith('https://')}`).toBe(`${n.id} true`);
  });
  test('讀完才收得到：新存檔一張也沒有，走完一個故事多一張', () => {
    const p = defaultSave('測', 3).progress;
    expect(notesOf(p)).toEqual([]);
    p.story['q3-cough-song'] = { beat: 9, at: null, ending: null, turns: [] };
    expect(notesOf(p)).toEqual([]);
    p.story['q3-cough-song'].ending = 'x';
    expect(notesOf(p).map((n) => n.id)).toEqual(['q3-cough-song']);
  });
  test('手稿圖都對得到小註，標示的個數相同、都在圖裡', () => {
    for (const f of readdirSync(`${import.meta.dir}/../assets/notes`).filter((x) => x.endsWith('.webp'))) {
      const id = f.slice(0, -5), at = (marks as Record<string, number[][]>)[id] ?? [];
      expect(`${id} ${at.length}`).toBe(`${id} ${byId.get(id)?.sketch?.length}`);
    }
    for (const [id, at] of Object.entries(marks as Record<string, number[][]>)) for (const [x, y] of at) expect(`${id} ${x! >= 6 && x! <= 94 && y! >= 4 && y! <= 96}`).toBe(`${id} true`);
  });
});

test('地質誌每幅剖面都能從一則已存在的手札小註讀到',()=>{
  expect(new Set(fieldNotes.map(row=>row[0])).size).toBe(fieldNotes.length);
  for(const [id,title,description,question,hint] of fieldNotes){
    expect(byId.has(id)).toBeTrue();
    expect([title,description,question,hint].every(t=>t.trim().length>0)).toBeTrue();
  }
});
