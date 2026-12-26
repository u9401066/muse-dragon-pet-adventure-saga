/** 遊戲主畫面：書封 → 大地圖 → 各地區。進度由 src/save 結算與保存 */
import { watchMedia } from '../../assets/runtime/monitor.ts';
import { sun } from '../../assets/map/daylight/sun.ts';
import { sceneryKeys } from '../../assets/map/millstone/scenery.ts';
import { Challenge } from '../../assets/battle/encounters/Challenge.tsx';
import { type Encounter, RoadWatch } from '../../assets/battle/encounters/road.ts';
import { QuestBanner, SaveMark } from '../../assets/ui/kit.tsx';
import { RoadEncounter } from '../../assets/battle/encounters/RoadEncounter.tsx';
import { REGALIA } from '../engine/regalia.ts';
import { useEffect, useRef, useState } from 'react';
import type { Question, Zone, ZoneObject } from '../content/schema.ts';
import { absent } from '../engine/company.ts';
import { isTooHard } from '../engine/foe.ts';
import { nextStage, levelOf } from '../engine/growth.ts';
import { beenAway } from '../engine/chart.ts';
import { bearing, objectsOf, TILE } from '../engine/map.ts';
import { signature, travellers } from '../../assets/map/party/appearance.ts';
import { suitOf, wornItems } from './battle-art.ts';
import { retell } from '../engine/retell.ts';
import { hasAgain, marksOf } from '../engine/paths.ts';
import { TABLE, tableAt } from '../engine/closing.ts';
import { BREATH } from '../engine/breath.ts';
import { KIND_SUBJECT } from '../engine/foe.ts';
import { levelAt } from '../engine/reach.ts';
import { changedTalk, has, nextTale, onOffer, questAt, closedTo, nextStop } from '../engine/quest.ts';
import { surveyQuestion } from '../engine/survey.ts';
import { taipeiDate, type Gains } from '../save/actions.ts';
import { type Backend } from '../save/book.ts';
import { defaultSave } from '../save/types.ts';
import { grow, aimsOf, completedOf, freshIn, sawFlags, townOf, viewOf, wayTo } from './aims.ts';
import { Arrive } from './Arrive.tsx';
import { PEOPLE } from './art.ts';
import { sound } from './audio.ts';
import { Bag } from './Bag.tsx';
import { Campfire } from './Campfire.tsx';
import { BattlePanel } from './BattlePanel.tsx';
import { heartOf, missedIn, zoneById, talesAt, content, foeById, foundAt, hardQuestions, heartQuestions, foes, homeZone, heardIn, journey, kingdom, places, quests, scriptOf, traceFiles, zoneNamed, FAR, mistOf, zones } from './content.ts';
import { crestOf } from '../engine/crest.ts';
import { DeskContext, type Desk } from './desk.ts';
import { Dictation } from './Dictation.tsx';
import { journeyHome } from '../../assets/items/checks/consumables.ts';
import { against, gainText, gateOf, home, rite, rival, START, stopOf, type Overlay } from './flow.ts';
import { Forge } from './Forge.tsx';
import { Hearts } from './Hearts.tsx';
import { echoes, remember } from '../../assets/map/memory/echoes.ts';
import { canLearn } from '../engine/skilltree.ts';
import { SkillTree } from './SkillTree.tsx';
import { BUILD, VERSION } from './version.ts';
import { Dock, type DockKey } from './Dock.tsx';
import { Journal, Missed } from './Journal.tsx';
import { Lineage } from './Lineage.tsx';
import { Practice } from './Practice.tsx';
import { Evolve, Nest } from './Nest.tsx';
import { Choices } from './Quiz.tsx';
import { calling, panelOf, PANELS, type PanelId, type Tab, tabsOf } from './panels.ts';
import { Overheard } from './Overheard.tsx';
import { PartEnd } from './PartEnd.tsx';
import { RealmMap } from './RealmMap.tsx';
import { Recap } from './Recap.tsx';
import { Record } from './Record.tsx';
import { Leaf, Ribbon } from './Ribbon.tsx';
import { Broken } from './Safe.tsx';
import { Report } from './Report.tsx';
import { Settings } from './Settings.tsx';
import { Shop } from './Shop.tsx';
import { aheadOf } from './ahead.ts';
import { bankOf, needPacks, roadPacks, savePacks, zonePacks } from './packs.ts';
import { Retelling } from './Retelling.tsx';
import { lookedAt, markObject, marksIn, placeOf, realm, roadsAt, roadTraces, stampOf, stations, taleAt, talesIn, waysides } from './realm.ts';
import { aloneIn, Companions, Guide } from './Guide.tsx';
import { Status } from './Status.tsx';
import { Stick } from './Stick.tsx';
import { Bubble, StoryPanel } from './StoryPanel.tsx';
import { Title, type Slot } from './Title.tsx';
import { MiniMap, TownMap } from './TownMap.tsx';
import { perksIn, teamFor, useBattle } from './useBattle.ts';
import { useShelf } from './useShelf.ts';
import { Speech, voice } from './voice.ts';
import { Lookout } from './Wayside.tsx';
import { World } from './world/index.ts';
import { WAYSIDE } from './art-list.ts';
import { landArt, type Mark } from './world/country.ts';
import type { Art } from './world/land.ts';
import { attire, boots, hold, on, type Near, type PlaceMark, type SpotMark, type Travel } from './world/link.ts';
import { bodyOf, settle } from './world/props.ts';
import { artOf } from '../engine/trace.ts';
import { forgottenIn, memory } from './knight.ts';

const WALLED: Record<string, string> = { '^': '山壁太陡，翻不過去。沿著大道找路口吧。', '~': '前面是水，走不過去。找一座橋，或到三燈港沿著航線走。', '?': '前面白茫茫的，什麼也沒有。幼龍咬住你的衣角，不讓你再往前。' };
const regionName = (id: string | undefined) => kingdom.regions.find((r) => r.id === id)?.name;
/** 走到旁邊會停下來的地方：城鎮、村子與小站 */
const TOWNS: PlaceMark[] = [...places, ...realm().stations.map((s) => ({ name: s.name, at: s.at, grade: s.grade, isle: s.isle }))];
/** 大道旁的觀察牌：圖擺在路外，走在路上就讀得到 */
const views: Mark[] = waysides.map((w) => ({ id: w.id, at: w.at, view: { url: WAYSIDE[w.id]!, at: w.art, tall: w.tall } }));
const SAVING = { saving: '存檔中…', failed: '還沒存好，會自動再試', conflict: '別臺裝置有新的進度' } as const;
const degree = (v: number) => { const m = Math.round(Math.abs(v) * 60); return `${Math.floor(m / 60)}°${String(m % 60).padStart(2, '0')}′`; };

