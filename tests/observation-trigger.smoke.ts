import { expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { checkTriggers } from '../scripts/check-triggers.ts';
import { defaultSave } from '../src/save/types.ts';
import { apply } from '../src/save/actions.ts';
import { content } from '../src/ui/content.ts';
import { handy, Nearby } from '../src/ui/Nearby.tsx';
import { Lookout, WaysideBook } from '../src/ui/Wayside.tsx';
import { checkPlacements } from '../scripts/check-placements.ts';
import { lookedAt, pageAt, realm } from '../src/ui/realm.ts';
import { newMark, roadTrigger } from '../src/ui/nature/observations.ts';
import type { Play } from '../src/ui/usePlay.ts';
import { onPage } from './page.ts';

const winter = 'field-farm-castle-south-wheat-winter';
const walk = { where: 'kingdom', wayside: winter, place: null, chasing: false, near: null, friend: null, beside: null, guiding: false } as const;
const play = { walk, notice: {}, story: {}, trip: {} } as unknown as Play;

test('路旁觀察逐筆試初訪、完成、舊田塊、分支，牌子和路人仍能再看', () => {
  expect(checkTriggers(winter).errors).toEqual([]);
});

test('長明城南邊的麥田，先走不算數。記進手札後原地、換田和讀檔都不重複，旅伴能接著說話', async () => {
  let save = defaultSave();
  const html = () => renderToStaticMarkup(createElement(Nearby, { play, save }));
  const visit = () => createElement(Lookout, { id: winter, flags: save.progress.flags, onSkip: () => {}, onClose: (id = winter) => {
    const flag = newMark(id, save.progress.flags);
    if (flag) save = apply(save, { type: 'flag', flag }, new Date('2026-12-26T04:00:00Z'), content).save;
  } });
  const click = (doc: Document, label: string) => [...doc.querySelectorAll('button')].find(b => b.textContent === label)!.click();
  expect(html()).toContain('看看麥田');
  await onPage(visit(), async (doc, step) => { await step(() => click(doc, '先離開')); });
  expect(html()).toContain('看看麥田');
  await onPage(visit(), async (doc, step) => {
    await step(() => click(doc, '走到田邊看'));
    expect(doc.body.textContent).toContain('臺灣的小麥');
    await step(() => click(doc, '記進手札'));
  });
  expect(html()).not.toContain('看看麥田');
  save = JSON.parse(JSON.stringify(save));
  expect(handy(walk, roadTrigger(walk, save))).toBeFalse();
  expect(newMark(winter, save.progress.flags)).toBeUndefined();
  for (const wayside of ['field-farm-59266-83139-winter', winter])
    expect(roadTrigger({ ...walk, wayside }, save)?.reason).toBe('已記進手札');
  for (const wayside of ['field-farm-castle-south-wheat-second', 'field-farm-castle-north-wheat-winter', 'field-farm-castle-south-tea-winter'])
    expect(roadTrigger({ ...walk, wayside }, save)?.kind).toBe('read');
  const old = lookedAt('field-farm-59435-82586-winter');
  save.progress.flags = [old];
  expect(html()).not.toContain('看看麥田');
  const journal = renderToStaticMarkup(createElement(WaysideBook, { flags: [old, lookedAt(winter)] }));
  expect(journal.split('長明城南邊大路旁的麥田・冬天')).toHaveLength(2);
  save = defaultSave();
  expect(html()).toContain('看看麥田');
});

test('追趕及城門優先，未知代號不擋路，岩壁獨行、不同潮況、雙結局各有紀錄', () => {
  const save = defaultSave();
  const check = (wayside: string) => roadTrigger({ ...walk, wayside }, save);
  expect(roadTrigger({ ...walk, chasing: true }, save)?.kind).toBe('hidden');
  expect(roadTrigger({ ...walk, place: { name: '長明城' } as never }, save)?.kind).toBe('hidden');
  expect(check('field-missing')?.reason).toBe('找不到對應內容');
  expect(check('field-past-rim')?.id).toBe('field-past-rim-alone');
  save.progress.flags = ['field-past-rim-alone', 'field-rock-high', 'field-relic-track-dry'].map(lookedAt);
  expect(check('field-past-rim')?.kind).toBe('hidden');
  expect(check('field-rock-high')?.kind).toBe('hidden');
  expect(check('field-rock-low')?.kind).toBe('read');
  expect(check('field-relic-track')?.kind).toBe('read');
  save.progress.flags.push(lookedAt('field-relic-track-step'));
  expect(check('field-relic-track')?.kind).toBe('hidden');
});

test('蚵棚村路邊可以讀潮池圖，也可以問漁人。換回原本長在草地的海葵就要攔下', () => {
  const item = pageAt.get('roadside-61')!, walker = pageAt.get('roadside-64')!;
  const old = { ...item, art: [472.349,1184.595] as [number,number], tall: .72 };
  expect(checkPlacements(realm(), undefined, [item,walker]).errors).toEqual([]);
  expect(checkPlacements(realm(), undefined, [old]).errors[0]).toContain('潮池');
  expect(checkPlacements(realm(), undefined, [{...item, id:'new-site'}]).errors[0]).toContain('未登錄');
});
