#!/usr/bin/env bun
/**
 * 舊版樣本存檔：bun run legacy-save <提交或標籤>
 * 用那一版自己的規則和劇本，把一個虛構的孩子玩到一半，寫進 dev-saves/legacy/<版號>.json。
 * tests/save-safety.smoke.ts 會確認每一份都讀得進來、進度還在。每次出版收一份（docs/save-vault.md）。
 */
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dir, '..'), sha = process.argv[2] ?? 'HEAD';
type Node = { type: string; next?: string; then?: string; else?: string; foe?: string; options?: { next: string; effects?: { type?: string; flag?: string }[] }[]; questions?: { id: string; answer: number }[]; reward?: { coins?: number; items?: string[] } };
type Tale = { questId?: string; chapterId?: string; taleId?: string; zone?: string; thread?: string; status?: string; beats?: { at: string; until?: string }[]; nodes: Record<string, Node> };
type Act = Record<string, unknown> & { type: string };

/** 時間固定，重跑一次內容不變 */
const day = (n: number) => new Date(Date.UTC(2026, 11, 20 + n, 11));

async function play(dir: string): Promise<unknown> {
  const has = (f: string) => existsSync(join(dir, f)), json = <T>(f: string) => JSON.parse(readFileSync(join(dir, f), 'utf-8')) as T;
  const all = (d: string) => readdirSync(join(dir, d), { recursive: true }).map(String).filter((f) => f.endsWith('.json')).sort().map((f) => json<Record<string, unknown>>(`${d}/${f}`));
  const { apply } = await import(join(dir, 'src/save/actions.ts')) as { apply: (s: unknown, a: Act, now: Date, c: unknown) => { save: unknown; refused: string | null } };
  const { defaultSave } = await import(join(dir, 'src/save/types.ts')) as { defaultSave: (name: string, grade: number, at: Date) => { sync: Record<string, unknown> } };
  const quests = all('src/content/quests') as unknown as Tale[], roads = all('src/content/roads') as unknown as Tale[], stories = all('src/content/story') as unknown as Tale[];
  const zones = all('src/content/maps') as unknown as { id: string; story?: string; /** 城區借用城的那一章，自己沒有主線 */ ward?: string; beats?: Tale['beats']; objects?: { id: string; kind: string; loot?: { coins?: number; items?: string[] } }[] }[];
  const foes = json<{ foes: { id: string; level: number; kind: string }[] }>('src/content/foes.json').foes;
  const finds = json<{ foes: Record<string, string> }>('src/content/finds.json').foes;
  const goods = [json<{ items: Record<string, unknown>[] }>('src/content/items.json'), json<{ items: Record<string, unknown>[] }>('src/content/gear.json'), ...all('src/content/goods')].flatMap((f) => (f as { items?: Record<string, unknown>[] }).items ?? []);
  const items = new Map(goods.map((i) => [i.id as string, i])), shops = json<{ shops: { id: string; stock: string[]; local?: Record<string, string[]> }[] }>('src/content/shops.json').shops;
  // 有地可種的版本才有這一份；種的東西用那一版真的有的作物
  const beds = has('src/content/plots.json') ? json<{ crops: { id: string; steps: number[] }[]; places: { zone: string; crops: string[] }[] }>('src/content/plots.json') : { crops: [], places: [] };
  const bank = new Map(all('data/questions').flatMap((f) => { const { subject, questions } = f as { subject?: string; questions?: { id: string; subject?: string; answer: number; difficulty?: number; unitId?: string }[] }; return (questions ?? []).map((q) => [q.id, { difficulty: 1, ...q, unit: q.unitId, subject: q.subject ?? subject ?? 'chinese', again: true }] as const); }));
  const ids = (t: Tale) => t.questId ?? t.taleId ?? t.chapterId!, tales = new Map([...quests, ...roads, ...stories].map((t) => [ids(t), t]));
  const asked = new Map([...tales.values()].flatMap((t) => Object.values(t.nodes).flatMap((n) => (n.questions ?? []).map((q) => [q.id, { subject: 'chinese', difficulty: 1, answer: q.answer }] as const))));
  const content = {
    question: (id: string) => bank.get(id) ?? asked.get(id), foe: (id: string) => foes.find((f) => f.id === id), item: (id: string) => items.get(id), shop: (id: string) => shops.find((s) => s.id === id),
    ending: (t: string, e: string) => { const n = tales.get(t)?.nodes[e]; return n?.type === 'ending' ? { coins: n.reward?.coins ?? 5, items: (n.reward?.items ?? []).filter((i) => items.has(i)), quest: t.startsWith('q') } : undefined; },
    chest: (z: string, o: string) => { const loot = zones.find((e) => e.id === z)?.objects?.find((e) => e.id === o)?.loot; return loot && { coins: loot.coins ?? 0, items: loot.items ?? [] }; },
    plot: (z: string) => beds.places.find((b) => b.zone === z)?.crops.flatMap((id) => beds.crops.filter((c) => c.id === id)), chore: () => true, talk: () => true, haggle: () => ({ id: 'h', band: 'low', says: 'Hi', prompt: '？', choices: ['a', 'b', 'c'], answer: 1, explanation: '。' }), sets: [], leaves: (id: string) => finds[id],
  };
  let save: unknown = defaultSave('測試冒險者', 3, day(0)), today = 0;
  const did = new Map<string, number>();
  /** 那一版還沒有的動作就跳過 */
  const act = (a: Act): boolean => { const r = apply(save, a, day(today), content); if (!r.refused) { save = r.save; did.set(a.type, (did.get(a.type) ?? 0) + 1); } return !r.refused; };

  /** 照著劇本讀；stop 是讀幾格以後先離開 */
  const read = (id: string, stop = Infinity, again?: true) => {
    const t = tales.get(id)!, beats = t.beats ?? zones.find((z) => z.story === id && !z.ward)?.beats ?? [{ at: Object.keys(t.nodes)[0]! }];
    let left = stop;
    for (const [beat, { at, until }] of beats.entries()) {
      let turns: string[] = [];
      for (let n: string | undefined = at; n && n !== until;) {
        const node: Node = t.nodes[n]!;
        if (node.type === 'branch') { n = node.else!; turns.push(n); continue; }
        act({ type: 'story', chapter: id, beat, at: n, turns, ...(again && { again }) }); turns = [];
        if (--left <= 0) return;
        if (again) { /* 重讀不再作答、不再打 */ } else if (node.foe) act({ type: 'win', foe: node.foe });
        else for (const [i, q] of (node.questions ?? []).entries()) act({ type: 'answer', id: q.id, choice: i % 3 ? q.answer : (q.answer + 1) % 3 });
        if (node.type === 'ending') { act({ type: 'ending', chapter: id, ending: n }); return; }
        const pick = node.options?.[0];
        if (pick) { turns.push(`${pick.next}/0`); for (const e of pick.effects ?? []) if (e.flag) act({ type: 'flag', flag: e.flag, ...(again && { chapter: id }) }); }
        n = pick?.next ?? node.next;
      }
      act({ type: 'story', chapter: id, beat: beat + 1, at: null, turns, ...(again && { again }) });
    }
  };
  act({ type: 'sign', name: '測試冒險者', first: true }); act({ type: 'callDragon', name: '小星' });
  for (const s of stories.slice(0, 3)) read(ids(s));
  // 早一點種，收尾時已經可以收了，另一塊才剛種下
  const [early, late] = beds.places; if (early) act({ type: 'plant', zone: early.zone, crop: early.crops[0]! });
  const live = quests.filter((q) => q.status === 'published' && (q.beats?.length ?? 0) > 1);
  // 四年級以後的裝備能打三次，也走一條國一的
  for (const q of [...live.slice(0, 14), ...live.filter((e) => /^[mq]7-/.test(e.questId!)).slice(0, 2)]) { today = Math.min(6, today + 1); read(q.questId!); }
  read(live[14]!.questId!, 3); read(live[15]!.questId!, 12); act({ type: 'track', quest: live[15]!.questId! });
  read(live[0]!.questId!, 4, true);
  for (const r of roads.slice(0, 4)) read(r.taleId!);
  for (const [i, q] of [...bank.values()].filter((_, i) => i % 90 === 0).entries()) { act({ type: 'answer', id: q.id, choice: i % 4 ? q.answer : (q.answer + 1) % 4 }); if (i % 8 === 0) act({ type: 'answer', id: q.id, choice: q.answer }); }
  // 材料夠了，先打一件能鑲邊的，再打一件舊的
  for (let i = 0; i < 90; i++) act({ type: 'win', foe: foes[i % 8]!.id });
  const stuff = () => (save as { inventory: { item: string; count: number }[] }).inventory.flatMap(({ item, count }) => (items.get(item)?.kind === 'material' ? Array<string>(count).fill(item) : []));
  const goodsOf = (s: (typeof shops)[number]) => [...s.stock, ...Object.values(s.local ?? {}).flat()].filter((i) => items.get(i)?.kind === 'gear');
  const thrice = (i: string) => /^g[467]-/.test(String(items.get(i)?.plan ?? ''));
  const want = shops.flatMap((s) => goodsOf(s).map((item) => ({ shop: s.id, item }))), plain = want.filter((w) => !thrice(w.item));
  const hone = (list: typeof want, most: number) => list.some(({ shop, item }) => act({ type: 'buy', shop, item }) && [2, 4, 6].slice(0, most).every((n) => act({ type: 'temper', item, with: stuff().slice(0, n) })));
  hone(want.filter((w) => thrice(w.item)).sort((a, b) => Number(items.get(a.item)!.price) - Number(items.get(b.item)!.price)).slice(0, 3), 3); hone(plain, 2); hone(plain, 1);
  for (const skill of ['lead-way', 'count-beats']) act({ type: 'learn', who: 'sylvie', skill });
  act({ type: 'lose', foe: foes[9]!.id, back: 0.6 }); act({ type: 'ember' });
  for (const z of zones.slice(0, 6)) for (const o of (z.objects ?? []).filter((e) => e.loot)) act({ type: 'open', zone: z.id, object: o.id });
  for (const s of shops) for (const item of s.stock.slice(0, 4)) act({ type: 'buy', shop: s.id, item });
  for (const i of items.values()) if (i.kind === 'decor') { const s = shops.find((e) => e.stock.includes(i.id as string)); if (s) act({ type: 'buy', shop: s.id, item: i.id }); }
  for (const i of items.values()) { act({ type: i.kind === 'decor' ? 'place' : 'equip', item: i.id }); }
  for (const p of ['風車嶺', '白楊渡']) act({ type: 'survey', place: p });
  if (late) act({ type: 'plant', zone: late.zone, crop: late.crops[0]! });
  act({ type: 'chore', zone: 'everlight', id: 'sweep' }); act({ type: 'overheard', id: 'o1', version: '' });
  act({ type: 'bookmark', key: 'r3-01', mark: { q: 1, y: 2 } });
  for (const a of ['tick', 'feed', 'pet', 'play', 'train'] as const) act({ type: a });
  act({ type: 'text', size: 'large' }); act({ type: 'time', mode: 'relaxed' }); act({ type: 'subtitle', mode: 'both' });
  act({ type: 'move', zone: 'kingdom', at: [40, 60], walked: [[40, 60], [44, 62]], road: { region: 'windcut', x: 120, max: 300, depths: Array<number>(10).fill(1) } });
  act({ type: 'move', zone: zones[0]!.id, at: [320, 480], explored: [[4, 4], [8, 6]] });
  console.log([...did].map(([k, n]) => `${k} ${n}`).join('、'));
  const s = save as { sync: Record<string, unknown> };
  return { ...s, sync: { ...s.sync, rev: 120, updatedAt: day(6).toISOString(), ...('book' in s.sync ? { book: '00112233445566778899aabb' } : {}),
    // 記得是哪一版寫的版本，照樣記下來；空著會被當成更舊的存檔，打開時走另一條路
    ...(has('src/save/edition.ts') ? { app: json<{ version: string }>('package.json').version } : {}) } };
}

const dir = mkdtempSync(join(tmpdir(), 'legacy-'));
try {
  const has = Bun.spawnSync(['git', 'ls-tree', '-r', '--name-only', sha, 'assets/battle/worn', 'src/save', 'src/engine', 'src/content', 'data/questions', 'package.json'], { cwd: root }).stdout.toString().split('\n').filter((f) => /\.(ts|json)$/.test(f));
  if (!has.length) throw new Error(`找不到 ${sha}`);
  const tar = Bun.spawnSync(['git', 'archive', sha, ...has], { cwd: root, maxBuffer: 1 << 30 });
  Bun.spawnSync(['tar', '-x', '-C', dir], { stdin: tar.stdout });
  symlinkSync(join(root, 'node_modules'), join(dir, 'node_modules'));
  const { version } = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf-8')) as { version: string }, out = `dev-saves/legacy/${version}.json`;
  writeFileSync(join(root, out), `${JSON.stringify(await play(dir))}\n`);
  console.log(`${out}（${sha}）`);
} finally { rmSync(dir, { recursive: true, force: true }); }
