/** 在整合分支執行 bun assets/items/checks/report.ts，可重產逐件試算。 */
import { fight, KIDS } from '../../../scripts/balance.ts';
import { foes, itemById, sets } from '../../../src/ui/content.ts';
import { perksOf, perkText, sideText } from '../../../src/engine/gear.ts';
import { bareSlots } from '../../../src/save/types.ts';
import { NEW_TEAM, type Team } from '../../../src/engine/duel.ts';
import { files } from '../../../src/content/goods/index.ts';
import gear from '../../../src/content/gear.json';
import items from '../../../src/content/items.json';
import { itemFileSchema, type Foe, type Gear, type Item } from '../../../src/content/schema.ts';

const all = [items, gear, ...files].flatMap(f => itemFileSchema.parse(f).items);
const base = { ...NEW_TEAM, mastery: 10 };
const trials = new Map<string, { team: Team; gain: number; loss: number; faster: number; slower: number }>();
for (const g of all) {
  if (g.kind !== 'gear' || !['guard', 'breath', 'slash', 'stars'].includes(g.perk.kind)) continue;
  const perks = perksOf({ ...bareSlots(), [g.slot]: g.id }, itemById, [g.id]);
  trials.set(g.id, { team: { ...base, perks }, gain: 0, loss: 0, faster: 0, slower: 0 });
}

// 每場重設相同亂數，避免裝備讓上一場提早結束、導致下一場換了題。
function run(foe: Foe, kid: typeof KIDS[number], team: Team, seed: number) {
  let x = seed;
  return fight(foe, team, kid, () => {
    x = (Math.imul(1664525, x) + 1013904223) >>> 0;
    return x / 4294967296;
  });
}
let n = 0;
for (const foe of foes) for (const kid of KIDS) for (let i = 0; i < 150; i++) {
  const seed = (i + 1024) * 13792481;
  const a = run(foe, kid, base, seed);
  n++;
  for (const r of trials.values()) {
    const b = run(foe, kid, r.team, seed);
    if (a.won && !b.won) r.loss++;
    if (!a.won && b.won) r.gain++;
    if (a.won && b.won && b.asked < a.asked) r.faster++;
    if (a.won && b.won && b.asked > a.asked) r.slower++;
  }
}
const kinds = { gear: '裝備', food: '食物', tool: '用品', decor: '擺設', material: '材料', keepsake: '見聞' };
const notes: Record<Gear['perk']['kind'], string> = {
  slash: '答對出劍與合擊。小數跨回合累計', guard: '受擊、超時、喊錯真名。小數跨回合累計',
  breath: '龍息與合擊，會受飽食、共鳴與本命影響', stars: '開場資源。技能出手順序可能改變',
  time: '開啟計時才有用，含戰前換裝後第一題', hint: '每題最多一次，至少三個選項，先用免費次數',
  berry: '原本有星莓的獎勵才加，購買不加', sight: '擴大探路範圍，不代替實際走訪', pace: '改變走路速度，不改路程',
};
function describe(i: Item) {
  switch (i.kind) {
    case 'gear': {
      const suit = sets.find(s => s.id === i.set);
      return [perkText(i), notes[i.perk.kind], suit ? suit.name + ' ' + suit.bonus.map(b => b.pieces + ' 件「' + perkText(b) + '」').join('、') : '', i.curse ? '未解咒時鎖定，' + sideText(i.curse.side) : ''];
    }
    case 'food': return [`飽食 +${i.effect.hunger}，心情 +${i.effect.mood}`, '餓時能恢復龍息力道，實得受上限限制'];
    case 'tool': return {
      hint: ['劃掉一個錯誤選項', '每題一次，先用免費次數，勝利才扣'],
      heal: ['最多恢復 40 點體力', '不超過 100，勝利才扣'],
      home: ['返回長明城', '備妥場景才扣，取消不扣'],
    }[i.use];
    case 'material': return ['路砧打磨、刻銘', '可搭配其他材料使用，失敗不扣'];
    case 'decor': return ['擺在龍巢或收回', '同時最多三件，不改戰鬥能力'];
    case 'keepsake': return ['收藏故事', '在行囊查看，不消耗、不改戰鬥能力'];
  }
}
console.log('# 物品與套裝逐件核對');
console.log(`\n共 ${all.length} 件。每件有戰鬥試算的裝備各測 ${n} 場，對照空裝時採用同一組亂數。對手 ${foes.length} 種，三種答題策略，各 150 場。使用一級希爾薇與熟練度 10 的幼龍，單件、未強化、已解咒。兩邊都贏時才統計題數變化。\n\n模擬器固定答題與逾時機率，沒有計入提示、延長時間或探索的價值。這些以功能測試驗證，沒有估算勝率。表中的裝備效果是單件標示，穿戴後還要算套裝、詛咒和全身上限。\n`);
console.log('| 物品 | 種類 | 效果 | 何時有用 | 套裝 | 代價 | 敗轉勝 | 勝轉敗 | 少答題 | 多答題 | 代號 |');
console.log('|---|---|---|---|---|---|---:|---:|---:|---:|---|');
for (const i of all.toSorted((a,b) => a.kind.localeCompare(b.kind) || a.id.localeCompare(b.id))) {
  const r = trials.get(i.id);
  const [effect, note, set = '', cost = ''] = describe(i);
  console.log('| ' + [i.name, kinds[i.kind], effect, note, set, cost, ...(r ? [r.gain,r.loss,r.faster,r.slower] : ['','','','']), i.id].join(' | ') + ' |');
}
