/** 執行 bun assets/items/economy/report.ts 即可重算，輸出 Markdown。 */
import { FORGE } from '../../../src/engine/gear.ts';
import { HEAL } from '../../../src/engine/duel.ts';
import { objectsOf } from '../../../src/engine/map.ts';
import { resale } from '../../../src/save/actions.ts';
import { content, foes, itemById, practiceQuestions, zones } from '../../../src/ui/content.ts';
import { act, catalog, start, stories } from './ledger.ts';
import { base, cases, compare, duel, patterns, withItem } from './duels.ts';

const { all, shelves } = catalog();
const sum = (ns: number[]) => ns.reduce((a, b) => a + b, 0);
const log = console.log;
const funds = start().player.coins;
log('# 單場裡，金幣能幫上什麼忙？\n');
log('依目前版本的本機結算與對手表重算。金幣收入以一次性事件為單位，不預設每個人一天能玩幾分鐘。\n');
log('## 出門帶多少，第一次玩能買什麼\n');
const home = shelves.filter(row => row.zone === 'everlight');
const first = home.filter(({ item }) => item.kind === 'gear' && !['pace', 'sight', 'berry'].includes(item.perk.kind)).sort((a, b) => a.price - b.price)[0]!;
const price = (id: string) => itemById(id)!.price!;
log(`新手帶 ${funds} 枚。只買熱湯能買 ${Math.floor(funds / price('soup-jar'))} 罐，只買木籤能買 ${Math.floor(funds / price('proof-slip'))} 支。長明城最便宜的戰鬥裝備是${first.item.name}，要 ${first.price} 枚，還差 ${first.price - funds} 枚。\n`);
const rewards = stories();
const opening = ['ch-g0-last-line', 'ch-g3-millstone-wall'].map(id => rewards.find(r => r.action.chapter === id)!.coins);
const ox = { type: 'win', foe: 'stone-ox' } as const;
const restored = act(start(), ox);
const spar = act(restored.save, ox);
const q = practiceQuestions('math', 3, null, 'bank')[0]!;
if (typeof q.answer !== 'number') throw Error('找不到選擇題');
const answer = { type: 'answer', id: q.id, choice: q.answer } as const;
const fresh = act(start(), answer);
log(`只算序章和石磨鎮兩筆結局獎勵，各得 ${opening.join('、')} 枚。沒花過錢就有 ${funds + sum(opening)} 枚。石牛首次復名另得 ${restored.gains.coins} 枚，當天第一次再練得 ${spar.gains.coins} 枚，之後同日再練得 ${act(spar.save, ox).gains.coins} 枚。大道影子勝利本身給 ${act(start(), { ...ox, road: true }).gains.coins} 枚。固定題庫新題首次答對得 ${fresh.gains.coins} 枚，同題再答對得 ${act(fresh.save, answer).gains.coins} 枚。\n`);
log('## 一次性收入與商品定價\n');
log('| 收入 | 件數 | 金幣 |\n|---|---:|---:|');
for (const name of ['主線', '支線', '路邊與小站']) {
  const list = rewards.filter(r => r.group === name);
  log(`| ${name}首次結局 | ${list.length} | ${sum(list.map(r => r.coins))} |`);
}
const loot = zones.flatMap(z => objectsOf(z).flatMap(o => content.chest(z.id, o.id)?.coins || []));
log(`| 對手首次復名 | ${foes.length} | ${sum(foes.map(f => act(start(), { type: 'win', foe: f.id }).gains.coins))} |`);
log(`| 城鎮與室內有金幣的寶箱 | ${loot.length} | ${sum(loot)} |\n`);
log('各篇只取一個結局，檢查不同結局同價，重讀不再付。這是按現有內容加總的收入規模，未驗證每條分岔都能在同一本存檔走到。未計答題、測繪、解咒、支線新加的寶箱、練習與轉賣。\n');
log('| 商品各買一件 | 去重後件數 | 定價合計 | 可議價時的最低合計 |\n|---|---:|---:|---:|');
for (const [kind, label] of Object.entries({ gear: '裝備', tool: '用品', food: '食物', decor: '擺設' })) {
  const rows = all.filter(r => r.item.kind === kind);
  log(`| ${label} | ${rows.length} | ${sum(rows.map(r => r.price))} | ${sum(rows.map(r => r.deal))} |`);
}
const berry = all.find(r => r.item.id === 'star-berry')!;
log(`\n${zones.length} 個地區，${all.length} 種在售品。以當地實際出攤的貨單計，芬恩的九折會進位，星莓原價 ${berry.price}、最低價 ${berry.deal}，轉賣 ${resale(berry.item)} 枚。最低買價仍高於回售價的有 ${all.filter(r => r.deal > resale(r.item)).length} 種。打磨和刻銘同一件共花 ${sum(FORGE.map(f => f.coins))} 枚及 ${sum(FORGE.map(f => f.materials))} 份材料，之後不能轉賣。\n`);
log('## 同一場喚名，換一件裝備或多一罐湯\n');
log(`每列 ${cases.length} 次，對照 ${foes.length} 位對手，依序循環 ${patterns.join('、')}，1 答對、0 答錯。難度依實際連對規則，固定剩一半時間，沒有逾時。只改一件、不帶幫手或餘燼。熱湯在少了至少 ${HEAL} 點時喝一罐，勝利才扣，沒喝不扣。購買測試用假存檔先備足金幣，含後段才能買到的裝備。結果反映這組情境，不能當成玩家勝率。\n`);
for (const [later, defend] of [[false, false], [false, true], [true, false]] as const) {
  const s = base(later);
  const score = compare(s, s, false, defend);
  log(`### ${later ? '青年龍回頭練習' : '幼龍首次挑戰'}，${defend ? '看到下一擊是大招就優先用守護，其餘滿三星放龍息' : '滿三星就放龍息'}\n`);
  log(`${later ? '青年龍 30 級、各氣息 150 經驗、希爾薇 6 級、對手已復名。' : '採新手初始數值。'}未學技能，原本能贏 ${score.wins} 場。少答題、少挨打、結束時體力更多及多答題只比較兩次都贏的場次，欄位可重疊。\n`);
  log('| 單件 | 定價 | 轉勝 | 轉敗 | 都贏 | 少答題 | 少挨打 | 體力更多 | 多答題 |\n|---|---:|---:|---:|---:|---:|---:|---:|---:|');
  for (const { item, shop, price } of all) {
    const soup = item.id === 'soup-jar';
    if (!soup && (item.kind !== 'gear' || !['slash', 'guard', 'stars', 'breath'].includes(item.perk.kind))) continue;
    const r = compare(s, withItem(s, shop.id, item.id), soup, defend);
    log(`| ${item.name}${soup ? '（共扣 ' + r.spent + ' 罐）' : ''} | ${price} | ${r.saves} | ${r.losses} | ${r.both} | ${r.fewer} | ${r.safer} | ${r.hp} | ${r.longer} |`);
  }
  log('');
}
log('## 冒險久了，買盾能不能省下湯錢？\n');
const initial = base();
const count = (id: string) => {
  const gear = all.find(row => row.item.id === id)!;
  const equipped = withItem(initial, gear.shop.id, id);
  return [gear.item.name, gear.price, compare(initial, equipped, true)] as const;
};
const onlySoup = compare(initial, initial, true);
log(`採幼龍滿三星放龍息的同一組 ${cases.length} 場。每場最多備一罐湯，不限錢包，湯依實際勝利消耗計價。不穿裝備共贏 ${onlySoup.wins} 場，扣 ${onlySoup.spent} 罐，花 ${onlySoup.spent * price('soup-jar')} 枚。以下也帶湯，另買一件裝備一直穿著，不計回售或打磨。\n`);
for (const id of ['door-shield', 'lobster-shield', 'mill-blade']) {
  const [name, cost, r] = count(id);
  log(`- ${name}共贏 ${r.wins} 場，扣 ${r.spent} 罐，連裝備花 ${cost + r.spent * price('soup-jar')} 枚。`);
}
log('\n## 一場實例\n');
for (const id of ['net-crab', 'stone-ox']) {
  const s = base(), sample = { id, pattern: id === 'net-crab' ? '11010' : '11111' } as const;
  const b = duel(s, sample);
  log(`**${foes.find(f => f.id === id)!.name}** 依 ${sample.pattern} 循環，滿三星放龍息。原本 ${b.turns} 題，剩 ${b.hp} 點體力。\n`);
  for (const key of ['mill-blade', 'ship-bell', 'door-shield', 'soup-jar']) {
    const row = all.find(r => r.item.id === key)!;
    const d = duel(withItem(s, row.shop.id, key), sample, key === 'soup-jar');
    log(`- ${row.item.name}用 ${d.turns} 題，剩 ${d.hp} 點體力。${key === 'soup-jar' && !d.drank ? '這場沒喝。' : ''}`);
  }
  log('');
}
log(`木籤和鵝毛筆效果取決於孩子看過選項後的決定。選項至少有三個才能劃掉一個，每題只能劃一次。以定價計，藍羽鵝毛筆要實際省下 ${Math.ceil(price('blue-quill') / price('proof-slip'))} 支木籤才回本。已有免費提示時，只有多用到的那一次才算。加時裝備在不限時模式不增秒數，故不將這兩類換算成假想勝場。`);
