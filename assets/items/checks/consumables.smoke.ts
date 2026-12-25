/** 先套用 consumables.patch。從實際貨單、物品表、存檔與伺服器結算一路檢查。 */
import { expect, test } from 'bun:test';
import base from '../../../src/content/items.json';
import gear from '../../../src/content/gear.json';
import shops from '../../../src/content/shops.json';
import { files } from '../../../src/content/goods/index.ts';
import { itemFileSchema, shopFileSchema } from '../../../src/content/schema.ts';
import { breathDamage } from '../../../src/engine/battle.ts';
import { apply, CARE, countOf, priceFor, stockOf, taipeiDate, type GameAction } from '../../../src/save/actions.ts';
import { settleBatch } from '../../../src/save/server.ts';
import { defaultSave, type SaveData } from '../../../src/save/types.ts';
import { parseSave } from '../../../src/save/schema.ts';
import { content, itemById } from '../../../src/ui/content.ts';
import { START } from '../../../src/ui/flow.ts';
import { journeyHome, meal } from './consumables.ts';

const now = new Date('2026-12-25T04:00:00Z');
const all = [base, gear, ...files].flatMap(f => itemFileSchema.parse(f).items);
const act = (s: SaveData, a: GameAction) => apply(s, a, now, content);
const buy = (id: string) => {
  const s = defaultSave('旅人', 3, now);
  s.player.coins = 1000;
  s.inventory = [];
  const shop = shopFileSchema.parse(shops).shops.find(t => stockOf(t).includes(id))!;
  const paid = act(s, { type: 'buy', item: id, shop: shop.id });
  expect(paid.refused).toBeNull();
  expect(paid.save.player.coins).toBe(s.player.coins - priceFor(s, shop, itemById(id)!, now));
  expect(countOf(paid.save, id)).toBe(1);
  return paid.save;
};

test('食物逐一買進、餵食。餓著時龍息變強，接近吃飽時預覽和結算相同', () => {
  const power = (s: SaveData) => breathDamage({ stage: s.dragon.stage, mastery: 0, hunger: s.dragon.needs.hunger });
  for (const i of all.filter(i => i.kind === 'food')) {
    const s = buy(i.id), action = { type: 'feed', item: i.id } as const;
    Object.assign(s.dragon.needs, { hunger: 10, mood: 10, bond: 5 });
    const { save, refused, gains } = act(s, action);
    expect(refused).toBeNull();
    expect(countOf(save, i.id)).toBe(0);
    expect(save.dragon.needs).toMatchObject({ hunger: 10 + i.effect.hunger, mood: 10 + i.effect.mood, bond: 6 });
    expect(power(save)).toBeGreaterThan(power(s));
    expect(gains.xp).toBe(CARE.feedXp);
    expect(save.daily.careBond).toBe(1);
    Object.assign(s.dragon.needs, { hunger: 94, mood: 99 });
    expect(meal(s.dragon, i).text).toBe('飽食 +6　心情 +1');
    expect(act(s, action).save.dragon.needs).toMatchObject({ hunger: 100, mood: 100 });
    s.dragon.needs.hunger = CARE.fullAt;
    for (const asleep of [false, true]) {
      s.dragon.sleeping = asleep;
      expect(meal(s.dragon, i).disabled).toBe(true);
      const blocked = act(s, action);
      expect(blocked.refused).toBe(asleep ? 'sleeping' : 'full');
      expect(countOf(blocked.save, i.id)).toBe(1);
    }
  }
});

test('餵食與陪伴共用每日上限。超過上限仍能吃飽，隔天恢復，連線重送不重扣', () => {
  const s = buy('star-berry');
  s.dragon.needs.hunger = 10;
  s.daily = { ...s.daily, date: taipeiDate(now), careBond: CARE.bondPerDay - 1, careXp: CARE.xpPerDay };
  const batch = { id: 'warm-food', actions: [{ type: 'pet' }, { type: 'feed' }] };
  const { save, refused } = settleBatch(s, batch, now, content);
  expect(refused).toEqual([null, null]);
  expect(save.dragon.needs.bond).toBe(s.dragon.needs.bond + 1);
  expect(save.dragon.needs.hunger).toBe(45);
  expect(save.dragon.xp).toBe(s.dragon.xp);
  expect(settleBatch(save, batch, now, content).save).toEqual(save);
  const next = apply(s, { type: 'feed' }, new Date('2026-12-25T16:01:00Z'), content);
  expect(next.gains.xp).toBe(CARE.feedXp);
  expect(next.save.daily.careBond).toBe(1);
});

test('每件擺設都能擺出與收回，最後一件擺在龍巢時不能賣。見聞保留故事，不當成用品消耗', () => {
  for (const i of all) {
    const item = i.id;
    if (i.kind === 'decor') {
      const s = buy(item);
      const placed = parseSave(act(s, { type: 'place', item }).save);
      expect(placed.nest).toEqual([item]);
      expect(act(placed, { type: 'sell', item }).refused).toBe('owned');
      const off = act(placed, { type: 'place', item }).save;
      expect(off.nest).toEqual([]);
      expect(countOf(act(off, { type: 'sell', item }).save, item)).toBe(0);
    }
    if (i.kind === 'keepsake') {
      const s = defaultSave('旅人', 3, now);
      s.inventory.push({ item, count: 1 });
      expect(itemById(item)).toEqual(i);
      expect(i.story.trim().length).toBeGreaterThan(0);
      for (const type of ['use', 'sell', 'feed', 'place'] as const) expect(act(s, { type, item }).save).toBe(s);
    }
  }
});

test('每件用品按庫存扣一次。回城須等場景就緒，關掉行囊、重試或連點都不白扣', () => {
  for (const i of all.filter(i => i.kind === 'tool')) {
    const item = i.id, s = buy(item), a = { type: 'use', item } as const;
    const used = act(s, a);
    expect(countOf(used.save, item)).toBe(0);
    expect(act(used.save, a).refused).toBe('unknown');
    if (i.use !== 'home') continue;
    let current = s, open = true, arrived = 0;
    current.inventory[0]!.count = 2;
    const callbacks: (() => void)[] = [];
    const travel = () => journeyHome(() => open, f => callbacks.push(f), () => {
      const result = act(current, a);
      current = result.save;
      return !result.refused;
    }, () => {
      open = false;
      arrived++;
      current = act(current, { type: 'move', zone: 'kingdom', at: [...START] }).save;
    });
    travel();
    open = false;
    callbacks[0]!();
    expect(countOf(current, item)).toBe(2);
    open = true;
    travel(); travel();
    callbacks[1]!(); callbacks[1]!(); callbacks[2]!();
    expect(arrived).toBe(1);
    expect(countOf(current, item)).toBe(1);
    expect(parseSave(current).player.mapPos).toEqual({ zone: 'kingdom', at: START });
  }
});
