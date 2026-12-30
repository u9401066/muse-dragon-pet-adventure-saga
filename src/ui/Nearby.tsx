import { useRef } from 'react';
import { roadTrigger, type RoadTrigger } from './nature/observations.ts';
import { departure } from '../engine/quest.ts';
import { gentleName, gentleText } from '../../assets/gentle/display.ts';
/** 走路時底下的行動按鈕：腳邊有什麼就做什麼。鎮上看手邊的物件，大地圖上依序是住下來的失名者、路旁的東西、小站、城鎮、小路 */
import type { Zone } from '../content/schema.ts';
import { apart } from '../engine/company.ts';
import { choreAt, greeting } from '../engine/folk.ts';
import { arrival, TILE } from '../engine/map.ts';
import { MEND } from '../engine/mends.ts';
import { PLOT } from '../engine/plots.ts';
import { STONE } from '../engine/stones.ts';
import { dragonSpeaks } from '../engine/ponder.ts';
import { closedTo, nextTale } from '../engine/quest.ts';
import { reactionOf } from '../engine/react.ts';
import { surveyQuestion } from '../engine/survey.ts';
import { scriptAt } from '../engine/trigger.ts';
import type { SaveData } from '../save/types.ts';
import { settledIn, townOf } from './aims.ts';
import { sound } from './audio.ts';
import { foeById, folkAt, folkName, foundAt, kingdom, quests, talesAt, zoneById, zoneNamed, zones } from './content.ts';
import { home } from './flow.ts';
import { needPacks, roadPacks } from './packs.ts';
import { markObject, stampOf, stations, taleAt } from './realm.ts';
import { metNoOne } from './met.ts';
import type { Play } from './usePlay.ts';
import { attire, pressing, type Near } from './world/link.ts';
import { partNow } from './SkyDial.tsx';

const Act = ({ up, story, onClick, children }: { /** 疊在另一顆的上面 */ up?: boolean; /** 按下去會讀的故事；沒有就只是聊天或看看 */ story?: string | undefined; onClick: () => void; children: React.ReactNode }) =>
  <button type="button" ref={pressing} className={up ? 'act up' : 'act'} data-story={story} onClick={onClick}>{children}</button>;

/** 這次開著遊戲碰過幾下；不存檔 */
const pats = new Map<string, number>();
/** 這次開著遊戲和誰說過幾次話；招呼輪流說 */
const met = new Map<string, number>();
export const helloFrom = (zone: Zone, npc: string, p: SaveData['progress']): string | undefined => {
  if (!settledIn(zone, p)) return undefined;
  const key = `${zone.id}/${npc}`, turn = met.get(key) ?? 0; met.set(key, turn + 1);
  // 熟了以後說的話會提到小龍；還沒遇見牠以前，先用平常的招呼
  return greeting(folkAt(zone.id), npc, metNoOne(p) ? { helped: {} } : p, partNow(), turn);
};
/** 連碰三下，小龍會做的事。還沒遇見牠，或牠不在身邊，就什麼也不說 */
export const trick = (thrice: string | undefined, times: number, p: SaveData['progress']): string | undefined => (times === 3 && !metNoOne(p) && dragonSpeaks(p) ? thrice : undefined);
const lidded = (o: Near, zone: Zone, save: SaveData) => o.kind === 'chest' && !save.progress.opened.includes(`${zone.id}/${o.id}`);
const nameOf = (near: Near, zone: Zone, save: SaveData) =>
  near.kind === 'gate' ? near.to === 'kingdom' && departure(zone, save.progress, zones).locked ? '出城前還要做什麼？' : near.label
    : near.kind === 'npc' ? `和${folkName(near.name)}說話`
    : near.kind === 'foe' ? `靠近${gentleName(near.foe ?? near.id, near.name)}`
    : lidded(near, zone, save) ? near.buried ? '跟小龍一起挖' : '打開箱子' : `查看${gentleText(near.name)}`;

