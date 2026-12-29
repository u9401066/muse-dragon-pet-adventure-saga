/**
 * 手札與詞義的配圖巡檢。從專案根目錄執行 bun scripts/check-note-art.ts [清冊輸出目錄]。
 * 只讀取內容與美術，透過 React 實際點開詞義、展開筆記，另外核對同一主題在其他畫面沿用的圖。
 * 統計按入口分開，不把場景插畫、可展開的讀圖頁或重複用圖算成專屬手稿。
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { relative, resolve } from 'node:path';
import { createElement as h, type ComponentProps } from 'react';
import { renderToStaticMarkup as render } from 'react-dom/server';
import '../src/ui/packs-all.ts';
import { defaultSave } from '../src/save/types.ts';
import { bridgeFlags } from '../src/content/crossings.ts';
import { handIn, scripts, readings, stones, crops } from '../src/ui/content.ts';
import { NOTE, TRACE, SCENE } from '../src/ui/art-list.ts';
import { taleArt } from '../src/ui/art.ts';
import { gentleText } from '../assets/gentle/display.ts';
import { CropShelf } from '../src/ui/Plot.tsx';
import { stepBack } from '../src/ui/back.ts';
import { termsIn } from '../src/engine/lexicon.ts';
import { Page } from '../src/ui/StoryPanel.tsx';
import { Remark } from '../src/ui/Notes.tsx';
import { Slips } from '../src/ui/slips.tsx';
import { places, slipsAt } from '../src/ui/truth/slips.ts';
import { FoeOrigin } from '../src/ui/FoeOrigin.tsx';
import { FOES } from '../src/ui/battle-art.ts';
import { FieldText, WaysideBook } from '../src/ui/Wayside.tsx';
import { fieldIds, fieldNote } from '../src/ui/nature/field-notes.ts';
import { roadPages, pastPages, realm, lookedAt, stampOf, taleAt, pageAt } from '../src/ui/realm.ts';
import { placeIndex } from '../src/ui/place-index.ts';
import { AtlasProfile } from '../src/ui/AtlasProfile.tsx';
import { entries } from '../src/ui/nature/entries.ts';
import { more } from '../src/ui/nature/more.ts';
import { pictures } from '../src/ui/nature/pictures.ts';
import { animalName, type Animal } from '../src/ui/nature/sightings.ts';
import { notes as wildNotes } from '../src/ui/nature/wild-notes.ts';
import { onPage } from '../tests/page.ts';
import origins from '../src/content/foe-notes.json';
import truth from '../src/content/truth.json';
import marks from '../assets/notes/marks.json';

const out = process.argv[2];
const root = process.cwd();
const rows: Row[] = [], faults: string[] = [];
interface Row {
  group: string;
  category: string;
  id: string;
  title: string;
  status: string;
  picture: string;
  candidate: string;
  memo: string;
  fingerprint: string;
}
const hash = (s: string | Uint8Array) => new Bun.CryptoHasher('sha256').update(s).digest('hex').slice(0, 16);
const images = new Map<string, string>();
function picture(url?: string) {
  if (!url) return '';
  const path = relative(root, url);
  if (!existsSync(path)) { faults.push('圖片不存在 ' + path); return ''; }
  if (!images.has(path)) images.set(path, hash(readFileSync(path)));
  return path;
}
function add(group: string, category: string, id: string, title: string, status: string, art = '', candidate = '', memo = '', content = '') {
  const fingerprint = hash([id, title, content, art, images.get(art) ?? '', status].join('\n'));
  rows.push({ group, category, id, title, status, picture: art, candidate, memo, fingerprint });
}
const firstImage = (html: string) => html.match(/<img [^>]*?src="([^"]+)"/)?.[1];
const drawings = await Bun.file('docs/notes-art.json').json() as Record<string, { draw: string }>;
const ideas = new Map<string, string>();
for (const m of readFileSync('docs/scene-list.md', 'utf8').matchAll(/^\| [\x60]([^\x60]+)[\x60] \| [^|]*\| ([^|]+)\|/gm)) {
  if (SCENE[m[1]!]) ideas.set(m[1]!, m[2]!);
}
const noteList = [
  ...scripts.flatMap(s => s.remark ? [{ id: 'chapterId' in s ? s.chapterId : 'questId' in s ? s.questId : s.taleId, source: s.title, note: s.remark }] : []),
  ...readings.flatMap(r => r.remark ? [{ id: r.readingId, source: r.title, note: r.remark }] : []),
];
const allNotes = new Set(noteList.map(n => n.id));
const listed = new Set(places.flatMap(p => slipsAt(p, null).map(s => s.id)));
const plan: string[] = [];
const at = marks as Record<string, number[][]>;
for (const { id, source, note } of noteList) {
  const slip = render(h(Slips, { id }));
  const extra = [...slip.matchAll(/<summary[^>]*>([^<]+)<\/summary>/g)].map(m => m[1]!.trim()).join('、');
  const image = picture(firstImage(render(h(Remark, { id, of: note }))));
  const file = 'assets/notes/' + id + '.webp', exists = existsSync(file);
  const pinned = note.sketch?.length === at[id]?.length && at[id]?.every(([x, y]) => x! >= 6 && x! <= 94 && y! >= 4 && y! <= 96);
  if (exists && (!pinned || image !== file)) faults.push(id + ' 有圖但掛接或定位異常');
  if (!listed.has(id)) faults.push(id + ' 未列入家長小註');
  let state = image === file && pinned ? '專屬手稿已接' : image ? '有圖待核對' : exists ? '有檔未接' : '尚無手稿';
  if (!exists && drawings[id]) state = '有畫單待繪';
  add('手札', note.kind, id, note.title, state, image, '', [source, note.sketch?.join('、'), extra && '另有附頁 ' + extra].filter(Boolean).join('／'), JSON.stringify(note));
  if (!drawings[id] && !exists) plan.push([id, note.kind, note.title, note.sketch?.join('、'), note.text, note.sources.join(' ')].join('\t'));
}
for (const id of new Set([...readdirSync('assets/notes').filter(f => f.endsWith('.webp')).map(f => f.slice(0, -5)), ...Object.keys(NOTE), ...Object.keys(at), ...Object.keys(drawings)])) {
  if (!allNotes.has(id)) faults.push(id + ' 無法對回小註');
}
for (const s of stones) {
  if (!listed.has(s.id)) faults.push(s.id + ' 未列入家長小註');
  add('名字石', s.line, s.id, s.note.title, '遊戲字形另列', '', '', s.word, s.note.text);
}
for (const c of crops) {
  const image = picture(firstImage(render(h(CropShelf, { grown: { [c.id]: 1 } }))));
  add('收成', '田園', c.id, c.name, image ? '同頁附圖' : '收成小註未接', image, picture(TRACE['plot-' + c.id + '-3']), '核對成熟作物與說明', c.fact);
}
for (const o of origins.origins) {
  const art = picture(firstImage(render(h(FoeOrigin, { id: o.id }))));
  add('失名者', o.root, o.id, o.note.slice(0, 18), art ? '有圖待核對' : '小註無實物圖', art, picture(FOES[o.id]?.restored), '遊戲角色僅供比對，另需真實原型圖', o.note);
}
for (const t of truth.truths) add('世界設定', t.mark, t.id, t.what, '設定頁僅文字', '', '', '延伸閱讀', JSON.stringify(t));

const r = realm(), ids = fieldIds();
for (const id of ids) {
  const entry = fieldNote(r, id);
  if (!entry) { faults.push(id + ' 找不到野外觀察'); continue; }
  const html = render(h(FieldText, { entry, open: true, reading: true }));
  const img = picture(firstImage(html));
  add('野外觀察', entry.kind, id, entry.name, img ? '同頁附圖' : html.includes('<svg') ? '實測剖面' : '無圖', img, '', entry.remark?.title ?? '', JSON.stringify({ ...entry, url: img }));
}
const seen = [...roadPages, ...pastPages].map(w => lookedAt(w.id));
await onPage(h(WaysideBook, { flags: seen }), async (doc, step) => {
  const articles = [...doc.querySelectorAll<HTMLElement>('article')];
  for (const w of [...roadPages, ...pastPages]) {
    const row = articles.find(a => a.querySelector('b')?.textContent === w.name && !a.dataset.checked);
    if (!row) { faults.push('找不到觀察牌 ' + w.id); continue; }
    row.setAttribute('data-checked', '1');
    await step(() => row.querySelector('button')!.click());
    const art = picture(row.querySelector('img')?.getAttribute('src') ?? '');
    if (art !== relative(root, w.url) || (!!w.note !== !!row.querySelector('.remark'))) faults.push('觀察牌掛接不同 ' + w.id);
    add('觀察牌', pastPages.some(p => p.id === w.id) ? '舊存檔' : '現行', w.id, w.name, art ? '同頁附圖' : '無圖', art, '', w.note ? '有小註' : '只有觀察短文', w.note || w.look);
  }
});
for (const e of [...entries, ...more]) {
  const image = picture(pictures[e.id] ?? pageAt.get(e.page)?.url);
  add('自然圖鑑', e.kind, e.id, e.name, pictures[e.id] ? '物種圖' : image ? '借用周遭環境' : '無圖', image, '', e.habitat, e.fact);
}
for (const [key, o] of Object.entries(wildNotes)) add('野生動物', '行蹤', key, animalName(key as Animal), '同頁附圖', picture(o.image), '', '', o.fact);
const { progress } = defaultSave('旅人', 7);
const before = r.mistStep;
try {
  r.retreat(4);
  progress.flags.push(...bridgeFlags, ...r.stations.map(s => stampOf(s.id)), ...seen, ...ids.map(lookedAt));
  for (const spot of r.spots) {
    const tale = taleAt(spot);
    if (tale) progress.story[tale.id] = { beat: 1, at: null, ending: 'end', turns: [] };
  }
  for (const p of placeIndex(progress, r.stops.map(s => s.name))) {
    const image = picture(p.image);
    const profile = !image && render(h(AtlasProfile, { place: p })).includes('<svg');
    add('地理誌', p.kind, p.id, p.name, image ? '同頁附圖' : profile ? '實測剖面' : '無圖', image, '', p.chart ?? '', p.note);
  }
} finally { r.retreat(before); }

const pages = new Map<string, ComponentProps<typeof Page>>();
for (const s of scripts) {
  const name = 'chapterId' in s ? s.chapterId : 'questId' in s ? s.questId : s.taleId;
  for (const [id, node] of Object.entries(s.nodes)) if ((node.type === 'tale' || node.type === 'passage') && node.glossary?.length) {
    pages.set(name + '/' + id, { node, tale: node.type === 'tale', art: taleArt(name, id), grade: 'grade' in s ? s.grade : s.gradeBand[0], done: '好', onDone() {} });
  }
}
for (const r of readings) pages.set(r.readingId, { node: { ...r, hand: handIn(r) }, grade: r.grade, done: '好', onDone() {} });
const referenced = new Map<string, string>();
const possible = (word: string) => {
  if (referenced.has(word)) return referenced.get(word);
  const key = word.length >= 2 && /\p{Script=Han}/u.test(word) ? [...ideas].find(([, s]) => s.includes(word))?.[0] : undefined;
  const path = key ? picture(SCENE[key]) : '';
  referenced.set(word, path);
  return path;
};
for (const [key, page] of pages) {
  await onPage(h(Page, page), async (doc, step) => {
    const split = termsIn(page.node.glossary ?? []);
    const buttons = [...doc.querySelectorAll<HTMLButtonElement>('.term')];
    for (const [i, t] of (page.node.glossary ?? []).entries()) {
      const word = gentleText(t.word), id = key + '/' + i;
      const button = buttons.find(b => b.textContent!.toLowerCase() === word.toLowerCase() || split(b.textContent!).some(s => s.term?.word === t.word));
      if (button) await step(() => button.click());
      const gloss = button && doc.querySelector('.gloss');
      const ok = !!gloss?.textContent?.includes(gentleText(t.meaning));
      if (!ok) faults.push(id + ' ' + word + (button ? ' 開啟後不同義' : ' 找不到連結'));
      const art = picture(gloss?.querySelector('img')?.getAttribute('src') ?? '');
      if (gloss) {
        const close = [...doc.querySelectorAll('button')].find(b => b.dataset.back === 'detail');
        if (!close) faults.push(id + ' 沒有收起按鈕');
        else {
          await step(() => i % 3 === 0 ? close.click() : i % 3 === 1 ? button!.click() : stepBack(doc, true));
          if (doc.querySelector('.gloss')) faults.push(id + ' 無法收起');
        }
      }
      const checked = key === 'ch-g3-harbor-bowl/t00' ? word === '茶亭' ? 'ch-g3-harbor-bowl--t00' : word === '燈罩' ? 'm7-ask-everything--t02' : '' : '';
      const candidate = checked ? picture(SCENE[checked]) : possible(word);
      const memo = checked ? '已目視原畫，需取局部' : candidate ? '同詞畫單僅供比對' : page.art ? '本幕另有情境圖' : '';
      add('詞條', /\p{Script=Han}/u.test(word) ? '中文' : '其他', id, word, !ok ? '連結異常' : art ? '詞義已附圖' : '詞義未附圖', art, candidate, memo + '／' + t.meaning, t.meaning);
    }
  });
}
const quantity = <T>(list: T[], key: (row: T) => string) => {
  const n: Record<string, number> = {};
  for (const row of list) { const id = key(row); n[id] = (n[id] ?? 0) + 1; }
  return n;
};
const seenKeys = new Set<string>();
for (const row of rows) {
  const key = row.group + '/' + row.id;
  if (seenKeys.has(key)) faults.push('代號重複 ' + key);
  seenKeys.add(key);
}
const groupNames = [...new Set(rows.map(r => r.group))];
const summary = groupNames.map(group => {
  const list = rows.filter(row => row.group === group);
  return { group, count: list.length, status: quantity(list, x => x.status), images: new Set(list.map(x => x.picture).filter(Boolean)).size, candidates: list.filter(x => x.candidate && !x.picture).length };
});
const terms = rows.filter(x => x.group === '詞條');
const words = new Set(terms.map(t => t.title));
const stats = { summary, glossaryPages: pages.size, words: words.size, variants: new Set(terms.map(t => t.title + '/' + t.memo.split('／').slice(1).join('／'))).size, supplementary: rows.filter(r => r.group === '手札' && r.memo.includes('另有附頁')).length, familyList: listed.size, unplanned: plan.length, faults };
for (const row of summary) console.log(row.group, row.count, JSON.stringify(row.status), '共', row.images, '檔');
console.log('詞義', pages.size, '頁', words.size, '詞', stats.variants, '種說明。另有附頁', stats.supplementary, '張，待補構圖', plan.length, '張。');
if (out) {
  await Bun.write(resolve(out, 'summary.json'), JSON.stringify(stats, null, 2) + '\n');
  await Bun.write(resolve(out, 'notes.tsv'), ['入口\t分類\t位置\t題目\t顯示狀態\t顯示圖片\t候選圖片\t審查線索\t內容指紋', ...rows.map(r => Object.values(r).map(v => v.replace(/[\t\n\r]+/g, ' ')).join('\t'))].join('\n') + '\n');
  await Bun.write(resolve(out, 'pending.tsv'), ['代號\t類別\t題目\t標示\t說明\t參考', ...plan].join('\n') + '\n');
}
if (faults.length) {
  console.error('掛接異常', faults.length, '筆', faults.slice(0, 10));
  process.exitCode = 1;
}
