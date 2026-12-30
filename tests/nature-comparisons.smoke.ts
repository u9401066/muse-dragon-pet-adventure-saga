import { AnimalTracks, start, type Round } from '../src/ui/nature/AnimalTracks.tsx';
import { trails, riddles, riddleById } from '../src/ui/nature/clues.ts';
import { sun } from '../assets/map/daylight/sun.ts';
import { content } from '../src/ui/content.ts';
import { defaultSave } from '../src/save/types.ts';
import { Book } from '../src/save/book.ts';
import { settleBatch } from '../src/save/server.ts';
import { animals, firstSight, sightings } from '../src/ui/nature/sightings.ts';
import { aboveSea, WildJournal } from '../src/ui/nature/WildJournal.tsx';
import { expect, test } from 'bun:test';
import { existsSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { comparisons } from '../src/ui/nature/comparisons.ts';
import { FieldGuide } from '../src/ui/nature/FieldGuide.tsx';
import { entries } from '../src/ui/nature/entries.ts';
import { more } from '../src/ui/nature/more.ts';
import { pictures } from '../src/ui/nature/pictures.ts';
import { lookedAt } from '../src/ui/realm.ts';
import { DeskContext, type Desk } from '../src/ui/desk.ts';

test('對照沿用七處見聞和臺灣圖版，只顯示已讀的地景，不替原有物種簽到',()=>{
  const flags=['cleft-inside','cleft-pen','school-south','pond-board','tea-bowls','border-heron','border-flag'].map(lookedAt);
  const all=[...entries,...more];
  expect(comparisons([]).size).toBe(0);
  const pairs=comparisons(flags);
  expect(pairs.size).toBe(flags.length);
  for(const [id,{place,prompt}] of pairs){
    expect(all.some(e=>e.id===id)).toBe(true);
    expect(existsSync(pictures[id]!)).toBe(true);
    expect(existsSync(place.url)).toBe(true);
    expect([...comparisons([lookedAt(place.id)]).keys()]).toEqual([id]);
    expect(prompt).toContain('？');
  }
  const render=(flags:string[])=>renderToStaticMarkup(createElement(FieldGuide,{head:null,flags}));
  const start=render([]), later=render(flags);
  expect(render([lookedAt('field-trail-mist'),lookedAt('field-tree-pass')])).toContain('走訪線索 0／'+all.length);
  expect(render([lookedAt('field-tree-mist')])).toContain('走訪線索 1／'+all.length);
  expect(render([lookedAt('field-tree-mist'),lookedAt('roadside-10')])).toContain('走訪線索 1／'+all.length);
  expect(start).not.toContain('對照・');
  expect(later).toContain('走訪線索 0／'+all.length);
  for(const {place} of pairs.values())expect(later).toContain('對照・'+place.name);
  expect(later).not.toContain('<img');
});

test('野外初見經過伺服器存讀，與路牌進度分開，重逢不重寫時間地點', async () => {
  const now = new Date('2026-11-11T06:00:00Z');
  const before = defaultSave('測試旅人', 3, now);
  before.progress.flags.push(lookedAt('nature-muntjac'));
  let stored = before;
  const book = new Book({
    where: 'cloud', read: async () => stored, aside: null, remove: async () => {}, write: async () => {},
    send: async (_, batch) => (stored = settleBatch(stored, batch, now, content).save),
  }, 0, before, content, () => {}, () => now);
  const oldTerm = sun.term, oldTime = sun.now;
  try {
    const page = () => renderToStaticMarkup(createElement(WildJournal, { records: sightings(stored.progress.flags) }));
    expect(page()).toContain('看過 0 種，還有 30 種');
    sun.term = 'first';
    sun.now = 12;
    expect(firstSight(book, 'magpie', 575.963, 798.081)).toBe('長尾一家');
    sun.term = 'winter';
    sun.now = 21;
    expect(firstSight(book, 'magpie', 612, 799)).toBeUndefined();
    expect(firstSight(book, 'leopard-cat', 576.300, 798.446)).toBe('林邊貓');
    await book.flush();
    expect(stored.progress.flags.length).toBe(before.progress.flags.length + 2);
    const html = page();
    expect(html).toContain('在臺灣，牠叫石虎');
    expect(html).toContain('辨認線索・田埂上的腳印');
    expect(html).toContain('初見・冬天夜晚');
    expect(html).toContain('初見・秋天白天');
    expect(html).toContain('長明城往西約 6 公里');
    expect(html).toContain('<img');
    // 海邊的三座城，翻開來也看得到高過海面多少，不是零
    expect(([[590, 1105], [1000, 1010], [880, 1078]] as const).map((at) => aboveSea([...at]))).toEqual(['比海面高 9 公尺左右。', '比海面高 13 公尺左右。', '比海面高 30 公尺左右。']);
    const index = renderToStaticMarkup(createElement(FieldGuide, { head: null, flags: stored.progress.flags }));
    expect(index).toContain('走訪線索 1／');
    expect(index).toContain('生態觀察手札〔2〕');
    expect(index).not.toContain('<img');
    for (const key of Object.keys(animals)) firstSight(book, key, 601.578, 805.054);
    await book.flush();
    expect(page()).toContain('看過 30 種，還有 0 種');
    expect(stored.progress.flags.length).toBe(before.progress.flags.length + 30);
  } finally {
    sun.term = oldTerm;
    sun.now = oldTime;
    book.close();
  }
});

test('舊存檔不補登目擊，忽略無效或重複紀錄', () => {
  const records = sightings([lookedAt('nature-muntjac'), 'wild:unknown:first:day:20.000:20.000',
    'wild:muntjac:constructor:day:20.000:20.000', 'wild:muntjac:first:day:1200.000:35.000',
    'wild:muntjac:first:dawn:582.555:805.420', 'wild:muntjac:summer:dusk:580.500:808.100']);
  expect(records).toEqual([{ key: 'muntjac', season: 'first', part: 'dawn', at: [582.555, 805.420] }]);
});

test('小龍在身旁才幫忙找線索，序章、晚梨村和尾聲都能自己猜', () => {
  const save = defaultSave('測試旅人',3);
  save.dragon.name='豆花';save.dragon.named=true;
  const show=(alone=false)=>renderToStaticMarkup(createElement(AnimalTracks,{
    round:start(0), change:()=>{}, companion:alone?undefined:save,
  }));
  const quiet=(html:string)=>{
    expect(html).not.toContain('豆花');
    expect(html).not.toContain('class="face"');
    expect(html).toContain('這是誰留下的？');
    expect(html).toContain('再看一條線索');
  };
  quiet(show(true));
  expect(show()).toContain('豆花發現了什麼？');
  expect(show()).toContain('請豆花幫忙');
  const done={beat:1, at:null, turns:[], ending:'end'};
  save.progress.story['m7-fog-bell-silent']=done;
  quiet(show());
  save.progress.story['m7-read-the-road']=done;
  expect(show()).toContain('aria-label="豆花"');
  save.progress.story['m7-pick-up-the-pen']={...done,ending:null};
  quiet(show());
  save.progress.story['m7-pick-up-the-pen']=done;
  expect(show()).toContain('請豆花幫忙');
});

test('六種棲地的推理都能尋求提示、比對其他可能、翻圖查證，不預載答案圖', () => {
  const render = (round: Round) => renderToStaticMarkup(createElement(AnimalTracks, { round, change: () => {} }));
  const records = [...entries, ...more].filter(e => e.kind === '動物');
  const names = new Set([...records.map(e => e.name), ...Object.values(animals)]);
  expect(trails).toHaveLength(6);
  expect(riddles).toHaveLength(31);
  expect(riddleById.size).toBe(names.size);
  for (const key of Object.keys(animals)) expect(riddleById.has(key)).toBe(true);
  for (const [index, r] of riddles.entries()) {
    expect(new Set([...r.others, r.id]).size).toBe(3);
    expect([r.trace,r.first,r.more,r.mark].join('')).not.toMatch(/臺灣|彰化|八卦山|嘉義|墾丁|臺南|保育員|照片|平屋頂|斑馬線/);
    if (['dwarf-crow','farmland-frog','milkfish'].includes(r.id)) expect(r.first).not.toMatch(/蝴蝶|蛙|魚/);
    const before = render(start(index));
    expect(before).toContain(r.first);
    expect(before).not.toContain(r.more);
    expect(before).not.toContain(r.mark);
    expect(before).not.toContain('class="plate"');
    const ask = render({ index, hints: 1 });
    expect(ask).toContain(r.more);
    expect(ask).not.toContain(r.mark);
    expect(render({ index, hints: 2 })).toContain(r.mark);
    for (const guess of r.others) {
      const retry = render({ index, hints: 1, guess });
      expect(retry).toContain(riddleById.get(guess)!.mark);
      expect(retry).toContain('再看一條線索');
      expect(retry).toContain('把這個特徵跟上面的線索比一比');
      expect(retry).not.toContain('class="plate"');
    }
    const solved = render({ index, hints: 0, guess: r.id });
    expect(solved).toContain(r.mark);
    expect(solved).toContain('class="plate"');
    expect(solved).not.toContain('請小龍幫忙');
    expect(solved).not.toContain('再看一條線索');
    const name = solved.match(/<h3>([^<]+)<small>臺灣・/)![1]!;
    expect(names.delete(name)).toBe(true);
  }
  expect(names.size).toBe(0);
});

test('猜動物的名牌寫孩子替小龍取的名字，沒取過就寫小龍', () => {
  const plate = (dragon: string) => renderToStaticMarkup(createElement(DeskContext.Provider, { value: { dragon } as Desk }, createElement(AnimalTracks, { round: start(0), change: () => {}, companion: defaultSave('旅人',3) })));
  expect(plate('阿銀')).toContain('阿銀');
  expect(plate('')).not.toContain('阿銀'); expect(plate('')).toMatch(/track-dialogue.*?小龍.*?小龍發現了什麼/s);
});
