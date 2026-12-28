/** 只供本機試算，分包資料與遊戲結算皆用正式版。 */
import '../../../src/ui/packs-all.ts';
import { objectsOf } from '../../../src/engine/map.ts';
import { apply, priceFor, stockOf, taipeiDate, type GameAction } from '../../../src/save/actions.ts';
import { defaultSave, type SaveData } from '../../../src/save/types.ts';
import { content, itemById, scripts, zones } from '../../../src/ui/content.ts';

export const day = new Date('2026-12-26T04:00:00Z');
export const start = () => defaultSave('旅人', 3, day);
/** 有些東西做完某件事才上架（goods 的 after），先把那件事記成做完 */
export function shelved(s: SaveData, item: { after?: string | undefined }): SaveData {
  const [, id, ending] = /^done:([^:]+)(?::(.+))?$/.exec(item.after ?? '') ?? [];
  if (id) s.progress.story[id] = { beat: 0, at: null, ending: ending ?? 'e1', turns: [] };
  else if (item.after) s.progress.flags.push(item.after);
  return s;
}
export function act(s: SaveData, action: GameAction) {
  const result = apply(s, action, day, content);
  if (result.refused) throw Error(JSON.stringify({ action, refused: result.refused }));
  return result;
}
export function discount(s: SaveData) {
  const q = content.haggle(taipeiDate(day), s.player.grade);
  return act(s, { type: 'haggle', choice: q.answer }).save;
}

/** 同種商品跨店只計一次。分別保留定價和當天議價成功後的最低價。 */
export function catalog() {
  const won = discount(start());
  const shelves = zones.flatMap(z => objectsOf(z).filter(o => o.shop).flatMap(o => {
    const shop = content.shop(o.shop!)!;
    return stockOf(shop, z.id).map(id => {
      const item = itemById(id)!;
      return { shop, zone: z.id, item, price: priceFor(start(), shop, item, day), deal: priceFor(won, shop, item, day) };
    });
  }));
  const cheapest = new Map<string, typeof shelves[number]>();
  for (const row of shelves) {
    const old = cheapest.get(row.item.id);
    if (!old || row.deal < old.deal) cheapest.set(row.item.id, row);
  }
  return { shelves, all: [...cheapest.values()] };
}

/** 逐篇取一個結局，並確認不同結局的金幣一樣，不把多個結局都列進收入。 */
export function stories() {
  return scripts.map(script => {
    const chapter = 'chapterId' in script ? script.chapterId : 'questId' in script ? script.questId : script.taleId;
    const group = 'taleId' in script ? '路邊與小站' : 'questId' in script && script.thread !== 'main' ? '支線' : '主線';
    const endings = Object.values(script.nodes).flatMap(n => n.type === 'ending' ? [n.endingId] : []);
    if (!endings.length) throw Error(chapter);
    const pay = endings.map(ending => content.ending(chapter, ending)!.coins);
    if (new Set(pay).size !== 1) throw Error(chapter + ' 的各結局收入不同，請改列範圍');
    const action = { type: 'ending', chapter, ending: endings[0]! } as const;
    const first = act(start(), action);
    // 重領只可能發生在「再走一次」；直接再按一次完成，存檔層就不收
    const again = act(first.save, { type: 'story', chapter, beat: 0, at: null, again: true });
    if (act(again.save, action).gains.coins) throw Error(chapter + ' 重領獎勵');
    return { group, action, coins: first.gains.coins };
  });
}
