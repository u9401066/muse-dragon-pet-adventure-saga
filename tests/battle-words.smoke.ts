/** 戰鬥裡不碰畫面的判斷（src/ui/battle/words.ts）：秒數、預告、夥伴的話與按鈕上的小字 */
import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import '../src/ui/packs-all.ts'; // 插上出題程式，才出得了動手題
import type { Question } from '../src/content/schema.ts';
import { COST, MAX_STARS, newDuel, opening, RED_GUARD, redSign, type Duel } from '../src/engine/duel.ts';
import { handFor } from '../src/engine/duel-hand.ts';
import { judge } from '../src/engine/hands-core.ts';
import { defaultSave } from '../src/save/types.ts';
import { foeById } from '../src/ui/content.ts';
import { versesIn, type Fight } from '../src/ui/flow.ts';
import { addGains, adviceText, bonusText, handQuestion, limitOf, NOTHING, priceText, rulesOf, verseText, warningText } from '../src/ui/battle/words.ts';

const ox = foeById('stone-ox'), page = foeById('loose-page'), wyvern = foeById('parchment-wyvern');
const at = (more: Partial<Duel> = {}): Duel => ({ ...newDuel(100), ...more });
const q = { id: 'x', difficulty: 1, prompt: '一二三四五', choices: ['甲', '乙', '丙', '丁'] } as unknown as Question;

test('解咒與試煉只借外觀，不套用對手的破綻', () => {
  expect(rulesOf(ox, undefined)).toBe(ox);
  const heavy = at({ turn: ox.period - 1 });
  expect(opening(heavy, rulesOf(ox, undefined))?.effect).toBe('block');
  for (const rite of ['curse', 'heart'] as const) expect(opening(heavy, rulesOf(ox, rite))).toBeUndefined();
});
test('動手題沙漏加倍，裝備再加；不限時還是不限時', () => {
  const plain = limitOf(q, false, 5, 'standard', 0)!;
  expect(plain).toBeGreaterThan(0);
  expect(Math.abs(limitOf(q, true, 5, 'standard', 0)! - plain * 2)).toBeLessThanOrEqual(1);
  expect(limitOf(q, false, 5, 'standard', .5)).toBe(Math.round(plain * 1.5));
  expect([limitOf(q, false, 5, 'off', 0), limitOf(q, true, 5, 'off', .5)]).toEqual([null, null]);
});
test('動手題放進戰鬥時沒有選項，寫對等於選到 -1', () => {
  const h = handFor('math', 5, 1, () => .3)!, asked = handQuestion(h);
  expect(judge(h, h.accept[0]!)).toBe(true);
  expect([asked.id, asked.prompt, asked.choices, asked.answer, asked.status]).toEqual([h.id, h.prompt, [], -1, 'published']);
});
test('破綻的提示照對手寫，體力滿的時候不說可以回復', () => {
  const heavy = at({ turn: ox.period - 1 });
  expect(bonusText(opening(heavy, ox), 100)).toBe('');
  expect([bonusText(opening(heavy, ox), 95), bonusText(opening(heavy, ox), 50)]).toEqual(['擋下可回復 5 點', '擋下可回復 8 點']);
  expect(bonusText(opening(at({ turn: page.period - 2 }), page), 100)).toBe('龍息多打 7 點');
  expect(bonusText(opening(at({ turn: wyvern.period - 2 }), wyvern), 100)).toBe('答對多打 2 點');
  expect(bonusText(undefined, 50)).toBeUndefined();
});
test('預告：普通攻擊、蓄力、大招、立了盾、已經出過手', () => {
  const m = { attack: '頂角', charge: '低頭刨地', heavy: '衝撞' } as typeof ox.moves, calm = { acted: false, shield: false };
  expect(warningText(calm, 'attack', m, 10)).toBe('準備頂角');
  expect(warningText(calm, 'charge', m, 0)).toBe('低頭刨地，下回合衝撞');
  expect(warningText(calm, 'heavy', m, 24)).toBe('衝撞！會扣 24 點體力');
  expect(warningText({ ...calm, shield: true }, 'heavy', m, 0)).toBe('衝撞！護盾已立好');
  expect(warningText({ ...calm, acted: true }, 'heavy', m, 0)).toBe('牠喘了口氣');
});
test('夥伴說接下來要做什麼', () => {
  const base = { ended: false, ordered: false, playing: false, move: undefined, waits: undefined, finishing: false, enhanced: false };
  expect(adviceText(base)).toBe('這回先存星星');
  expect(adviceText({ ...base, waits: '留星星等合擊' })).toBe('留星星等合擊');
  expect(adviceText({ ...base, move: '守護' })).toBe('換題時用守護');
  expect(adviceText({ ...base, move: '合擊', finishing: true, enhanced: true })).toBe('用合擊收尾（加強）');
  expect([true, false].map((playing) => adviceText({ ...base, ordered: true, playing }))).toEqual(['夥伴出招中', '這回已出招']);
  expect(adviceText({ ...base, ended: true, ordered: true, move: '守護' })).toBe('戰鬥結束');
});
test('技能的小字：星星夠了才寫幾點，龍息有得挑就先不寫', () => {
  const full = at({ stars: MAX_STARS });
  expect(priceText(at(), 'breath', wyvern, false)).toBe('★3');
  expect(priceText(full, 'breath', wyvern, false)).toMatch(/^★3 · \d+點$/);
  expect(priceText(full, 'breath', wyvern, true)).toBe('★3');
  expect(priceText(full, 'combo', wyvern, true)).toMatch(/^★5 · \d+點$/);
  const guard = (more: Partial<Duel>) => priceText({ ...full, ...more }, 'guard', wyvern, false);
  // 平常兩顆；牠蓄力、要用力時掛紅牌子，只要一顆
  expect([0, 1, 2, 3].map((n) => guard({ turn: wyvern.period - 3 + n }))).toEqual(['★2', '★1', '★1', '★2']);
  // 牠這一題出過手了，要等答完；連對三題的加強會還一顆，寫真正花掉幾顆。星星不夠、按不下去的時候照寫要幾顆
  expect([{ shield: true }, { acted: true }, { chain: 3 }, { chain: 3, stars: 1 }].map(guard)).toEqual(['盾已立好', '答完再立', '這次只花 1 顆', '★2']);
  expect([{ chain: 3 }, { chain: 3, stars: 1 }, { chain: 3, stars: 0 }].map((more) => guard({ ...more, turn: wyvern.period - 1 }))).toEqual(['這次不用星星', '這次不用星星', '★1']);
});
test('紅牌子只有一份規則：畫面上的顏色跟立盾的價錢看同一個地方', () => {
  for (const f of ['battle/Bars.tsx', 'first-tips.ts']) expect([f, readFileSync(`${import.meta.dir}/../src/ui/${f}`, 'utf8').includes('redSign(')]).toEqual([f, true]);
  expect([0, 1, 2, 3].map((turn) => redSign({ turn, acted: false }, { period: 3 }))).toEqual([false, true, true, false]);
  // 牠出過手，牌子就收起來
  expect(redSign({ turn: 2, acted: true }, { period: 3 })).toBe(false);
});
test('一場得到的東西一直加上去，升到幾級以最後一次為準', () => {
  const one = addGains(NOTHING, { xp: 5, berries: 1, coins: 2, level: null, items: ['a'] } as never), two = addGains(one, { xp: 3, berries: 0, coins: 4, level: 7, items: ['b'] } as never);
  expect(two).toEqual({ xp: 8, berries: 1, coins: 6, level: 7, items: ['a', 'b'], air: undefined });
  expect(addGains(two, { xp: 0, berries: 0, coins: 0, level: null, items: [] } as never).level).toBe(7);
  expect(NOTHING.items).toEqual([]);
});

