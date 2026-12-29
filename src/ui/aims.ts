/** 現在該做什麼：目標、標記、線索與下一站。只從存檔推算，不碰畫面 */
import { remember } from '../../assets/map/memory/echoes.ts';
import type { Quest, Zone, ZoneObject } from '../content/schema.ts';
import { calmedIn } from '../engine/trigger.ts';
import { visited } from '../engine/chart.ts';
import { objectsOf, present } from '../engine/map.ts';
import { absent, apart, shelved } from '../engine/company.ts';
import { TABLE, shutOn } from '../engine/closing.ts';
import { activeTraces, leaveTraces, kingdomShare, shareOf, stageOf } from '../engine/trace.ts';
import { questZones } from '../content/catalog.ts';
import { actOf, beatOf, closedTo, departure, sealed, tooEarly, turnTo, dress, nextStop, onOffer, partsDone, passed, stateOf, stepOf, trackedOf, volumeFlag } from '../engine/quest.ts';
import type { SaveData } from '../save/types.ts';
import { beatNow } from '../engine/retell.ts';
import { answeredOf, growthOf, plotObject } from '../engine/plots.ts';
import { mendObjects, paidOf } from '../engine/mends.ts';
import { stoneObject } from '../engine/stones.ts';
import { tend } from '../engine/folk.ts';
import { lyingAt, pinsOf, snowTerm } from '../engine/weather.ts';
import { habitatElevation } from '../engine/landform/ecology.ts';
import { snowCover } from '../engine/landform/snow.ts';
import { storyTerm } from '../../assets/map/daylight/calendar.ts';
import { sun } from '../../assets/map/daylight/sun.ts';
import { chapterTitle, cropIn, folkAt, hostOf, mendAt, plotAt, stoneAt, towns, inCastle, inMist, journey, quests, traceFiles, zoneById, zones } from './content.ts';
import { gateOf } from './flow.ts';
import { metNoOne } from './met.ts';
import type { Pin } from './world/ZoneScene.ts';

type Progress = SaveData['progress'];
// 城門只提醒手邊這一件事。依當前主線對象取句子，不用段落編號，也不透露後面的任務。
const errands: Readonly<Record<string, string>> = {
  bell: '先聽聽早課的鐘聲吧。',
  'my-desk': '先去左邊的學徒庭，找找你的書桌。',
  tower: '先去長明塔下看看吧。那個聲音，好像在等你。',
  sylvie: '跟著蛋殼走，去塔旁邊的空城堡看看。',
  father: '小龍已經跟上來了。先去燭火商鋪找爸爸吧。',
  teacher: '能不能出城，先回學徒庭問問老師吧。',
  bran: '希爾薇還得找人接班。先去找老騎士布蘭吧。',
  mother: '出發前，先回東門邊的家。媽媽在廚房等你們。',
};
export function gateHint(next: Zone['beats'][number] | undefined): string {
  return next ? errands[next.object] ?? next.objective : '先把長明城的故事讀完，再出城吧。';
}

/** 這個地區現在該擺出來的東西：主線解開前後不同，支線也會添上人和物件 */
/** 家裡的妹妹會長大：讀到六年級以後，鎮上站著的是大一點的她 */
export const grow = (o: ZoneObject): ZoneObject => (o.id === 'lulu' ? { ...o, sprite: 'npc-lulu-grown|girl' } : o);
export const older = (z: Zone, p: Progress): Zone => p.flags.some((f) => f === volumeFlag(6) || f === volumeFlag(7))
  ? { ...z, objects: z.objects.map(grow), rooms: z.rooms?.map((r) => ({ ...r, objects: r.objects.map(grow) })) } : z;