function InTown({ play, near, save }: { play: Play; near: Near; save: SaveData }) {
  const { shelf: { act }, notice: { tell, cheer }, walk: { world, zone }, trip, story: { resume }, show } = play;
  /** 這一下會讀哪個故事：寫在按鈕上，才分得出是新的一段，還是做完以後的閒聊 */
  const script = scriptAt(quests, zone, near.id, save.progress, zones), quest = quests.find((q) => q.questId === script);
  const story = script && (quest ? `${quest.thread === 'main' ? '主線' : '委託'}〈${quest.title}〉` : '主線') + (save.progress.story[script] ? '接著讀' : '');
  // 故事先說完，才輪到幫忙；自己按了才開始
  const chore = !script && settledIn(zone, save.progress) ? choreAt(folkAt(zone.id), near.id, save.progress) : undefined;
  const touch = () => {
    if (!play.events.available) return;
    if (near.kind === 'gate') {
      const next = near.to === 'zone' ? zoneById(near.zone!) : null;
      if (next && (next.ward || zone.ward)) return trip.enter(next, arrival(next, zone.id));
      if (next) {
        const back = trip.view(next).exits?.find((e) => e.to === zone.id && e.dir === 'north');
        return trip.enter(next, back ? [(back.at[0] + 0.5) * TILE, (back.at[1] + 1.5) * TILE] : null);
      }
      return near.to === 'kingdom' ? trip.goKingdom() : world!.zoneScene.pass(near);
    }
    const shut = lidded(near, zone, save);
    // 目標本身是箱子時，打開之後直接接著說故事
    if (shut) {
      if (near.buried) sound.play('dig');
      cheer(act({ type: 'open', zone: zone.id, object: near.id }).gains);
      world!.zoneScene.openChest(near.id);
    }
    const echo = !shut && reactionOf(near, zone.id, townOf(zone, save.progress)?.stage);
    if (echo) {
      world!.zoneScene.touch(near.id, echo.move); sound.play(echo.call);
      const key = `${zone.id}/${near.id}`; pats.set(key, (pats.get(key) ?? 0) + 1);
      const does = script ? undefined : trick(echo.thrice, pats.get(key)!, save.progress);
      if (does) tell(does);
    }
    if (script) return show(resume(script));
    if (near.id === PLOT) return show({ kind: 'plot' });
    if (near.id === MEND) return show({ kind: 'mend' });
    if (near.id === STONE) return show({ kind: 'stone' });
    if (near.kind === 'foe') return attire.resting ? tell('小龍還躺著，不能陪你喚名。先回晚梨村看看牠。') : show({ kind: 'ask', o: near });
    // 第一次仔細看，可能會發現小東西
    if (foundAt(zone.id, near.id) && !save.progress.opened.includes(`${zone.id}/${near.id}`))
      cheer(act({ type: 'open', zone: zone.id, object: near.id }).gains);
    // 看過了就讓旁邊的東西輪到。這個人有事要幫忙時不讓，免得那顆按鈕跟著不見
    if (!shut && !chore) world!.zoneScene.looked(near.id);
    if (!shut && (near.talk || near.left)) show({ kind: 'talk', o: near, line: 0, hello: near.kind === 'npc' ? helloFrom(zone, near.id, save.progress) : undefined });
  };
  return <>{chore && <Act up onClick={() => { if (play.events.available) show({ kind: 'chore', on: near.id }); }}>{chore.name}</Act>}
    <Act story={story} onClick={touch}>{nameOf(near, zone, save)}</Act></>;
}

/** 可重讀的牌子、當下尚有新結果的觀察，或做過的事留下的痕跡。 */
function Roadside({ offer, show }: { offer: Exclude<RoadTrigger, null | { kind: 'hidden' }>; show: Play['show'] }) {
  if (offer.kind === 'read') return <Act onClick={() => { sound.play('page'); show({ kind: 'wayside', id: offer.id }); }}>{offer.label}</Act>;
  const t = offer.trace;
  return <Act onClick={() => { sound.play('page'); show({ kind: 'talk', o: markObject(t), line: 0 }); }}>
    {t.kind === 'npc' ? `和${t.name}說話` : `看看${t.name}`}</Act>;
}

/** 小站和岔路共用同一趟載入。離開原處或另開一頁時，同時撤下重試和還沒到的回覆。 */
function readRoad(play: Play, region: string, id: string, reread = false) {
  const signal = play.events.road(), { book } = play.shelf, owner = book.current;
  if (!signal || !owner) return;
  play.notice.ready(() => needPacks(roadPacks(region)), () => {
    if (owner !== book.current) return;
    const page = reread ? { kind: 'again', script: id } as const : play.story.resume(id);
    if (!page) return;
    play.trip.mark();
    play.show(page);
  }, undefined, signal);
}