test('故事裡的真名一句一句念；輸過就少一句，練習與分段打的一口氣念完；念完一句會說一聲', () => {
  const save = defaultSave(), fight: Fight = { foe: ox.id, object: null, next: null, script: 'x' }, at7 = (more = {}) => ({ ...save, player: { ...save.player, grade: 7 as const }, progress: { ...save.progress, ...more } });
  expect(versesIn(fight, ox, at7())).toBe(3);
  expect([1, 2, 5].map((times) => versesIn(fight, ox, at7({ losses: { [ox.id]: { times, kept: 0 } } })))).toEqual([2, 1, 1]);
  expect([versesIn({ ...fight, script: null }, ox, at7({ restored: [ox.id] })), versesIn({ ...fight, tune: { share: 0.5 } }, ox, at7())]).toEqual([1, 1]);
  const two = at({ gates: [50] });
  expect([verseText(two, at({ foeHp: 50 }), false).includes('愣了一下'), verseText(two, at({ foeHp: 50 }), true).includes('大招停住了'), verseText(two, at({ foeHp: 60 }), true), verseText(two, at({ foeHp: 0 }), true)]).toEqual([true, true, '', '']);
  // 沙漏漏完已經挨過大招：不能說大招停住了。答題念完會重新蓄力，出招念完回合沒有動
  const late = at({ gates: [50], acted: true, turn: 3 });
  expect([verseText(late, at({ foeHp: 50, turn: 6 }), true), verseText(late, at({ foeHp: 50, turn: 3 }), true)]).toEqual(['這一句念完了！牠愣了一下，重新蓄力。', '這一句念完了！']);
});

test('說到立盾要幾顆星的句子，跟真正扣的一樣多', () => {
  const read = (f: string) => readFileSync(`${import.meta.dir}/../src/ui/${f}`, 'utf8'), n = ' 一兩三四五'[RED_GUARD]!;
  for (const [file, line] of [['first-tips.ts', `紅牌子是牠要用力了。這時「守護」只要${n}顆星，我就能擋住`], ['Campfire.tsx', `留${n}顆星，看到紅牌子就先擋`], ['Campfire.tsx', `下次留${n}顆星，看到紅牌子就立盾`], ['Guide.tsx', `用「守護」立盾要 ${COST.guard} 顆星，牠頭上掛著紅牌子時只要 ${RED_GUARD} 顆`]] as const) expect([file, read(file).includes(line)]).toEqual([file, true]);
});