/** 擺上那一小塊地；格子正好被任務佔著，就先讓給任務 */
const tilled = (z: Zone, p: Progress): Zone => {
  const place = plotAt(z.id), mine = p.plots[z.id], crop = cropIn(mine);
  if (!place || z.objects.some((o) => o.at[0] === place.at[0] && o.at[1] === place.at[1])) return z;
  return { ...z, objects: [...z.objects, mine && crop ? plotObject(place, crop, growthOf(crop, mine.from, answeredOf(p))) : plotObject(place, undefined, 0)] };
};
/** 擺上名字石；一樣先讓給任務 */
const marked = (z: Zone): Zone => {
  const s = stoneAt(z.id);
  return !s || z.objects.some((o) => o.at[0] === s.at[0] && o.at[1] === s.at[1]) ? z : { ...z, objects: [...z.objects, stoneObject(s)] };
};
/** 擺上大家一起蓋的東西；一樣先讓給任務。鎮上的事還沒解決以前，沒有人有心情想這個 */
const built = (z: Zone, p: Progress): Zone => {
  const m = settledIn(z, p) ? mendAt(z.id) : undefined, free = ([c, r]: readonly [number, number]) => !z.objects.some((o) => o.at[0] === c && o.at[1] === r);
  return m && free(m.at) ? { ...z, objects: [...z.objects, ...mendObjects(m, paidOf(m, p.mended)).filter((o) => free(o.at))] } : z;
};
export const viewOf = (raw: Zone, p: Progress): Zone => {
  const z = older(raw, p);
  const offer = onOffer(quests, p), goal = stepOf(z.story, z.beats, p);
  const busy = new Set([...(goal ? [goal.object] : []), ...offer.filter((q) => q.zone === z.id && stateOf(q, p) !== 'done').flatMap((q) => { const b = beatOf(q, p); return b ? [b.object] : []; })]);
  // 種地和一起蓋的地方會說到小龍，等遇見牠了才擺出來
  const base = tend(dress(present(z, !!p.story[z.story]?.ending), offer, p), folkAt(z.id), p), alone = z.home && metNoOne(p);
  const shown = leaveTraces(alone ? base : built(marked(tilled(base, p)), p), townOf(z, p)?.traces ?? [], busy);
  // 希爾薇離開的那段日子，鎮上也找不到她；正要去找她的那一幕除外
  // 在空城堡談完以後，她跟在身旁，不再留一位希爾薇站在大廳。
  const joined = z.home && !p.story[z.story]?.ending && !departure(z, p).alone;
  const gone = absent('sylvie', p);
  const here = (o: ZoneObject) => busy.has(o.id) || !((gone && o.name === '希爾薇') || (joined && o.id === 'sylvie'));
  const left = gone || joined ? { ...shown, objects: shown.objects.filter(here), rooms: shown.rooms?.map((r) => ({ ...r, objects: r.objects.filter(here) })) } : shown;
  // 通往別張圖的門，時候到了才看得到
  return { ...left, exits: left.exits?.filter((e) => !e.to || zones.some((q) => q.id === e.to && !closedTo(q, p))) };
};
const TOWN_QUESTS = questZones.map((q) => ({ questId: q.id, zone: q.zone, main: !!q.title }));
/** 全王國的主線：每個地方的第一幕，加上後面的每一幕 */
const MAIN = () => [...towns.map((z) => z.story), ...questZones.filter((q) => q.title).map((q) => q.id)];
const SAW = (id: string) => `saw:${id}`;
/** 還沒走近看過的痕跡，依擺著它的物件分 */
export const freshIn = (shown: Zone, p: Progress): string[] => objectsOf(shown).filter((o) => tracesAt(o).some((id) => !p.flags.includes(SAW(id)))).map((o) => o.id);
/** 這個物件身上的痕跡 */
export const tracesAt = (o: ZoneObject): string[] => [...(o.id.startsWith('tr-') ? [o.id] : []), ...(o.changed ? [`${o.id}~${o.sprite}`] : []), ...(o.left ?? []).map((t) => t.id)];
export const sawFlags = (o: ZoneObject, p: Progress): string[] => tracesAt(o).map(SAW).filter((f) => !p.flags.includes(f));
/** 這個地方現在第幾階、留下了哪些痕跡；還沒下載或還沒寫的是 undefined */
export const townOf = (z: Zone, p: Progress) => {
  const file = traceFiles.find((t) => t.zone === z.id);
  if (!file) return undefined;
  const stage = stageOf(file, file.by === 'kingdom' ? kingdomShare(MAIN(), p) : shareOf(z, TOWN_QUESTS, p));
  return { stage, text: file.stages[stage]!.text, traces: activeTraces(file, p, stage) };
};
/** 這裡最要緊的事解決了，大家才有心情打招呼、找人幫忙 */
export const settledIn = (z: Zone, p: Progress): boolean => !!z.home || !!p.story[z.story]?.ending;
/** 後來補寫、不擋路的主線：當成可以補看的一件事 */
const late = (q: Quest, p: Progress): boolean => q.thread === 'main' && passed(q.questId, quests, zones, p);
export const completedOf = (p: Progress) => Object.keys(p.story).filter((id) => p.story[id]?.ending);

const DIR = { north: '北', south: '南', east: '東', west: '西' } as const;

/** 要去的地方就在這座城裡：通往那裡的是第幾扇門；不在這座城是 -1 */
export const doorTo = (zone: Zone, to: Zone, p: Progress): number => (to.id === zone.id ? -1 : (viewOf(zone, p).exits ?? []).findIndex((e) => !!e.to && (e.to === to.id || e.to === hostOf(to)?.id)));

