/** 一場戰鬥的前後：開戰前存檔、旅途用品、落敗後去哪裡。戰鬥本身在 engine/duel.ts 與 battle/useBout.ts */
import { useRef, useState, type RefObject } from 'react';
import { REGALIA, regaliaState } from '../engine/regalia.ts';
import type { RoadWatch } from '../../assets/battle/encounters/road.ts';
import type { Question, Zone } from '../content/schema.ts';
import { attuned, breathOf, BREATHS, forceOf, vigor, type Breath } from '../engine/breath.ts';
import { crestOf } from '../engine/crest.ts';
import { absent } from '../engine/company.ts';
import { visited } from '../engine/chart.ts';
import type { Start, Team } from '../engine/duel.ts';
import { firstFight } from '../engine/first.ts';
import { forged, perksOf } from '../engine/gear.ts';
import { levelOf } from '../engine/growth.ts';
import { trialOf } from '../engine/hearts.ts';
import { TILE } from '../engine/map.ts';
import type { GameAction, Result } from '../save/actions.ts';
import type { Book } from '../save/book.ts';
import type { SaveData } from '../save/types.ts';
import { content, foeById, heartOf, itemById, towns } from './content.ts';
import { against, billOf, gateOf, nextOf, prizeOf, rite, rival, versesIn, type Close, type Fight, type Overlay } from './flow.ts';
import { skillsOf } from '../engine/skilltree.ts';
import { bankOf, nearGrades, needPacks } from './packs.ts';
import type { World } from './world/index.ts';

export const perksIn = (save: SaveData) => perksOf(save.equipment, (id) => forged(itemById(id), save.progress.tempered), save.progress.lifted, content.sets, save.sylvie);
export const teamFor = (save: SaveData, id: string): Team => ({ perks: perksIn(save), arts: [...skillsOf(save, 'sylvie'), ...skillsOf(save, 'dragon')].map((s) => s.id), equipment: save.equipment, stage: save.dragon.stage, sylvieLevel: save.sylvie.level, solo: absent('sylvie', save.progress), level: levelOf(save.dragon.xp), mastery: forceOf(save, breathOf(foeById(id).kind)), force: Object.fromEntries(BREATHS.map((b) => [b, forceOf(save, b)])), attuned: attuned(save) });

type Trip = {
  world: World | null; stage: RefObject<HTMLDivElement | null>; book: RefObject<Book | null>; zone: Zone;
  /** 大地圖上的位置與路上的遭遇 */
  at: RefObject<[number, number]>; road: RefObject<RoadWatch | null>;
  act: (a: GameAction) => Result; tell: (text: string) => void; mark: () => void; show: (o: Overlay | null) => void;
  goZone: (z: Zone, from: [number, number] | null) => void; fetchZone: (z: Zone) => Promise<void>;
  /** 先備好內容與圖再繼續 */
  ready: (job: () => Promise<unknown>, then: () => void) => void;
  /** 劇本停在哪裡、從那裡接著走 */
  stand: (id: string) => { at: string | null }; resume: (id: string, at?: string) => Overlay | null;
};

export function useBattle({ world, stage, book, zone, at, road, act, tell, mark, show, goZone, fetchZone, ready, stand, resume }: Trip) {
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
    act({ type: 'move', zone: z.id, at }); void book.current!.flush();
    tell(`${book.current && absent('sylvie', book.current.save.progress) ? '你和龍慢慢走' : '希爾薇收劍，帶著龍和你'}回到${z.name}。先休息一下，東西一樣都沒少`);
  };
  /** 在路上落敗：回到最近一個去過的城鎮 */
  const retreat = () => {
    const [x, y] = at.current, away = (z: Zone) => { const p = gateOf(z); return Math.hypot(p[0] - x, p[1] - y); };
    const near = towns.filter((z) => z.home || visited(z, book.current!.save.progress)).sort((a, b) => away(a) - away(b))[0]!;
    mark(); at.current = gateOf(near);
    road.current?.arrive(at.current);
    ready(() => fetchZone(near), () => rest(near));
  };
  const fight = (f: Fight) => {
    const { progress, dragon } = book.current!.save, { losses, ember, restored } = progress, past = losses[against(f)], foe = rival(f, book.current!.save);
    if (absent('dragon', progress)) { tell('小龍還躺著，不能陪你喚名。先回晚梨村看看牠。'); return; }
    if (f.curse === REGALIA && regaliaState(progress) !== 'ready') return;
    // 開戰前先存檔，寫不進去也不擋住孩子，照常會再試
    flush(); clearTools();
    // 開場的幫助在這裡定下來；戰鬥中途關掉不會用掉餘燼
    const start: Start = { ember, kept: past?.kept ?? 0, times: past?.times ?? 0, ally: !f.bridge && !rite(f) && restored.includes(f.foe) ? null : helper.current, verses: versesIn(f, foe, book.current!.save) };
    ready(() => needPacks([foe.level, ...nearGrades(progress), ...(firstFight(book.current!.save) ? [3] : [])].map(bankOf)), () => void world!.battle({ foe, scene: f.bridge ? 'east-bridge' : f.heart ? 'tower-deep' : zone.id, height: Math.round(stage.current!.clientHeight * 0.45), solo: absent('sylvie', book.current!.save.progress), stage: dragon.stage, crest: crestOf(book.current!.save), look: dragon.look, vigor: vigor(book.current!.save, breathOf(foe.kind)) })
      .then(started => { if (started) show({ kind: 'battle', fight: f, foe, start, run: ++runs.current }); }));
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
      case 'town': return rest(zone);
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
    go(f, won ? 'won' : 'lost', missed);
  };
  /** 打到一半不打了：不算輸，餘燼和幫手都還在，用掉的東西還回來 */
  const quit = (f: Fight, again: boolean) => {
    if (again) return go(f, 'again');
    world!.endBattle(); clearTools();
    go(f, 'left');
    if (!rite(f)) tell('先退開了。準備好再來，東西一樣都沒少');
  };
  /** 離開營火：從戰鬥前重來，或回鎮上（解咒與試煉回到原處） */
  const depart = (f: Fight, again: boolean) => go(f, again ? 'retry' : 'rest');

  /** 行囊裡這種用品還剩哪些，已經用掉的不算 */
  const carried = (use: string) => (book.current?.save.inventory ?? []).filter((i) => { const d = itemById(i.item); return i.count > 0 && d?.kind === 'tool' && d.use === use; }).map((i) => ({ ...i, count: i.count - reservations.current.filter((x) => x === i.item).length })).filter((i) => i.count > 0);
  return {
    fight, descend, win, finish, quit, depart, retreat, spent: usedCount > 0,
    call: (name: string) => { helper.current = name; },
    left: (use: string) => carried(use).reduce((n, i) => n + i.count, 0),
    spend: (use: string) => { const i = carried(use)[0]; if (!i) return false; setUsedCount(reservations.current.push(i.item)); return true; },
  };
}
