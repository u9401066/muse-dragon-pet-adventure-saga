/** 一場戰鬥的前後：開戰前存檔、旅途用品、落敗後去哪裡。戰鬥本身在 engine/duel.ts 與 battle/useBout.ts */
import { useRef, useState, type RefObject } from 'react';
import { REGALIA, regaliaState } from '../engine/regalia.ts';
import type { Question, Zone } from '../content/schema.ts';
import { attuned, breathOf, BREATHS, forceOf, vigor, type Breath } from '../engine/breath.ts';
import { crestOf } from '../engine/crest.ts';
import { absent } from '../engine/company.ts';
import { visited } from '../engine/chart.ts';
import type { Start, Team } from '../engine/duel.ts';
import { forged, perksOf } from '../engine/gear.ts';
import { levelOf } from '../engine/growth.ts';
import { trialOf } from '../engine/hearts.ts';
import { TILE } from '../engine/map.ts';
import type { GameAction, Result } from '../save/actions.ts';
import type { Book } from '../save/book.ts';
import type { SaveData } from '../save/types.ts';
import { restAt } from '../engine/roam/camp.ts';
import type { Arrival } from '../engine/roam/index.ts';
import { seaStops } from '../engine/ferry.ts';
import { SCALE } from '../engine/realm.ts';
import { content, foeById, heartOf, itemById, towns, zoneById } from './content.ts';
import { billOf, gradesFor, nextOf, prizeOf, rite, rival, startOf, stopOf, type Close, type Fight, type Overlay, type Wild } from './flow.ts';
import { skillsOf } from '../engine/skilltree.ts';
import type { Live } from './crossing.ts';
import { bankOf, nearGrades, needPacks } from './packs.ts';
import { realm } from './realm.ts';
import type { Wilds } from './roaming.ts';
import type { World } from './world/index.ts';
import type { Meeting } from './world/link.ts';

export const perksIn = (save: SaveData) => perksOf(save.equipment, (id) => forged(itemById(id), save.progress.tempered), save.progress.lifted, content.sets, save.sylvie);
export const teamFor = (save: SaveData, id: string): Team => ({ perks: perksIn(save), arts: [...skillsOf(save, 'sylvie'), ...skillsOf(save, 'dragon')].map((s) => s.id), equipment: save.equipment, stage: save.dragon.stage, sylvieLevel: save.sylvie.level, solo: absent('sylvie', save.progress), level: levelOf(save.dragon.xp), mastery: forceOf(save, breathOf(foeById(id).kind)), force: Object.fromEntries(BREATHS.map((b) => [b, forceOf(save, b)])), attuned: attuned(save) });

type Trip = {
  events: import('../engine/world-events.ts').WorldEvents;
  world: World | null; stage: RefObject<HTMLDivElement | null>; book: RefObject<Book | null>; zone: Zone;
  /** 大地圖上的位置、野外的失名者 */
  at: RefObject<[number, number]>; wild: RefObject<Wilds | null>; arrive: (why: Arrival) => void;
  /** 換到這座城的城門外 */ moveTo: (z: Zone) => void;
  act: (a: GameAction) => Result; tell: (text: string) => void; mark: () => void; show: (o: Overlay | null) => void;
  goZone: (z: Zone, from: [number, number] | null) => void;
  /** 路上落敗，換到鎮上 */
  fetchZone: (z: Zone, live: Live) => Promise<void>; cross: (to: string, prepare: (live: Live) => Promise<unknown>, then: () => void) => void;
  /** 正要換地圖就先不去了 */
  halt: () => void;
  /** 先備好內容與圖再繼續 */
  ready: import('./useNotice.ts').Notice['ready'];
  /** 劇本停在哪裡、從那裡接著走 */
  stand: (id: string) => { at: string | null }; resume: (id: string, at?: string) => Overlay | null;
};

/** 碰到以後最多等幾毫秒。備不好就當作先離開，不讓孩子卡在路上 */
const PATIENCE = 8000;
/** 岸邊幾單位內有碼頭，船就靠得進來 */
const PORT = 60;
/** 野外輸了去哪裡：zone 是最近去過的城鎮，near 是近到可以直接回去 */
export interface Shelter { zone: Zone; near: boolean; deck: boolean }