export function aimsOf(save: SaveData, zone: Zone) {
  const { progress: p, player: { grade } } = save;
  const told = p.story[zone.story] ?? { beat: 0, at: null, ending: null }, goal = stepOf(zone.story, zone.beats, p);
  // 第一幕走完之後，接著演的那一幕
  const shut = !!shutOn(p), act2 = goal || shut ? undefined : actOf(quests, zone.id, p, zones), scene = act2 && beatOf(act2, p);
  const local = onOffer(quests, p).filter((q) => q.zone === zone.id && !(shut && q.questId === TABLE.quest)).map((q) => ({ q, state: stateOf(q, p), beat: beatOf(q, p) }));
  /** 還埋在地下的目標不標出來，讓小龍去聞 */
  const hidden = (id: string) => !p.opened.includes(`${zone.id}/${id}`) && objectsOf(viewOf(zone, p)).some((e) => e.id === id && e.buried);
  const pins: Pin[] = [
    ...(goal ? [{ id: goal.object, kind: 'main' as const, shy: !!goal.trail || hidden(goal.object) }] : []),
    ...local.flatMap(({ q, state, beat }): Pin[] => (beat && (state === 'taken' || state === 'open')
      ? [{ id: beat.object, kind: q.thread === 'main' && !late(q, p) ? 'main' : state, shy: (state === 'taken' || q.thread === 'main') && (!!beat.trail || hidden(beat.object)) }] : []))];
  const following = trackedOf(quests, p), followed = following?.zone === zone.id ? beatOf(following, p) : undefined;
  /** 正在循的線索：跟著的任務優先 */
  const trail = followed?.trail ?? goal?.trail ?? scene?.trail ?? local.find((l) => l.state === 'taken' && l.beat?.trail)?.beat?.trail ?? null;
  const mainStop = shut ? undefined : nextStop(journey(grade), quests, p, grade);
  const heading = following ? zoneById(following.zone) : mainStop;
  // 下一站就在這座城裡：帶到通往那裡的門，不必出城
  const door = heading ? doorTo(zone, heading, p) : -1;
  /** 跟著的委託在同一座城的另一區：孩子自己挑了那一件，就先帶到那扇門，這一區的主線等他回來再說 */
  const across = following && following.zone !== zone.id && door >= 0 ? following : undefined;
  /** 上方說的、「帶路」走的是同一件事：跟著的支線最優先，再來是主線、已接下的支線 */
  const aim = followed ?? (across ? undefined : goal ?? scene ?? local.find((l) => l.state === 'taken')?.beat);
  const waiting = local.filter((l) => l.state === 'open').length, parts = partsDone(journey(grade), quests, p, grade);
  return {
    goal, pins, trail, following, aim, heading, mainStop, about: aim ? (aim === goal || aim === scene ? { side: false, title: '' } : { side: true, title: following?.zone === zone.id ? following.title : local.find((l) => l.beat === aim)?.q.title ?? '' }) : across ? { side: across.thread !== 'main', title: across.title } : null, restored: told.ending !== null,
    guide: aim ? (!aim.trail && !hidden(aim.object) ? aim.object : undefined) : door >= 0 ? `exit-${door}` : undefined,
    /** 這裡沒有要做的事時，說清楚下一站 */
    onward: across ? `〈${across.title}〉在${zoneById(across.zone).name}，往${DIR[viewOf(zone, p).exits![door]!.dir]}邊走` : following ? `〈${following.title}〉還在${zoneById(following.zone).name}等你` : heading && heading.id !== zone.id ? door >= 0 ? `接下來去${heading.name}，${zone.ward || heading.ward ? `往${DIR[viewOf(zone, p).exits![door]!.dir]}邊走就到` : inCastle(zone) ? '先走回大街' : '往塔的方向走'}` : `接下來去${heading.name}，按「離開」上路` : waiting ? `還有 ${waiting} 個人想找你幫忙` : '可以四處走走，或回到大地圖',
    /** 走完的最後一部，以及還沒看過的結尾頁 */
    /** 該翻到第幾卷；不用動就沒有 */
    turn: turnTo(journey(grade), p, grade),
    ended: parts.at(-1), unread: parts.find((x) => !p.flags.includes(x.flag)),
  };
}
export type Aims = ReturnType<typeof aimsOf>;
/** 大地圖上往哪走 */
export const wayTo = (a: Aims, dir: string | undefined) => a.heading && `往${dir ?? '北'}方走，${a.following ? `回${a.heading.name}找${a.following.giver}` : hostOf(a.heading) ? `回${hostOf(a.heading)!.name}，再去${a.heading.name}` : `找到${a.heading.name}`}`;

