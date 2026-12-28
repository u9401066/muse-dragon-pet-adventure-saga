/** 減少動態的選擇，以及面板蓋住地圖時停下來、拿開就接上 */
import { afterEach, expect, test } from 'bun:test';
import { createElement as h } from 'react';
import '../src/ui/packs-all.ts';
import { defaultSave } from '../src/save/types.ts';
import { Journal } from '../src/ui/Journal.tsx';
import { always, setStill, still } from '../src/ui/motion.ts';
import { Nap } from '../src/ui/world/nap.ts';
import { foeReady } from '../src/ui/world/foe-map.ts';
import { pass, settle, start, stop } from './kit/clock.ts';
import { onPage } from './page.ts';

afterEach(() => { start(); setStill(false); });

test('減少動態預設跟著手機，選了一律減少就算手機沒開也減少', () => {
  setStill(false);
  expect([always(), still()]).toEqual([false, false]);
  setStill(true);
  expect([always(), still()]).toEqual([true, true]);
});

test.each([[true, '等一下就看得到結果'], [false, '盤子裡有水']] as const)('從手札打開沙盤：一律減少是 %p，就照著做', async (on, words) => {
  setStill(on);
  const none = () => undefined, page = h(Journal, { head: null, tab: 'finds', here: '', save: defaultSave(), onGo: none, onLead: none, onAnswer: none, onDictate: none, onTable: none, onAgain: none } as never);
  await import('../src/ui/sand/SandTable.tsx'); // 沙盤另外下載，先拿到手
  await onPage(page, async (doc, step) => {
    await step(() => [...doc.querySelectorAll<HTMLElement>('button')].find((b) => b.textContent!.includes('水往哪裡流'))!.click());
    for (let i = 0; i < 50 && !doc.querySelector('.sand-meter'); i++) await step(settle);
    expect(doc.querySelector('.sand-meter')!.textContent).toContain(words);
  });
});

/** 停下來、醒過來都照時鐘，時間由測試自己撥 */
function stage(busy = false) {
  stop();
  const log: string[] = [], loop = { running: true, sleep() { this.running = false; log.push('停'); }, wake() { this.running = true; log.push('走'); }, resetDelta() { log.push('歸零'); } };
  return { log, loop, nap: new Nap(loop, () => busy, 5) };
}
const later = () => pass(25);

test('面板蓋住先站定再停，拿開立刻接上，停的時間不補算', async () => {
  const { log, loop, nap } = stage();
  nap.cover(true);
  expect(loop.running).toBe(true);
  await later();
  expect(log).toEqual(['停']);
  nap.cover(false);
  expect(loop.running).toBe(true);
  await later();
  expect(log).toEqual(['停', '歸零', '走']);
});

test('蓋著的時候換了樣子會醒來畫一下，再停', async () => {
  const { log, nap } = stage();
  nap.cover(true); await later();
  nap.stir(); await later();
  expect(log).toEqual(['停', '歸零', '走', '停']);
});

test('翻開故事時換天氣：地圖動到換完才停，中間別的事叫醒它也不會提早停', async () => {
  const { log, nap } = stage();
  nap.stir(80); nap.cover(true); nap.stir(); await later();
  expect(log).toEqual([]);
  await pass(90); expect(log).toEqual(['停']);
});

test('很快關掉就不停；戰鬥中蓋上任何東西都不停', async () => {
  const quick = stage();
  quick.nap.cover(true); quick.nap.cover(false); await later();
  expect(quick.log).toEqual([]);
  const fight = stage(true);
  fight.nap.cover(true); await later();
  expect(fight.log).toEqual([]);
});

test('正式縮圖已經備好就直接用，沒有才等', () => {
  const has = (key: string) => ({ exists: (k: string) => k === key });
  expect(foeReady(has('map-old-treant-blank'), 'old-treant', 'blank')).toBe('map-old-treant-blank');
  expect(foeReady(has('map-old-treant-blank'), 'old-treant', 'restored')).toBeNull();
});