export function useBattle({ events, world, stage, book, zone, at, wild, arrive, moveTo, act, tell, mark, show, goZone, fetchZone, cross, halt, ready, stand, resume }: Trip) {
  /** 營火旁找來的幫手，只幫下一場 */
  const helper = useRef<string | null>(null);
  /** 這一場用掉的旅途用品：贏了才真的扣，輸了或中途關掉就和開戰前一樣 */
  // 勝利和連點都要看到最近一次預留，不能等 React 重繪才扣掉。
  const reservations = useRef<string[]>([]);
  const [usedCount, setUsedCount] = useState(0), runs = useRef(0);
  const clearTools = () => { reservations.current = []; setUsedCount(0); };
  const flush = () => { mark(); void book.current!.flush(); };

  /** 落敗後回鎮上：站在路砧旁邊，修裝備、補給都在附近（SPEC §2.13） */
  const rest = (z: Zone) => {
    const [c, r] = z.objects.find((e) => e.forge)?.at.map((v, i) => v + i) as [number, number] | undefined ?? z.spawn, at: [number, number] = [(c + 0.5) * TILE, (r + 0.5) * TILE];
    goZone(z, at);
    // 新的城鎮要等畫面換好才量得到位置，所以直接記下來，馬上關掉遊戲也會在鎮上
    act({ type: 'move', zone: z.id, at, rest: true }); void book.current!.flush();
    tell(`${book.current && absent('sylvie', book.current.save.progress) ? '你和龍慢慢走' : '希爾薇收劍，帶著龍和你'}回到${z.name}。先休息一下，東西一樣都沒少`);
  };
  /** 離這裡最近、去過的城鎮；在船上先找靠得進去的 */
  const shelter = (): Shelter => {
    const { progress } = book.current!.save, r = realm(), piers = seaStops(r), deck = !r.isLand(...at.current);
    const havens = towns.map((z) => {
      const [x, y] = stopOf(z).at as [number, number];
      return { id: z.id, at: [x, y] as const, visited: !!z.home || visited(z, progress), port: !r.isLand(x, y) || piers.some((p) => Math.hypot(p.x / SCALE - x, p.y / SCALE - y) < PORT) };
    });
    const away = ({ at: [x, y] }: { at: readonly [number, number] }) => Math.hypot(x - at.current[0], y - at.current[1]), to = restAt(at.current, havens, deck);
    const been = havens.filter((h) => h.visited), dock = been.filter((h) => h.port), best = (deck && dock.length ? dock : been).sort((a, b) => away(a) - away(b))[0]!;
    return { zone: zoneById(to.to === 'town' ? to.id : best.id), near: to.to === 'town', deck };
  };
  /** 在路上落敗：回到最近一個去過的城鎮。城鎮備好、真的要走了，這一隻才算打完；沒備好還坐在營火邊，再試一次仍是牠 */
  const retreat = () => {
    const near = shelter().zone;
    mark();
    cross(`落敗 ${near.id}`, (live) => fetchZone(near, live), () => { wild.current?.finish('lost'); moveTo(near); arrive('sore'); rest(near); });
  };
  /** 在野外打的：先擋住地圖再備題庫和圖。走近時已經抓好，平常一下就開始 */
  const begin = (f: Fight, wilds: Wild) => {
    const { progress, dragon } = book.current!.save, met: Fight = { ...f, wild: { ...wilds, might: wild.current?.might(f.foe) ?? wilds.might } }, foe = rival(met, book.current!.save);
    const start = startOf(met, foe, book.current!.save, helper.current), run = ++runs.current;
    const fail = () => { if (run !== runs.current) return; runs.current++; world!.endBattle(); wild.current?.finish('left'); show(null); tell('題目還沒準備好，牠先走開了'); };
    show({ kind: 'meet' });
    const late = setTimeout(fail, PATIENCE);
    void needPacks(gradesFor(foe, nearGrades(progress), book.current!.save).map(bankOf))
      .then(() => run === runs.current && world!.battle({ foe, scene: wild.current?.scene ?? 'open-road', height: Math.round(stage.current!.clientHeight * 0.45), solo: absent('sylvie', book.current!.save.progress), stage: dragon.stage, crest: crestOf(book.current!.save), look: dragon.look, vigor: vigor(book.current!.save, breathOf(foe.kind)) }))
      .then((started) => { clearTimeout(late); if (started && run === runs.current) show({ kind: 'battle', fight: met, foe, start, run }); else fail(); }, (e: unknown) => { clearTimeout(late); console.warn('野外的戰鬥沒有備好', e); fail(); });
  };
  /** 碰到了，直接開打 */
  const meet = ({ id, at: home, wet }: Meeting) => fight({ foe: id, object: null, next: null, script: null, wild: { at: home, wet, might: wild.current!.might(id) } });
  /** 找住下來的那一隻練習 */
  const befriend = (id: string) => { if (wild.current) fight({ foe: id, object: null, next: null, script: null, wild: { at: [...at.current], mate: true, might: wild.current.might(id) } }); };
  const fight = (f: Fight) => {
    if (!f.wild && events.waiting) return;
    const { progress, dragon } = book.current!.save, foe = rival(f, book.current!.save);
    if (absent('dragon', progress)) { tell('小龍還躺著，不能陪你喚名。先回晚梨村看看牠。'); wild.current?.finish('left'); return; }
    if (f.curse === REGALIA && regaliaState(progress) !== 'ready') return;
    // 開戰前先存檔，寫不進去也不擋住孩子，照常會再試
    halt(); flush(); clearTools();
    if (f.wild) return begin(f, f.wild);
    // 開場的幫助在這裡定下來；戰鬥中途關掉不會用掉餘燼
    const start = startOf(f, foe, book.current!.save, helper.current);
    const owner = book.current, { signal } = events;
    let cancelled = false, started = false;
    const live = () => !cancelled && !signal.aborted && owner === book.current;
    ready(async () => {
      await needPacks(gradesFor(foe, nearGrades(progress), owner!.save).map(bankOf));
      if (!live()) return;
      started = await world!.battle({
        foe, scene: f.bridge ? 'east-bridge' : f.heart ? 'tower-deep' : zone.id,
        height: Math.round(stage.current!.clientHeight * 0.45), solo: absent('sylvie', progress),
        stage: dragon.stage, crest: crestOf(owner!.save), look: dragon.look, vigor: vigor(owner!.save, breathOf(foe.kind)),
      }, live);
    }, () => {
      if (started && live()) show({ kind: 'battle', fight: f, foe, start, run: ++runs.current });
    }, () => { cancelled = true; }, signal);
  };
  /** 走進心石試煉的下一層 */
  const descend = (b: Breath) => { const { layer, won } = trialOf(book.current!.save, b); fight({ foe: heartOf(b).layers[layer]!.foe, object: null, next: null, script: null, heart: { breath: b, layer, won } }); };
  /** 收尾之後去哪裡由 flow.ts 的 nextOf 決定，這裡只管走過去 */
  const go = (f: Fight, how: Close, missed: Question[] = []) => {
    const next = nextOf(f, how, !!f.script && !!stand(f.script).at);
    switch (next.to) {
      case 'fight': return fight(f);
      case 'camp': return show({ kind: 'camp', fight: f, missed });
      case 'story': return show(resume(next.script, next.at));
      case 'hearts': return show({ kind: 'hearts', at: next.at, won: next.won });
      case 'bag': return show({ kind: 'bag' });
      case 'town': return f.wild ? retreat() : rest(zone);
      case 'map': return show(null);
    }
  };
  /** 贏的那一刻：先扣掉用過的東西，再記下戰果 */
  const win = (f: Fight) => {
    for (const item of reservations.current) act({ type: 'use', item });
    clearTools();
    const result = act(prizeOf(f));
    if (f.bridge) void book.current!.saveNow();
    return result.gains;
  };
  const finish = (f: Fight, start: Start, won: boolean, back: number, missed: Question[]) => {
    world!.endBattle(); helper.current = null;
    for (const a of billOf(f, won, { ember: start.ember, restored: book.current!.save.progress.restored, back })) act(a);
    if (won && f.object) world!.zoneScene.calm(f.object);
    if (f.wild?.mate) wild.current?.practised();
    else if (won && f.wild) wild.current?.finish('won');
    go(f, won ? 'won' : 'lost', missed);
    weary();
  };
  /** 打到一半不打了：不算輸，餘燼和幫手都還在，用掉的東西還回來 */
  const quit = (f: Fight, again: boolean) => {
    if (again) return go(f, 'again');
    world!.endBattle(); clearTools();
    if (f.wild?.mate) wild.current?.practised();
    else if (f.wild) wild.current?.finish('left');
    go(f, 'left');
    if (!rite(f) && !f.wild) tell('先退開了。準備好再來，東西一樣都沒少');
  };
  /** 離開營火：從戰鬥前重來、回鎮上（解咒與試煉回到原處），或在野外接著走。野外再試一次的是同一隻，接著走才算打完；回城的等城鎮備好（retreat） */
  const depart = (f: Fight, how: 'retry' | 'rest' | 'on') => { if (how === 'on') halt(); if (f.wild && how === 'on') wild.current?.finish('lost'); go(f, how); if (how === 'on') weary(); };
  /** 今天練得多了，經驗開始變少：等這一場打完、離開營火，希爾薇說一次。回城的有回城的話，留到下一場打完再說 */
  const tired = useRef(false);
  const weary = (now = false) => {
    if (now) { tired.current = true; return; }
    if (!tired.current) return;
    tired.current = false;
    const words = '今天練很多了，接下來學到的會慢一點。想休息就休息。';
    tell(absent('sylvie', book.current!.save.progress) ? words : `希爾薇說：「${words}」`);
  };

  /** 行囊裡這種用品還剩哪些，已經用掉的不算 */
  const carried = (use: string) => (book.current?.save.inventory ?? []).filter((i) => { const d = itemById(i.item); return i.count > 0 && d?.kind === 'tool' && d.use === use; }).map((i) => ({ ...i, count: i.count - reservations.current.filter((x) => x === i.item).length })).filter((i) => i.count > 0);
  return {
    fight, descend, win, finish, meet, befriend, shelter, weary, quit, depart, spent: usedCount > 0,
    call: (name: string) => { helper.current = name; },
    left: (use: string) => carried(use).reduce((n, i) => n + i.count, 0),
    spend: (use: string) => { const i = carried(use)[0]; if (!i) return false; setUsedCount(reservations.current.push(i.item)); return true; },
  };
}