/** 小站：有故事先聽故事，沒有就蓋木章、休息 */
function AtCamp({ play, camp, save }: { play: Play; camp: (typeof stations)[number]; save: SaveData }) {
  const { shelf: { act, book }, notice: { tell }, trip, story: { heard } } = play;
  const resting = useRef<AbortSignal | null>(null);
  const tale = heard !== camp.name ? nextTale(talesAt(camp.id), save.progress) : null;
  if (tale) return <Act onClick={() => readRoad(play, camp.region, tale.id)}>
    {save.progress.story[tale.id]?.at ? '接著往下看' : '過去看看'}</Act>;
  const got = save.progress.flags.includes(stampOf(camp.id));
  const rest = () => {
    if (!book.current || resting.current && !resting.current.aborted) return;
    const signal = play.events.road();
    if (!signal) return;
    resting.current = signal;
    const all = stations.filter((s) => s.region === camp.region);
    trip.mark(); if (!got) act({ type: 'flag', flag: stampOf(camp.id) }); act({ type: 'tick' });
    const owner = book.current;
    void owner.saveNow().then(ok => {
      if (resting.current === signal) resting.current = null;
      if (!signal.aborted && owner === book.current && got && ok) tell(`在${camp.name}休息了一下，進度存好了`);
    });
    const count = all.filter((s) => book.current!.save.progress.flags.includes(stampOf(s.id))).length;
    if (!got) tell(`手札上多了${camp.name}的木章。這一帶已經收了 ${count} 枚，一共 ${all.length} 枚`);
  };
  return <Act onClick={rest}>{got ? '休息一下' : '蓋木章'}</Act>;
}

function OnRoad({ play, save, offer }: { play: Play; save: SaveData; offer: RoadTrigger }) {
  const { walk, trip, battle } = play, { guiding, place, beside, chasing, friend } = walk;
  const show: Play['show'] = page => { if (play.events.available) play.show(page); };
  const camp = place && stations.find((s) => s.name === place.name), here = zoneNamed(place?.name);
  // 沿路走時也能主動停下來看。經過城門與小站時，入口優先。
  const readable = offer && offer.kind !== 'hidden';
  // 半格外先觀察。進入故事範圍後仍沿用故事的開放條件，不能用觀察跳過任務。
  const glimpse = readable && offer.id.startsWith('glimpse-');
  const tale = (!readable || glimpse) && !place && !guiding && !chasing && beside ? taleAt(beside) : undefined, told = tale && save.progress.story[tale.id];
  // 旅伴不在身邊的時候，還沒讀完的路邊故事先不開口
  const hush = !told?.ending && apart(save.progress);
  return <>
    {friend && !chasing && <Act up onClick={() => { if (play.events.available) { trip.mark(); battle.befriend(friend); } }}>和{gentleName(friend, foeById(friend).friend)}練習</Act>}
    {readable && (!tale || hush) && <Roadside offer={offer} show={show} />}
    {camp && <AtCamp play={play} camp={camp} save={save} />}
    {place && !camp && (here
      ? closedTo(here, save.progress)
        ? <Act onClick={() => show({ kind: 'closed', zone: here })}>看看路口的木牌</Act>
        : <Act onClick={() => { if (play.events.available) trip.enter(here); }}>走進{place.name}</Act>
      : <Act onClick={() => show({ kind: 'survey', place: place.name, picked: [], q: surveyQuestion(kingdom, home, place, save.player.grade, Math.random) })}>
          {save.progress.surveyed.includes(place.name) ? '再量一次' : `測繪${place.name}`}</Act>)}
    {tale && !hush && <Act onClick={() => readRoad(play, kingdom.regions[beside!.region]!.id, tale.id, !!told?.ending)}>
      {told?.ending ? '再讀一次' : told?.at ? '接著往下看' : '過去看看'}</Act>}
  </>;
}

/** 底下有行動按鈕：旅伴先不說話，免得把字遮住 */
export const handy = ({ where, near, guiding, place, beside, wayside, chasing, friend }: Pick<Play['walk'], 'where' | 'near' | 'guiding' | 'place' | 'beside' | 'wayside' | 'chasing' | 'friend'>, offer?: RoadTrigger): boolean =>
  where === 'kingdom' ? !!(place || beside || (offer === undefined ? wayside : offer && offer.kind !== 'hidden') || chasing || friend) : !!near && !guiding;

export function Nearby({ play, save, offer = roadTrigger(play.walk, save) }: { play: Play; save: SaveData; offer?: RoadTrigger }) {
  const { where, near, guiding } = play.walk;
  if (where === 'kingdom') return <OnRoad offer={offer} play={play} save={save} />;
  return !guiding && near && <InTown play={play} near={near} save={save} />;
}