/** 任務頁的一件事 */
export interface Task { id: string; title: string; zone: string; place: string; /** 委託人；主線沒有 */ giver?: string; note?: string; /** 接下來要做什麼 */ next?: string; step: number; steps: number; /** 可以直接帶過去的物件；要自己找的不給 */ object?: string }
const taskOf = (q: Quest, p: Progress): Task => {
  const b = beatOf(q, p), z = zoneById(q.zone), buried = b && objectsOf(viewOf(z, p)).some((o) => o.id === b.object && o.buried && !p.opened.includes(`${z.id}/${o.id}`));
  return { id: q.questId, title: late(q, p) ? `補看：${q.title}` : q.title, zone: z.id, place: z.name, ...(q.thread === 'main' ? {} : { giver: q.giver }), note: q.note, ...(b ? { next: b.objective } : {}), step: p.story[q.questId]?.beat ?? 0, steps: q.beats.length, ...(b && !b.trail && !buried ? { object: b.object } : {}) };
};
const actTask = (z: Zone, p: Progress): Task | undefined => {
  const s = p.story[z.story];
  if (s?.ending) { const q = actOf(quests, z.id, p, zones); return q && taskOf(q, p); }
  const step = beatNow(z.beats.length, s), b = z.beats[step];
  return { id: z.story, title: chapterTitle(z.story), zone: z.id, place: z.name, ...(b ? { next: b.objective } : {}), step, steps: z.beats.length, ...(b && !b.trail ? { object: b.object } : {}) };
};
const zoneOfTable = () => quests.find((q) => q.questId === TABLE.quest)?.zone;
/** 手札「任務」頁：跟著哪一件、主線、答應過的、可以接的、做完的，各自分開 */
export function boardOf(save: SaveData, here: string) {
  const { progress: p, player: { grade } } = save, route = journey(grade), side = quests.filter((q) => q.thread !== 'main' || late(q, p));
  const near = <T extends { zone: string }>(list: T[]) => [...list.filter((t) => t.zone === here), ...list.filter((t) => t.zone !== here)];
  const shut = shutOn(p), heading = shut ? undefined : nextStop(route, quests, p, grade), main = heading && actTask(heading, p), begun = (z: Zone) => (z.ward ? visited(z, p) : !!p.story[z.story]);
  const taken = near(side.filter((q) => stateOf(q, p) === 'taken').map((q) => taskOf(q, p))), following = trackedOf(quests, p)?.questId;
  // 只列去過的地方；還沒接的事不說內容，留給那個人自己開口
  const open = near(onOffer(quests, p).filter((q) => (q.thread !== 'main' || late(q, p)) && stateOf(q, p) === 'open' && (q.zone === here || begun(zoneById(q.zone)))).map((q) => taskOf(q, p)));
  return {
    /** 書闔上了，或整本讀完了：想回桌邊時才去 */
    table: shut || p.story[TABLE.quest]?.ending ? TABLE.quest : undefined, shut: !!shut,
    /** 旅伴不在身邊，先收著的委託有幾件 */
    resting: apart(p) ? side.filter((q) => { const s = p.story[q.questId]; return shelved(q, p) && s && !s.ending && (s.beat > 0 || s.at); }).length : null,
    now: taken.find((t) => t.id === following) ?? main, main, following, taken: taken.filter((t) => t.id !== following), open,
    /** 走到一半、不是下一站的主線 */
    halfway: route.filter((z) => z.id !== heading?.id && begun(z) && !(shut && z.id === zoneOfTable())).flatMap((z) => { const t = actTask(z, p); return t ? [t] : []; }),
  };
}

/** 城門外積了雪（季節到了，或故事說的），鎮上也是雪地，和大地圖同一份規則。走進來的那一刻決定，在鎮上時不換 */
function snowed(z: Zone, p: Progress): Zone {
  if (z.ground) return z;
  const story = pinsOf(p, quests, zones), [x, y] = gateOf(z);
  return snowCover(x, y, habitatElevation(x, y), snowTerm(sun.term ?? storyTerm(zones, p), story), lyingAt(story, x, y)) < .5 ? z : { ...z, ground: 'snow' };
}
/** 照這個進度走進去，那裡看起來是什麼樣子：地面和人物先照它備好 */
export const lookOf = (z: Zone, progress: SaveData['progress']) => { const map = snowed(remember(viewOf(z, progress), progress), progress); return { map, calmed: calmedIn(objectsOf(map), progress) }; };