/** backend：由外層提供存檔位置（Muse space）；沒有就自動選帳號或瀏覽器 */
export function App({ backend: given }: { backend?: Backend | undefined }) {
  const stage = useRef<HTMLDivElement>(null);
  const [world, setWorld] = useState<World | null>(null);
  const [failed, setFailed] = useState(false), [lost, setLost] = useState(false);
  const [where, setWhere] = useState<'title' | 'kingdom' | 'zone'>('title');
  /** 目前（或最近一次）走進的地區 */
  const [zone, setZone] = useState<Zone>(zones[0]!);
  const shelf = useShelf(given), { book, save, act, refresh } = shelf;
  const [overlay, setOverlay] = useState<Overlay | null>(null);
  const [guiding, setGuiding] = useState(false);
  const [near, setNear] = useState<Near | null>(null);
  const [place, setPlace] = useState<PlaceMark | null>(null);
  const [heard, setHeard] = useState<string | null>(null);
  const [travel, setTravel] = useState<Travel | null>(null);
  const [fps, setFps] = useState(0);
  /** 回城物品只允許從原本打開的行囊扣除。 */
  const openBag = useRef(overlay);
  openBag.current = overlay;
  /** 正在下載的內容；失敗時留下重試的動作 */
  const [wait, setWait] = useState<{ retry: (() => void) | null } | null>(null);
  const [toast, setToast] = useState<{ text: string; id: number; /** 任務的蠟封橫幅 */ quest?: 'accepted' | 'progress' | 'completed' | undefined } | null>(null);
  const tell = (text: string, quest?: 'accepted' | 'progress' | 'completed') => setToast((t) => ({ text, quest, id: (t?.id ?? 0) + 1 }));
  const at = useRef<[number, number]>(START);
  const road = useRef<RoadWatch | null>(null);
  const walked = useRef<[number, number][]>([]);
  /** 目前這個地區走過的格子 */
  const explored = useRef<[number, number][]>([]);
  /** 在城鎮地圖上點的地方：地圖收起來就帶路過去 */
  const errand = useRef<string | null>(null);
  /** 王國的地面與樹石；第一次走出城時下載 */
  const land = useRef<Art | null>(null);
  /** 腳邊的路邊故事 */
  const [beside, setBeside] = useState<SpotMark | null>(null);
  const [wayside, setWayside] = useState<string | null>(null);
  /** 路旁冒出來的影子，要按了才會開始喚名 */
  const [shadow, setShadow] = useState<Encounter | null>(null), shadowAt = useRef<readonly [number, number] | null>(null);
  /** 在全圖上點的地方：地圖收起來就沿路走過去 */
  const bound = useRef<readonly [number, number] | null>(null);
  useEffect(() => watchMedia(fps), [fps]);
  /** 大地圖上走得到的城鎮與小站；白霧退了會多幾座 */
  const stops = useRef<PlaceMark[]>(TOWNS);
  const spot = useRef<'title' | 'kingdom' | 'zone'>('title');
  spot.current = where;
  const inside = useRef(zone);
  inside.current = zone;

  useEffect(() => {
    let alive = true;
    World.boot(stage.current!).then((w) => { if (alive) setWorld(w); }, (e: unknown) => { console.error('世界啟動失敗', e); setFailed(true); });
    const off = [on('guiding', setGuiding), on('near', setNear), on('place', setPlace), on('spot', setBeside), on('mark', setWayside), on('lost', () => { void book.current?.flush(); setLost(true); }), on('fps', (f) => setFps(Math.round(f))), on('step', (g) => sound.play(`step-${g}`)), on('toll', (v) => sound.play('bell', 0, v)),
      on('hint', (text) => tell(text)),
      on('blocked', (g) => tell(WALLED[g] ?? WALLED['^']!)),
      on('travel', (t) => {
        setTravel(t); at.current = t.at;
        if (spot.current === 'kingdom' && !hold.on && !document.hidden && book.current?.save.settings.encounters && !attire.resting) {
          const encounter = road.current?.advance(t.at, realm().ground(...t.at), stops.current, book.current.save, foes, performance.now());
          // 只在路旁冒出按鈕，不打斷走路；不理牠，再走一小段就不見了
          if (encounter) { shadowAt.current = t.at; setShadow(encounter); tell(encounter.lead); }
          else if (shadowAt.current && Math.hypot(t.at[0] - shadowAt.current[0], t.at[1] - shadowAt.current[1]) > 16) { shadowAt.current = null; setShadow(null); }
        }
        const last = walked.current.at(-1);
        if (last && Math.hypot(last[0] - t.at[0], last[1] - t.at[1]) <= 12) return;
        if (!walked.current.some((p) => Math.hypot(p[0] - t.at[0], p[1] - t.at[1]) < 9)) walked.current.push([Math.round(t.at[0]), Math.round(t.at[1])]);
      })];
    return () => { alive = false; off.forEach((f) => f()); };
  }, []);
  useEffect(() => { hold.on = overlay !== null || wait !== null || where === 'title'; }, [overlay, wait, where]);

  const cheer = (g: Gains) => { const text = gainText(g); if (text) tell(text); };
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 2600); return () => clearTimeout(t); }, [toast]);

  /** 走動時每 6 秒記一次位置；離開頁面時立刻寫入 */
  const mark = () => {
    const b = book.current;
    if (!b || spot.current === 'title') return;
    const now = spot.current === 'zone' ? world!.zoneScene.where : at.current.map((n) => Math.round(n * 10) / 10) as [number, number], old = b.save.player.mapPos;
    const id = spot.current === 'zone' ? inside.current.id : 'kingdom';
    if (old?.zone === id && Math.hypot(old.at[0] - now[0], old.at[1] - now[1]) < (spot.current === 'zone' ? 4 : 0.5)) return;
    b.act({ type: 'move', zone: id, at: now, walked: [...walked.current], ...(id === 'kingdom' ? { road: roadsAt(now, b.save.progress.roads) ?? undefined } : { explored: [...explored.current] }) });
  };
  const marker = useRef(mark);
  marker.current = mark;
  useEffect(() => {
    const t = setInterval(() => { if (!document.hidden) marker.current(); }, 6000);
    const leave = () => { if (document.hidden) { marker.current(); void book.current?.flush(); } };
    // 手機直接滑掉分頁時，有的瀏覽器只送 pagehide
    const gone = () => { marker.current(); void book.current?.flush(); };
    document.addEventListener('visibilitychange', leave); window.addEventListener('pagehide', gone);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', leave); window.removeEventListener('pagehide', gone); };
  }, []);

  const big = () => (book.current!.save.dragon.stage === 'hatchling' ? 1 : 1.4);
  /** 剛開始的早晨：還沒有遇見幼龍和希爾薇，也還不能出城 */
  /** 尾聲：一百年後的院子，身後沒有人跟著 */
  const later = (z: Zone) => { const s = book.current?.save.progress.story; return z.id === 'tower-square' && !!s?.['m7-last-shift']?.ending && !s['m7-pick-up-the-pen']?.ending; };
  const early = (z: Zone) => !!z.home && !book.current?.save.progress.story[z.story]?.ending;
  const goKingdom = () => {
    if (spot.current === 'zone' && early(inside.current)) { tell('先去長明塔下看看吧。那個聲音，好像在等你。'); return; }
    if (!land.current) return ready(async () => { land.current = await outside(); }, goKingdom);
    if (spot.current === 'zone') marker.current();
    road.current?.arrive(at.current);
    const step = mistOf(book.current!.save.progress);
    stops.current = [...TOWNS, ...FAR.filter((f) => f.step <= step)];
    world!.kingdom({ realm: realm().retreat(step), art: land.current, at: at.current, walked: walked.current, places: stops.current, tales: () => talesIn(book.current!.save.progress), marks: [...marksIn(book.current!.save.progress).map((t) => ({ id: t.id, at: t.at, sprite: bodyOf(markObject(t)) })), ...views], big: big() });
    setNear(null); setBeside(null); setWayside(null); setShadow(null); setPlace(null); setOverlay(null); setWhere('kingdom');
  };
  const view = (z: Zone) => remember(viewOf(z, book.current!.save.progress), book.current!.save.progress), completed = () => completedOf(book.current!.save.progress);
  const looks = (z: Zone) => objectsOf(view(z)).map((e) => `${e.id}${e.sprite}${e.at}${e.left?.map((t) => t.id) ?? ''}`).join() + '/' + completed().join();
  const shown = useRef('');
  /** 劇情走完一段後，把新出現或消失的東西換上 */
  const redress = () => { const now = looks(inside.current); if (spot.current === 'zone' && now !== shown.current) { shown.current = now; const v = view(inside.current); world!.zoneScene.refresh(v, completed(), freshIn(v, book.current!.save.progress)); } };
  const goZone = (z: Zone, from: [number, number] | null = null) => {
    const { progress, player } = book.current!.save, solved = !!progress.story[z.story]?.ending;
    const calmed = objectsOf(view(z)).flatMap((o) => (o.foe && progress.restored.includes(o.foe) ? [o.id] : []));
    const opened = objectsOf(view(z)).flatMap((o) => (progress.opened.includes(`${z.id}/${o.id}`) ? [o.id] : []));
    shown.current = looks(z);
    world!.zone({ zone: view(z), explored: progress.explored[z.id] ?? [], completed: completed(), fresh: freshIn(view(z), progress), foes, childGrade: player.grade, restored: solved || !!z.home, alone: early(z) || later(z), calmed, opened, at: from, big: big() });
    explored.current = [...progress.explored[z.id] ?? []];
    inside.current = z; setZone(z); setPlace(null); setOverlay(null); setWhere('zone');
  };
  /** 先備好內容與圖再繼續。很快就好的時候不閃出等待畫面 */
  const ready = (job: () => Promise<unknown>, then: () => void) => {
    const slow = setTimeout(() => setWait({ retry: null }), 180);
    void job().then(() => { clearTimeout(slow); setWait(null); then(); }, (e: unknown) => { clearTimeout(slow); console.error('內容下載失敗', e); setWait({ retry: () => { setWait({ retry: null }); ready(job, then); } }); });
  };
  const homeNearby = where === 'zone' ? !!zone.home : place?.name === home.name || Math.hypot(at.current[0] - START[0], at.current[1] - START[1]) < .5;
  const returnHome = (item: string) => {
    const current = book.current;
    journeyHome(
      () => !!current && current === book.current && !homeNearby && overlay?.kind === 'bag' && overlay === openBag.current,
      arrive => land.current ? arrive() : ready(async () => { land.current = await outside(); }, arrive),
      () => { marker.current(); return !act({ type: 'use', item }).refused; },
      () => {
        openBag.current = null;
        bound.current = null;
        at.current = [...START];
        spot.current = 'kingdom';
        goKingdom();
        marker.current();
        void current!.flush();
      },
    );
  };
  const spritesOf = (z: Zone) => [...sceneryKeys(z.id), ...(z.ground ? [`ground-${z.ground}`] : []), ...[...objectsOf(z).flatMap((o) => [o, grow(o)]), ...quests.filter((q) => q.zone === z.id).flatMap((q) => q.adds ?? [])].map((o) => bodyOf(o)), ...(traceFiles.find((t) => t.zone === z.id)?.traces ?? []).flatMap((t) => (t.sprite ? [settle(artOf(t))] : []))];
  /** 走上大地圖以前：地面樹石，還有走在路上的三個夥伴 */
  const outside = async () => { const [art] = await Promise.all([landArt(), world!.prepare([])]); return art; };
  const fetchZone = async (z: Zone) => { await needPacks(zonePacks(z.id)); await world!.prepare(spritesOf(z)); void aheadOf(z.id); };
  const enter = (z: Zone, from: [number, number] | null = null) => ready(() => fetchZone(z), () => goZone(z, from));
  /** 搭驛馬到去過的地方 */
  const ride = (z: Zone) => {
    marker.current();
    at.current = gateOf(z);
    road.current?.arrive(at.current);
    ready(() => fetchZone(z), () => { goZone(z); tell(`驛馬把你們送到了${z.name}`); });
  };
  const open = (slot: number, data: Extract<Slot, { save: unknown }>['save'], begin = false) => {
    shelf.open(slot, data);
    road.current = new RoadWatch();
    sun.open(data.settings.reducedMotion);
    walked.current = data.progress.walked.map((p) => [...p]);
    const pos = data.player.mapPos, road0 = placeOf(pos), stay = zones.find((z) => z.id === pos?.zone);
    if (pos?.zone === 'kingdom') at.current = pos.at;
    else if (road0) at.current = road0; // 舊版停在長路上的存檔
    else if (stay) at.current = gateOf(stay);
    else at.current = START;
    if (begin) act({ type: 'time', mode: data.settings.time }); else cheer(act({ type: 'tick' }).gains);
    if (sound.chosen !== null && sound.chosen !== data.settings.sound) act({ type: 'sound', on: sound.chosen });
    if (pos && stay) goZone(stay, pos.at);
    else if (begin) { goZone(homeZone); setOverlay(resume(homeZone.story)); }
    else goKingdom();
    if (!begin && beenAway(data.sync.updatedAt, new Date()) && Object.values(data.progress.story).some((s) => s.ending)) setOverlay({ kind: 'recap' });
  };
  const openBook = (slot: number, data: Parameters<typeof open>[1], fresh = false) => ready(async () => {
    await needPacks(savePacks(data));
    const z = fresh ? homeZone : zones.find((e) => e.id === data.player.mapPos?.zone);
    if (fresh) await needPacks(zonePacks(homeZone.id));
    if (z) await world!.prepare(spritesOf(z));
    else land.current = await outside();
  }, () => open(slot, data, fresh));
  /** 所有人都從第一卷讀起；題目的深淺另外照各科程度 */
  const begin = (slot: number) => openBook(slot, defaultSave(), true);
  /** 翻到下一卷：先把那一份題庫與書庫拿來，慢了也不擋故事 */
  const regrade = (g: 3 | 4 | 5 | 6 | 7) => { act({ type: 'grade', grade: g }); void needPacks([bankOf(g)]).then(shelf.refresh, (e: unknown) => console.warn('題庫稍後再下載', e)); };
  const backToTitle = () => { shelf.close(); setOverlay(null); setWhere('title'); };

  const aims = save ? aimsOf(save, zone) : null, { goal, aim, guide, heading, following } = aims ?? {}, restored = !!aims?.restored, pins = aims?.pins ?? [], trail = aims?.trail ?? null, onward = aims?.onward ?? '';
  useEffect(() => { if (world && where === 'zone') world.zoneScene.point(pins); }, [world, where, zone, JSON.stringify(pins)]);
  useEffect(() => { if (world && where === 'zone') world.zoneScene.follow(trail); }, [world, where, zone, trail]);
  /** again：走完以後再走的那一次，和現在的結果分開記 */
  const stand = (id: string, again?: true) => { const s = book.current!.save.progress.story[id]; return (again ? s?.again : s) ?? { beat: 0, at: null }; };
  const keep = (id: string, next: string | null, beat?: number, turns?: readonly string[], again?: true) => act({ type: 'story', chapter: id, beat: beat ?? stand(id, again).beat, at: next, turns, again });
  /** 從上次停下的地方接著走這份劇本的目前一段 */
  const resume = (id: string, at?: string, again?: true): Overlay | null => { const s = stand(id, again), b = scriptOf(id).beats[s.beat]; return b ? { kind: 'story', script: id, at: at ?? s.at ?? b.at, until: b.until, again } : null; };
  /** 從手札再走一次：一段接一段讀下去，不必走回原來的地方 */
  const rerun = (id: string) => ready(() => needPacks(zonePacks(quests.find((q) => q.questId === id)!.zone)), () => { if (!book.current!.save.progress.story[id]?.again) keep(id, null, 0, [], true); setOverlay(resume(id, undefined, true)); });

  const battle = useBattle({ world, stage, book, zone, at, road, act, tell, mark: () => marker.current(), show: setOverlay, goZone, fetchZone, ready, stand, resume }), { fight } = battle;
  const touch = () => {
    if (!near) return;
    if (near.kind === 'gate') {
      const next = near.to === 'zone' ? zoneById(near.zone!) : null;
      if (next) { const back = view(next).exits?.find((e) => e.to === zone.id && e.dir === 'north'); return enter(next, back ? [(back.at[0] + 0.5) * TILE, (back.at[1] + 1.5) * TILE] : null); }
      return near.to === 'kingdom' ? goKingdom() : world!.zoneScene.pass(near);
    }
    const shut = near.kind === 'chest' && !save!.progress.opened.includes(`${zone.id}/${near.id}`);
    // 目標本身是箱子時，打開之後直接接著說故事
    if (shut) {
      if (near.buried) sound.play('dig');
      cheer(act({ type: 'open', zone: zone.id, object: near.id }).gains);
      world!.zoneScene.openChest(near.id);
    }
    if (goal && near.id === goal.object) return setOverlay(resume(zone.story));
    const task = questAt(onOffer(quests, save!.progress), zone.id, near.id, save!.progress);
    if (task) return setOverlay(resume(task.questId));
    if (near.kind === 'foe') return attire.resting ? tell('小龍還躺著，不能陪你喚名。先回晚梨村看看牠。') : setOverlay({ kind: 'ask', o: near });
    // 第一次仔細看，可能會發現小東西
    if (foundAt(zone.id, near.id) && !save!.progress.opened.includes(`${zone.id}/${near.id}`)) cheer(act({ type: 'open', zone: zone.id, object: near.id }).gains);
    if (!shut && (near.talk || near.left)) setOverlay({ kind: 'talk', o: near, line: 0 });
  };

  /** 故事解開之後，鎮民會說不同的話 */
  const words = (e: ZoneObject) => (e.changed && e.talk) || (save && changedTalk(quests, zone.id, e.id, save.progress)) || (restored && e.later) || e.talk || [];
  useEffect(() => () => world?.zoneScene.stopWalk(), [world, where, guide, overlay]);
  const free = overlay === null && where !== 'title';
  /** 沿著大道自動走過去；搖桿一推就停 */
  const walkTo = (to: readonly [number, number]) => { if (!world!.kingdomScene.walkTo(to)) tell('這裡沒有路通往那邊'); };
  useEffect(() => { const to = bound.current; if (free && to && where === 'kingdom') { bound.current = null; walkTo(to); } }, [free, where]);
  useEffect(() => { const id = errand.current; if (free && id) { errand.current = null; world!.zoneScene.guideTo(id, true); } }, [free]);
  const desk: Desk = { size: save?.settings.text ?? 'medium', resize: (size) => act({ type: 'text', size }), pace: save?.settings.pace ?? 'line', repace: (pace) => act({ type: 'pace', pace }), name: save?.player.name ?? '', sign: (name, first) => act({ type: 'sign', name, ...(first && { first }) }), dragon: save?.dragon.name ?? '', figure: save?.dragon, callDragon: (name) => act({ type: 'callDragon', name }), markOf: (key) => book.current!.save.progress.marks[key], mark: (key, mark) => act({ type: 'bookmark', key, mark }) };
  const unread = aims?.unread, turnPage = aims?.turn;
  // 一卷讀完，翻到下一卷：對手和文章都跟著難一點。設定裡隨時改得回來
  useEffect(() => { if (free && !unread && turnPage) regrade(turnPage as 3 | 4 | 5 | 6 | 7); }, [free, unread, turnPage]);
  useEffect(() => { if (free && unread) { setToast(null); setOverlay({ kind: 'part', part: unread }); } }, [free, unread]);
  const way = travel ? bearing(kingdom.geo, travel.at, stopOf(heading ?? zones[0]!).at) : null;
  const here = zoneNamed(place?.name), camp = place && stations.find((s) => s.name === place.name), campTale = camp && save && heard !== camp.name ? nextTale(talesAt(camp.id), save.progress) : null;
  // 剛聽完一則，先離開這一站，下次再來才會遇到回訪的故事
  useEffect(() => { if (heard && place?.name !== heard) setHeard(null); }, [heard, place?.name]);
  const reading = overlay?.kind === 'story' && scriptOf(overlay.script).nodes[stand(overlay.script, overlay.again).at ?? overlay.at]?.type === 'passage';
  const tune = overlay?.kind === 'battle' || overlay?.kind === 'road' ? 'battle' : reading || overlay?.kind === 'dictation' || (overlay?.kind === 'panel' && overlay.tab === 'nest') || overlay?.kind === 'shop' ? 'quiet' : where === 'zone' ? 'town' : 'road';
  useEffect(() => sound.music(tune), [tune]);
  const o = overlay, grade = save?.player.grade ?? 3;
  // 先走完原有任務與對話，讀完新增的最後一句才留下足跡。
  const echo = o?.kind === 'talk' && save ? echoes(zone, save.progress).find(e => !e.read && e.object === o.o.id) : undefined;
  const lines = o?.kind === 'talk' ? [...words(o.o), ...(o.o.left ?? []).flatMap((t) => t.talk ?? []), ...(echo ? [echo.text] : [])] : [];
  const foe = o?.kind === 'ask' ? foeById(o.o.foe!) : null;
  /** 底部列要提醒的事 */
  const heed = save && { sylvie: !absent('sylvie', save.progress) && canLearn(save, 'sylvie'), dragon: canLearn(save, 'dragon'), hungry: save.dragon.needs.hunger < 30, grow: !!nextStage(save)?.ready };
  const scene = { alone: !save || aloneIn(save), early: where === 'zone' && early(zone), town: where === 'zone' };
  const learn = !!heed && (heed.sylvie || (!scene.alone && heed.dragon)), care = !!heed && !scene.alone && !scene.early && (heed.hungry || heed.grow), missed = save ? missedIn(save.progress.wrongBook).length : 0;
  /** 打開面板的一頁。面板開著時也用它換頁 */
  const turn = (tab: Tab, say?: string) => {
    if (tab === 'nest') act({ type: 'tick' }); else if (panelOf(tab) === 'atlas') marker.current();
    setOverlay({ kind: 'panel', tab, ...(say ? { say } : {}) });
  };
  /** 底部列：開著的再點一次就闔上 */
  const openPanel = (id: PanelId) => { if (o?.kind === 'panel' && panelOf(o.tab) === id) return setOverlay(null); turn(id === 'mates' ? calling({ learn, care }) : id === 'atlas' ? (scene.town ? 'town' : 'map') : PANELS[id].tabs[0][0]); };
  const press = (key: DockKey) => { if (key === 'leave') goKingdom(); else if (key !== 'bag') openPanel(key); else setOverlay(o?.kind === 'bag' ? null : { kind: 'bag' }); };
  const TIP = 'tip-walk';
  const panel = o?.kind === 'panel' ? panelOf(o.tab) : null;
  const head = o?.kind === 'panel' && panel && <Ribbon name={PANELS[panel].name} tabs={tabsOf(panel, scene)} tab={o.tab} marks={{ skills: learn, nest: care, drill: missed }} onTab={turn} onClose={() => setOverlay(null)} />;
  const dress = save && where !== 'title' ? { stage: save.dragon.stage, look: save.dragon.look, gear: save.equipment } : null;
  useEffect(() => {
    void travellers.change(dress);
  }, [dress && signature(dress)]);
  useEffect(() => () => { void travellers.change(null); }, []);
  const perks = save && perksIn(save);
  /** 希爾薇在路上穿的行裝，跟戰鬥裡同一套 */
  const suit = save ? suitOf(wornItems(save.equipment)) : 'sylvie';
  const away = !!save && absent('sylvie', save.progress);
  useEffect(() => { void world?.dress(suit); }, [world, suit]);
  attire.away = away; memory.away = away; memory.gone = !!save && forgottenIn(save.progress); attire.resting = !!save && absent('dragon', save.progress);
  boots.pace = perks?.pace ?? 0; boots.sight = perks?.sight ?? 0;
  /** 大地圖上的下一步 */
  const route = aims ? wayTo(aims, way?.dir) : undefined;

  return (<DeskContext.Provider value={desk}>
    <main className="phone" data-text={desk.size} onClick={(e) => { sound.unlock(); const b = (e.target as Element).closest('button, label, .novel .tap'); if (b) sound.play(b.matches('.bubble, .book .go, .letter .go, .tap') ? 'page' : 'tap'); }}>
      <div ref={stage} className="stage" />
      {where === 'title' && <Title slots={shelf.slots} where={shelf.backend?.where ?? 'none'} ready={!!world} failed={failed} error={shelf.error}
        onOpen={(i) => { const s = shelf.slots![i]; if (s && 'save' in s) openBook(i, s.save); }} onNew={begin} onPractice={() => setOverlay({ kind: 'practice' })} onRetry={shelf.list}
        onRemove={shelf.remove} />}

      {free && (
        <header className="hud">
          <div className="objective">
            <button type="button" className="aim" aria-label="打開任務" onClick={() => turn('tasks')}><span>{where === 'zone'
              ? <>{aims?.about && <i className={aims.about.side ? 'tag side' : 'tag'}>{aims.about.side ? '委託' : '主線'}</i>}{aim?.objective ?? onward}</>
              : <>{route ?? (aims?.ended ? `第${aims.ended.id === 'one' ? '一' : '二'}部走完了，後面的故事還在寫` : '這一帶的墨線都長回來了')}{heading && way && <small> 約 {way.km} 公里</small>}</>}</span></button>
            {where === 'kingdom'
              ? heading && (guiding || place?.name !== heading.name) && <button type="button" className="guide-walk" onClick={() => (guiding ? world!.kingdomScene.halt() : walkTo(stopOf(heading).at))}>{guiding ? '停下' : '沿路走'}</button>
              : (guiding || (guide && near?.id !== guide)) && <button type="button" className="guide-walk" onClick={() => (guiding ? world?.zoneScene.stopWalk() : world?.zoneScene.guideTo(guide!, guide!.startsWith('exit-')))}>{guiding ? '停下' : '帶路'}</button>}
          </div>
          {save && where === 'zone' && <MiniMap zone={view(zone)} points={explored.current} pins={pins} onTrace={(p) => { explored.current = p; refresh(); }} onOpen={() => turn('town')} />}
          <div className="whisper">{where === 'kingdom' && travel && <small>北緯 {degree(travel.lat)}　{travel.lon < 0 ? '西' : '東'}經 {degree(travel.lon)}　{travel.terrain}</small>}
            <output className="fps">{book.current && book.current.state !== 'saved' ? SAVING[book.current.state] : <SaveMark key={book.current?.savedAt} />}　{fps} FPS</output></div>
        </header>
      )}
      {free && <button type="button" className="cog" aria-label="系統：存檔、設定、說明" onClick={() => openPanel('system')} />}
      <Stick hidden={!free} tip={!!save && !save.progress.flags.includes(TIP)} onPush={() => { if (free && book.current && !book.current.save.progress.flags.includes(TIP)) act({ type: 'flag', flag: TIP }); }} />
      <Arrive show={where === 'zone' && overlay?.kind !== 'battle'} />
      {/* 有提示、帶路、對手或任務就在手邊時，路上的話都讓開 */}
      {save && world && <Overheard zone={where === 'zone' ? zone.id : null} open={free && !wait && !guiding && !toast && !scene.alone && !scene.early && near?.kind !== 'foe' && !(near && near.id === guide) && save.progress.flags.includes(TIP)} indoors={() => world.zoneScene.indoors} save={save} act={act} />}
      {free && where === 'zone' && !guiding && near && (
        <button type="button" className="act" onClick={touch}>{near.kind === 'gate' ? near.label : near.kind === 'npc' ? `和${near.name}說話` : near.kind === 'foe' ? `靠近${near.name}` : near.kind === 'chest' && !save!.progress.opened.includes(`${zone.id}/${near.id}`) ? near.buried ? '跟幼龍一起挖' : '打開箱子' : `查看${near.name}`}</button>
      )}
      {free && where === 'kingdom' && shadow && <button type="button" className="act up" onClick={() => { const encounter = shadow; shadowAt.current = null; setShadow(null); setOverlay({ kind: 'road', encounter }); }}>看看{shadow.foe.name}的影子</button>}
      {free && where === 'kingdom' && !guiding && wayside && (() => { const v = waysides.find((e) => e.id === wayside); if (v) return <button type="button" className="act" onClick={() => { sound.play('page'); setOverlay({ kind: 'wayside', id: v.id }); }}>看看{v.name}</button>; const t = roadTraces.find((e) => e.id === wayside)!; return <button type="button" className="act" onClick={() => { sound.play('page'); setOverlay({ kind: 'talk', o: markObject(t), line: 0 }); }}>{t.kind === 'npc' ? `和${t.name}說話` : `看看${t.name}`}</button>; })()}
      {free && where === 'kingdom' && !(wayside && !guiding) && camp && campTale && save && <button type="button" className="act" onClick={() => ready(() => needPacks(roadPacks(camp.region)), () => { marker.current(); setOverlay(resume(campTale.id)); })}>{save.progress.story[campTale.id]?.at ? '接著往下看' : '過去看看'}</button>}
      {free && where === 'kingdom' && !(wayside && !guiding) && camp && !campTale && save && <button type="button" className="act" onClick={() => {
        const got = save.progress.flags.includes(stampOf(camp.id)), all = stations.filter((s) => s.region === camp.region);
        marker.current(); if (!got) act({ type: 'flag', flag: stampOf(camp.id) }); act({ type: 'tick' }); void book.current!.saveNow();
        tell(got ? `在${camp.name}休息了一下，進度存好了` : `手札上多了${camp.name}的木章。這一帶已經收了 ${all.filter((s) => book.current!.save.progress.flags.includes(stampOf(s.id))).length} 枚，一共 ${all.length} 枚`);
      }}>{save.progress.flags.includes(stampOf(camp.id)) ? '休息一下' : '蓋木章'}</button>}
      {free && where === 'kingdom' && !(wayside && !guiding) && place && !camp && (here
        ? <button type="button" className="act" onClick={() => closedTo(here, save!.progress) ? setOverlay({ kind: 'closed', zone: here }) : enter(here)}>{closedTo(here, save!.progress) ? '看看路口的木牌' : `走進${place.name}`}</button>
        : <button type="button" className="act" onClick={() => {
            setOverlay({ kind: 'survey', place: place.name, picked: [], q: surveyQuestion(kingdom, home, place, grade, Math.random) });
          }}>{save!.progress.surveyed.includes(place.name) ? '再量一次' : `測繪${place.name}`}</button>)}
      {free && where === 'kingdom' && !wayside && !place && !guiding && beside && taleAt(beside) && save && (() => {
        const t = taleAt(beside)!, told = save.progress.story[t.id];
        return <button type="button" className="act" onClick={() => ready(() => needPacks(roadPacks(kingdom.regions[beside.region]!.id)), () => { marker.current(); setOverlay(told?.ending ? { kind: 'again', script: t.id } : resume(t.id)); })}>{told?.ending ? '再讀一次' : told?.at ? '接著往下看' : '過去看看'}</button>;
      })()}
      {toast && o?.kind !== 'battle' && o?.kind !== 'road' && (toast.quest
        ? <div key={toast.id} className="sealed"><QuestBanner state={toast.quest} title={toast.text} /></div>
        : <p key={toast.id} className={free ? 'toast under' : 'toast'} role="status">{toast.text}</p>)}

      {o?.kind === 'story' && save && <Speech.Provider value={{ on: save.settings.voice, subtitle: save.settings.subtitle }}>
        <StoryPanel key={`${o.script}/${o.at}`} story={scriptOf(o.script)} at={o.at} until={o.until} again={o.again} holds={(flag) => { const p = book.current!.save.progress; return o.again ? hasAgain(p, o.script, marksOf(scriptOf(o.script).nodes), flag) : has(p, flag); }}
          told={() => { const s = book.current!.save.progress.story[o.script]; return retell(scriptOf(o.script), o.again ? s?.again && { ...s.again, ending: null } : s); }}
          onAt={(id, turns) => keep(o.script, id, undefined, turns, o.again)} onAnswer={(id, choice) => cheer(act({ type: 'answer', id, choice, ...(o.again && { drill: true }) }).gains)}
          onBattle={(f, next, turns, tune) => {
            // 再走一次不必重打，也不會再拿一次獎勵
            if (o.again) { keep(o.script, next, undefined, turns, true); tell(`${foeById(f).name}還記得自己的名字，不用再打一次`); return setOverlay(resume(o.script, next, true)); }
            fight({ foe: f, ...(tune && { tune }), object: null, next, script: o.script, turns }); }} onFlag={(flag) => act({ type: 'flag', flag, ...(o.again && { chapter: o.script }) })} onGrade={regrade}
          onStop={(turns) => { if (o.again) { keep(o.script, null, stand(o.script, true).beat + 1, turns, true); return setOverlay(resume(o.script, undefined, true)); } const { quest } = scriptOf(o.script); if (quest) tell(quest.title, stand(o.script).beat === 0 ? 'accepted' : 'progress'); keep(o.script, null, stand(o.script).beat + 1, turns); if (quest && quest.thread !== 'main') act({ type: 'track', quest: o.script }); setOverlay(null); redress(); }}
          hear={save.settings.voice && heardIn(scriptOf(o.script)).some((h) => voice.canSay(h.key))}
          onShut={() => { if (book.current!.save.progress.story[o.script]?.ending) keep(o.script, null); setOverlay(null); redress(); }}
          onEnding={(ending, test) => {
            const script = scriptOf(o.script);
            const before = townOf(zone, save.progress), { gains } = act({ type: 'ending', chapter: o.script, ending }), after = townOf(zone, book.current!.save.progress);
            const left = after?.traces.filter((t) => t.name && !before?.traces.includes(t)) ?? [];
            if (left.length) setTimeout(() => tell(after!.stage > before!.stage ? after!.text : `${zone.name}有些地方不一樣了，會閃的就是`), 3600);
            if (o.again) tell(`〈${script.title}〉這一次怎麼走的，也寫進手札了`); else if (script.quest || script.tale) tell(`${script.title}　${gainText(gains)}`, 'completed'); else cheer(gains);
            if (script.tale?.station) { const { station } = script.tale; act({ type: 'flag', flag: stampOf(station) }); setHeard(stations.find((s) => s.id === station)?.name ?? null); }
            if (script.tale) world!.kingdomScene.relabel(); // 路邊故事不改變城鎮，只換上讀過的記號
             else if (script.quest) redress(); else if (zone.home) { world!.zoneScene.befriend(); redress(); } else world!.zoneScene.restore(redress);
            setOverlay(test ? { kind: 'dictation', script: o.script } : null);
          }} /></Speech.Provider>}
      {o?.kind === 'dictation' && save && <Dictation script={scriptOf(o.script)} grade={grade} seen={save.progress.seen} onAnswer={(id, text) => cheer(act({ type: 'dictate', id, text }).gains)} onDone={() => { voice.stop(); if (o.back) turn(o.back); else setOverlay(null); }} />}
      {o?.kind === 'talk' && <Bubble key={o.line} who={o.o.name} face={o.o.kind === 'npc' ? PEOPLE[o.o.name] ?? '' : undefined} text={lines[o.line]!}
        onNext={() => {
          if (o.line + 1 < lines.length) return setOverlay({ ...o, line: o.line + 1 });
          if (echo) act({ type: 'flag', flag: echo.flag });
          for (const flag of sawFlags(o.o, save!.progress)) act({ type: 'flag', flag });
          world!.zoneScene.dim(o.o.id);
          setOverlay(o.o.shop ? { kind: 'shop', id: o.o.shop } : o.o.forge ? { kind: 'forge' } : null);
        }} />}
      {o?.kind === 'wayside' && <Lookout key={o.id} id={o.id} onClose={() => { act({ type: 'flag', flag: lookedAt(o.id) }); setOverlay(null); }} />}
      {o?.kind === 'road' && save && world && <RoadEncounter encounter={o.encounter} world={world} save={save}
        height={Math.round(stage.current!.clientHeight * 0.45)} team={teamFor(save, o.encounter.foe.id)} onAnswer={(q, choice) => act({ type: 'answer', id: q.id, choice }).gains} onWin={() => act({ type: 'win', foe: o.encounter.foe.id, road: true }).gains} onLeave={(lost) => { setOverlay(null); if (lost) battle.retreat(); }} />}
      {o?.kind === 'ask' && foe && (
        <section className="sheet low">
          <h2>{foe.name}</h2><Challenge foe={foe} hard={isTooHard(foe.level, grade)} /><p>{foe.intro}</p>
          {isTooHard(foe.level, grade) && <p className="note">這裡的題目比較深。{away ? '龍會迎戰，你在旁邊幫忙念字。' : '希爾薇和龍會迎戰，你可以在後方幫忙念字。'}</p>}
          <div className="row"><button type="button" className="quiet" onClick={() => setOverlay(null)}>先繞開</button>
            <button type="button" className="go" onClick={() => fight({ foe: foe.id, object: o.o.id, next: null, script: null })}>{isTooHard(foe.level, grade) ? '還是想試試看' : '替牠喚名'}</button></div>
        </section>
      )}
      {o?.kind === 'battle' && world && save && <BattlePanel key={o.run}
        command={{ auto: save.settings.autoSkills, change: on => act({ type: 'autoSkills', on }) }}
        dress={{ save, act }} growth={{ name: save.dragon.name || '幼龍', xp: save.dragon.xp }} regalia={o.fight.curse === REGALIA} foe={rival(o.fight, save)} rite={rite(o.fight)} deck={o.fight.heart ? () => heartQuestions(o.fight.heart!.breath, o.fight.heart!.layer, o.fight.heart!.won, levelAt(save.progress.subjects[BREATH[o.fight.heart!.breath].subject].reach), save.progress.seen) : o.fight.curse ? () => hardQuestions((s) => levelAt(save.progress.subjects[s].reach), save.progress.seen) : undefined} grade={grade} reach={save.progress.subjects[KIND_SUBJECT[rival(o.fight, save).kind]].reach} time={save.settings.time} world={world}
        team={teamFor(save, o.fight.foe)} seen={save.progress.seen} wrong={save.progress.wrongBook} story={save.progress.story} study={{ units: save.progress.units, review: save.progress.review, today: taipeiDate(new Date()) }} voice={save.settings.voice} part={o.fight.tune?.part} friend={!rite(o.fight) && !o.fight.tune && save.progress.restored.includes(o.fight.foe)}
        onAnswer={(q: Question, choice, text) => act(text === undefined ? { type: 'answer', id: q.id, choice } : { type: 'hand', id: q.id, text, duel: true }).gains}
        onWin={() => { const gains = battle.win(o.fight); if (o.fight.next && o.fight.script) keep(o.fight.script, o.fight.next, undefined, o.fight.turns); return gains; }}
        start={o.start} onEnd={(won, back, missed) => battle.finish(o.fight, o.start, won, back, missed)} onQuit={(again) => { battle.quit(o.fight, again); if (!again) redress(); }}
        tools={{ hint: battle.left('hint'), heal: battle.left('heal') }}
        onUse={(use) => { const used = battle.spend(use); if (used && use === 'heal') sound.play('feed'); return used; }} />}
      {o?.kind === 'camp' && save && <Campfire solo={away} missed={o.missed} times={save.progress.losses[against(o.fight)]?.times ?? 0} time={save.settings.time}
        ally={foes.find((f) => f.id !== o.fight.foe && save.progress.restored.includes(f.id))?.friend}
        onAnswer={(q, choice) => cheer(act({ type: 'answer', id: q.id, choice }).gains)} onEmber={() => act({ type: 'ember' })}
        onAlly={battle.call} onSlower={() => act({ type: 'time', mode: save.settings.time === 'standard' ? 'relaxed' : 'off' })}
        town={rite(o.fight) ? null : zone.name} spent={battle.spent}
        onLeave={(again) => battle.depart(o.fight, again)} />}
      {o?.kind === 'shop' && save && <Shop shop={content.shop(o.id)!} zone={zone.id} save={save} act={(a) => { const r = act(a); if (a.type === 'haggle') cheer(r.gains); return r; }} onClose={() => setOverlay(null)} />}
      {lost && <Broken />}
      {save && (o?.kind === 'bag' || o?.kind === 'panel') && <div className="panel">
          {o.kind === 'bag' && <Bag save={save} act={(a) => { const r = act(a); cheer(r.gains); return r; }} onClose={() => setOverlay(null)} onLift={(item) => fight({ foe: 'ink-wraith', object: null, next: null, script: null, curse: item })}
          homeNearby={homeNearby} onHome={returnHome} />}
          {o.kind === 'panel' && <>
          {o.tab === 'party' && <Leaf head={head}><Companions save={save} /></Leaf>}
          {o.tab === 'nest' && <Nest head={head} first={o.say} save={save} friends={foes.filter((f) => save.progress.restored.includes(f.id))}
            act={(a) => { const r = act(a); cheer(r.gains); return r; }}
            onPractice={(f) => fight({ foe: f.id, object: null, next: null, script: null })}
            onDoors={() => setOverlay({ kind: 'hearts', at: null, won: false })}
            onEvolve={(hearts) => { const from = save.dragon.stage, { gains, save: now } = act({ type: 'evolve', hearts }); if (gains.stage) setOverlay({ kind: 'evolve', from, to: gains.stage, look: now.dragon.look, heart: hearts[0]! }); }} />}
          {o.tab === 'skills' && <SkillTree head={head} save={save} alone={scene.alone} act={act} />}
          {o.tab === 'lineage' && <Leaf head={head}><Lineage save={save} onLook={(look) => act({ type: 'look', look })} onReshape={(look, hearts) => { act({ type: 'reshape', look, hearts }); turn('nest', heartOf(hearts[0]!).swallow); }} /></Leaf>}
          {(o.tab === 'tasks' || o.tab === 'finds') && <Speech.Provider key={o.tab} value={{ on: save.settings.voice, subtitle: save.settings.subtitle }}><Journal head={head} tab={o.tab} save={save} here={where === 'zone' ? zone.id : ''} onAgain={rerun} onTable={() => setOverlay({ kind: 'story', script: TABLE.quest, at: tableAt(save.progress) })} onGo={(id) => { errand.current = id; setOverlay(null); }}
            onLead={(t, quest) => { act({ type: 'track', quest }); if (where === 'kingdom') bound.current = stopOf(zoneById(t.zone)).at; else if (t.zone === zone.id) errand.current = t.object ?? null; else tell(`按「離開」走上大道，往${t.place}走`); setOverlay(null); }}
            onAnswer={(id, choice) => cheer(act({ type: 'answer', id, choice }).gains)} onDictate={(script) => setOverlay({ kind: 'dictation', script, back: 'tasks' })} /></Speech.Provider>}
          {o.tab === 'drill' && <Practice head={head} below={<Missed save={save} />} save={save} onAnswer={(id, given) => act(typeof given === 'string' ? { type: 'hand', id, text: given } : { type: 'answer', id, choice: given, drill: true })} />}
          {o.tab === 'map' && <RealmMap head={head} save={save} at={at.current} zone={where === 'zone' ? zone : null} target={heading} onRide={ride} onWalk={where === 'kingdom' ? (z) => { bound.current = stopOf(z).at; setOverlay(null); } : undefined} />}
          {o.tab === 'town' && world && <TownMap head={head} zone={view(zone)} points={explored.current} pins={pins} here={world.zoneScene.where} onGo={(id) => { errand.current = id; setOverlay(null); }} />}
          {o.tab === 'record' && <Leaf head={head}><Record save={save} keep={{ where: shelf.backend!.where, slot: book.current!.slot, state: book.current!.state, savedAt: book.current!.savedAt, onSave: () => { marker.current(); return book.current!.saveNow(); }, onLeave: backToTitle }} /></Leaf>}
          {o.tab === 'settings' && <Settings head={head} save={save} act={act} />}
          {o.tab === 'report' && <Report head={head} save={save} />}
          {o.tab === 'help' && <Leaf head={head}><Guide /></Leaf>}
          </>}
      </div>}
      {save && heed && (free || o?.kind === 'bag' || o?.kind === 'panel') && !(scene.town && later(zone)) && <Dock open={o?.kind === 'bag' ? 'bag' : panel} leave={scene.town && !scene.early} missed={missed} onPress={press}>
        <Status save={save} alone={scene.alone} heed={scene.early ? { ...heed, hungry: false, grow: false } : heed} open={panel === 'mates'} onOpen={() => openPanel('mates')} /></Dock>}
      {o?.kind === 'forge' && save && <Forge save={save} act={act} onClose={() => setOverlay(null)} />}
      {o?.kind === 'survey' && (
        <section className="sheet low">
          <p className="count">測繪{o.place}　這裡的故事還沒有人寫下，先替地圖量一量</p>
          <h2 className="ask">{o.q.prompt}</h2>
          <Choices choices={o.q.choices} answer={o.q.answer} picked={o.picked} done={o.picked.includes(o.q.answer)} onPick={(i) => setOverlay({ ...o, picked: [...o.picked, i] })} />
          {o.picked.includes(o.q.answer) && <p className="why">{o.q.explanation}</p>}
          <button type="button" className={o.picked.includes(o.q.answer) ? 'go' : 'quiet'} onClick={() => { if (o.picked.includes(o.q.answer)) cheer(act({ type: 'survey', place: o.place }).gains); setOverlay(null); }}>
            {o.picked.includes(o.q.answer) ? '記在地圖上' : '先不要量'}</button>
        </section>
      )}
      {o?.kind === 'hearts' && save && <Hearts save={save} today={taipeiDate(new Date())} at={o.at} won={o.won} onAt={(at) => setOverlay({ kind: 'hearts', at, won: false })} onEnter={battle.descend} onClose={() => turn('nest')} />}
      {o?.kind === 'evolve' && <Evolve from={o.from} to={o.to} look={o.look} heart={o.heart} crest={save ? crestOf(save) : 'none'} onDone={() => { if (where === 'zone') goZone(zone, world!.zoneScene.where); else goKingdom(); turn('nest'); }} />}
      {o?.kind === 'part' && save && <PartEnd part={o.part} sequel={zones.some((z) => !z.home && z.grade === o.part.grade + 1)} next={nextStop(journey(save.player.grade), quests, { ...save.progress, flags: [...save.progress.flags, o.part.flag] }, save.player.grade)?.name} save={save} onClose={(first) => { act({ type: 'flag', flag: o.part.flag }); setOverlay(null); if (first) ready(() => needPacks(zonePacks(homeZone.id)), () => setOverlay({ kind: 'again', script: homeZone.story })); }} />}
      {o?.kind === 'closed' && <section className="sheet low"><h2>{o.zone.name}</h2><p>路口拉著一條麻繩，繩子上掛著一塊木牌：</p><blockquote>{o.zone.closed ?? '前面的路還沒有開。先把手邊的事做完，再回來看看。'}</blockquote>
        <button type="button" className="go" onClick={() => setOverlay(null)}>往回走</button></section>}
      {o?.kind === 'again' && save && <Retelling story={scriptOf(o.script)} told={retell(scriptOf(o.script), save.progress.story[o.script])} done="走回小路" onClose={() => setOverlay(null)} />}
      {o?.kind === 'practice' && <Practice save={null} onAnswer={() => { /* 從封面進來的不留紀錄 */ }} onClose={() => setOverlay(null)} />}
      {o?.kind === 'recap' && save && <Recap save={save} place={where === 'zone' ? zone.name : '路上'} next={where === 'zone' ? aim?.objective ?? onward : route ?? '四處走走，看看還有誰想找你幫忙'} onClose={() => setOverlay(null)} />}
      {wait && <section className="sheet low top" role="status">{wait.retry
        ? <><h2>這一頁還沒送到</h2><p>網路好像斷了。你的進度都還在。</p><div className="row"><button type="button" className="quiet" onClick={() => setWait(null)}>等一下再說</button><button type="button" className="go" onClick={wait.retry}>再試一次</button></div></>
        : <p>翻到下一頁……</p>}</section>}
      {where !== 'title' && book.current?.state === 'conflict' && (
        <section className="sheet low top"><h2>另一臺裝置有新的進度</h2>
          <p>這本書在另一臺裝置上又往後翻了。要從哪一份繼續？沒選的那一份會被蓋掉。</p>
          <p className="soft">這裡：{levelOf(save!.dragon.xp)} 級　另一份：{levelOf(book.current.other!.dragon.xp)} 級</p>
          <div className="row"><button type="button" className="quiet" onClick={() => void book.current!.keepMine()}>用這裡的</button>
            <button type="button" className="go" onClick={backToTitle}>用另一份</button></div></section>
      )}
      <small className="stamp" aria-hidden="true">{VERSION}・{BUILD}</small>
    </main></DeskContext.Provider>
  );
}
