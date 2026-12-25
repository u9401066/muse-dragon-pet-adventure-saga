/** 遊戲主畫面：書封 → 大地圖 → 各地區。進度由 src/save 結算與保存 */
import { sceneryKeys } from '../../assets/map/millstone/scenery.ts';
import { RoadWatch, type Encounter } from '../../assets/battle/encounters/road.ts';
import { RoadEncounter } from '../../assets/battle/encounters/RoadEncounter.tsx';
import { REGALIA, regaliaState } from '../../assets/battle/worn/regalia.ts';
import { useEffect, useRef, useState } from 'react';
import type { Question, Zone, ZoneObject } from '../content/schema.ts';
import type { Start, Team } from '../engine/duel.ts';
import { isTooHard, KIND_SUBJECT } from '../engine/foe.ts';
import { forged, perksOf } from '../engine/gear.ts';
import { vigor, type Breath } from '../engine/breath.ts';
import { nextStage, levelOf, STAGE_NAME } from '../engine/growth.ts';
import { beenAway, visited } from '../engine/chart.ts';
import { bearing, objectsOf, present, terrainAt, TILE } from '../engine/map.ts';
import { retell } from '../engine/retell.ts';
import { type Part, beatOf, changedTalk, dress, has, onOffer, questAt, stateOf, actOf, closedTo, nextStop, partsDone, trackedOf } from '../engine/quest.ts';
import { surveyQuestion, type SurveyQuestion } from '../engine/survey.ts';
import { taipeiDate, type Gains, type GameAction, type Result } from '../save/actions.ts';
import { Book, type Backend } from '../save/book.ts';
import { parseSave } from '../save/schema.ts';
import { defaultSave, type DragonStage, type Grade, type TimeMode } from '../save/types.ts';
import { Arrive } from './Arrive.tsx';
import { PEOPLE } from './art.ts';
import { sound } from './audio.ts';
import { Bag } from './Bag.tsx';
import { Campfire } from './Campfire.tsx';
import { BattlePanel } from './BattlePanel.tsx';
import { content, curseFoe, foeById, foundAt, hardQuestions, heartFoe, heartOf, heartQuestions, foes, homeZone, itemById, heardIn, journey, kingdom, places, quests, scriptOf, terrain, zoneById, zoneNamed, zones } from './content.ts';
import { DeskContext, type Desk } from './desk.ts';
import { Dictation } from './Dictation.tsx';
import { Forge } from './Forge.tsx';
import { Hearts } from './Hearts.tsx';
import { LAYERS, trialOf } from '../engine/hearts.ts';
import { Journal, type JournalTab } from './Journal.tsx';
import { Evolve, Nest } from './Nest.tsx';
import { Choices } from './Quiz.tsx';
import { PartEnd } from './PartEnd.tsx';
import { RealmMap } from './RealmMap.tsx';
import { Recap } from './Recap.tsx';
import { Broken } from './Safe.tsx';
import { Settings } from './Settings.tsx';
import { Shop } from './Shop.tsx';
import { bankOf, needPacks, savePacks, zonePacks } from './packs.ts';
import { aloneIn } from './Guide.tsx';
import { Status } from './Status.tsx';
import { Stick } from './Stick.tsx';
import { openBackend, SLOTS } from './storage.ts';
import { Bubble, Speech, StoryPanel } from './StoryPanel.tsx';
import { Title, type Slot } from './Title.tsx';
import { MiniMap, TownMap } from './TownMap.tsx';
import { voice } from './voice.ts';
import { World } from './world/index.ts';
import { boots, hold, on, type Near, type PlaceMark, type Travel } from './world/link.ts';
import { bodyOf } from './world/props.ts';
import type { Pin } from './world/ZoneScene.ts';

/** object：鎮上的對手；next：劇情戰勝利後的節點；script：正在走的主線或支線 */
type Fight = { /** 開戰前走過、還沒存的岔路；贏了才記 */ turns?: readonly string[]; foe: string; object: string | null; next: string | null; script: string | null; /** 正在解咒的物品 */ curse?: string; /** 心石試煉的哪一層；開戰時就定下來 */ heart?: { breath: Breath; layer: number; won: number } };
type Overlay =
  | { kind: 'story'; script: string; at: string; until?: string | undefined }
  | { kind: 'talk'; o: ZoneObject; line: number }
  | { kind: 'ask'; o: ZoneObject }
  | { kind: 'battle'; fight: Fight; start: Start }
  | { kind: 'camp'; fight: Fight; missed: Question[] }
  | { kind: 'road'; encounter: Encounter }
  | { kind: 'survey'; q: SurveyQuestion; picked: number[]; place: string }
  | { kind: 'evolve'; from: DragonStage; to: DragonStage; look: string; heart: Breath }
  | { kind: 'hearts'; at: Breath | null; won: boolean }
  | { kind: 'part'; part: Part } | { kind: 'closed'; zone: Zone }
  | { kind: 'shop'; id: string } | { kind: 'forge' } | { kind: 'dictation'; script: string } | { kind: 'settings' } | { kind: 'bag' } | { kind: 'nest' } | { kind: 'book'; tab?: JournalTab } | { kind: 'map' } | { kind: 'town' } | { kind: 'recap' };

const home = kingdom.center;
/** 城門外的大道 */
const START: [number, number] = [home.at[0], home.at[1] + 38];
const stopOf = (zone: Zone) => zone.home ? home : kingdom.regions.flatMap((r) => r.stops).find((s) => s.name === zone.name)!;
const WALLED: Record<string, string> = { '^': '山壁太陡，翻不過去。沿著大道找路口吧。', '~': '前面是水，走不過去。找一座橋，或到三燈港沿著航線走。', '?': '前面白茫茫的，什麼也沒有。幼龍咬住你的衣角，不讓你再往前。' };
const SAVING = { saved: '已存檔', saving: '存檔中…', failed: '還沒存好，會自動再試', conflict: '別的裝置有新進度' } as const;
const degree = (v: number) => { const m = Math.round(Math.abs(v) * 60); return `${Math.floor(m / 60)}°${String(m % 60).padStart(2, '0')}′`; };
const gainText = (g: Gains) => [g.xp && `經驗 +${g.xp}`, g.berries && `星莓 +${g.berries}`, g.coins && `金幣 ${g.coins > 0 ? '+' : ''}${g.coins}`, ...g.items.map((i) => `得到${itemById(i)?.name ?? i}`), g.level && `升到 ${g.level} 級`].filter(Boolean).join('　');

/** backend：由外層提供存檔位置（Muse space）；沒有就自動選帳號或瀏覽器 */
export function App({ backend: given }: { backend?: Backend | undefined }) {
  const stage = useRef<HTMLDivElement>(null);
  const [world, setWorld] = useState<World | null>(null);
  const [failed, setFailed] = useState(false), [lost, setLost] = useState(false);
  const [where, setWhere] = useState<'title' | 'kingdom' | 'zone'>('title');
  /** 目前（或最近一次）走進的地區 */
  const [zone, setZone] = useState<Zone>(zones[0]!);
  const [backend, setBackend] = useState<Backend | null>(null);
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const [slotError, setSlotError] = useState(false);
  const book = useRef<Book | null>(null);
  const [, redraw] = useState(0);
  const [overlay, setOverlay] = useState<Overlay | null>(null);
  const [guiding, setGuiding] = useState(false);
  const [near, setNear] = useState<Near | null>(null);
  const [place, setPlace] = useState<PlaceMark | null>(null);
  const [travel, setTravel] = useState<Travel | null>(null);
  const [fps, setFps] = useState(0);
  /** 正在下載的內容；失敗時留下重試的動作 */
  const [wait, setWait] = useState<{ retry: (() => void) | null } | null>(null);
  const [toast, setToast] = useState<{ text: string; id: number } | null>(null);
  const at = useRef<[number, number]>(START);
  const road = useRef<RoadWatch | null>(null);
  const walked = useRef<[number, number][]>([]);
  /** 目前這個地區走過的格子 */
  const explored = useRef<[number, number][]>([]);
  /** 在城鎮地圖上點的地方：地圖收起來就帶路過去 */
  const errand = useRef<string | null>(null);
  const spot = useRef<'title' | 'kingdom' | 'zone'>('title');
  spot.current = where;
  const inside = useRef(zone);
  inside.current = zone;

  useEffect(() => {
    let alive = true;
    World.boot(stage.current!).then((w) => { if (alive) setWorld(w); }, (e: unknown) => { console.error('世界啟動失敗', e); setFailed(true); });
    if (given) setBackend(given); else void openBackend().then((b) => { if (alive) setBackend(b); });
    const off = [on('guiding', setGuiding), on('near', setNear), on('place', setPlace), on('lost', () => { void book.current?.flush(); setLost(true); }), on('fps', (f) => setFps(Math.round(f))), on('step', (g) => sound.play(`step-${g}`)), on('toll', (v) => sound.play('bell', 0, v)),
      on('hint', (text) => setToast((t) => ({ text, id: (t?.id ?? 0) + 1 }))),
      on('blocked', (g) => setToast((t) => ({ text: WALLED[g] ?? WALLED['^']!, id: (t?.id ?? 0) + 1 }))),
      on('travel', (t) => {
        setTravel(t); at.current = t.at;
        if (spot.current === 'kingdom' && !hold.on && !document.hidden && book.current?.save.settings.encounters) {
          const encounter = road.current?.advance(t.at, terrainAt(terrain, ...t.at), places, book.current.save, foes, performance.now());
          if (encounter) setOverlay(active => active ?? { kind: 'road', encounter });
        }
        const last = walked.current.at(-1);
        if (last && Math.hypot(last[0] - t.at[0], last[1] - t.at[1]) <= 30) return;
        if (!walked.current.some((p) => Math.hypot(p[0] - t.at[0], p[1] - t.at[1]) < 20)) walked.current.push([Math.round(t.at[0]), Math.round(t.at[1])]);
      })];
    return () => { alive = false; off.forEach((f) => f()); };
  }, []);
  useEffect(() => { hold.on = overlay !== null || wait !== null || where === 'title'; }, [overlay, wait, where]);

  const list = async (b: Backend) => {
    setSlotError(false); setSlots(null);
    try {
      const raw = await Promise.all(Array.from({ length: SLOTS }, (_, i) => b.read(i)));
      setSlots(raw.map((r) => { if (!r) return null; try { return { save: parseSave(r) }; } catch (e) { console.warn('存檔讀不出來，保留原檔', e); return { broken: true }; } }));
    } catch (e) { console.warn('讀不到存檔', e); setSlots([]); setSlotError(true); }
  };
  useEffect(() => { if (backend) void list(backend); }, [backend]);

  const save = book.current?.save ?? null;
  const act = (a: GameAction): Result => { const r = book.current!.act(a); sound.cue(a.type, r); return r; };
  useEffect(() => { if (save) sound.enable(save.settings.sound); }, [save?.settings.sound]);
  useEffect(() => { if (save && !save.settings.voice) voice.stop(); }, [save?.settings.voice]);
  const cheer = (g: Gains) => { const text = gainText(g); if (text) setToast((t) => ({ text, id: (t?.id ?? 0) + 1 })); };
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 2600); return () => clearTimeout(t); }, [toast]);

  /** 走動時每 6 秒記一次位置；離開頁面時立刻寫入 */
  const mark = () => {
    const b = book.current;
    if (!b || spot.current === 'title') return;
    const now = spot.current === 'zone' ? world!.zoneScene.where : at.current.map(Math.round) as [number, number], old = b.save.player.mapPos;
    const id = spot.current === 'zone' ? inside.current.id : 'kingdom';
    if (old?.zone === id && Math.hypot(old.at[0] - now[0], old.at[1] - now[1]) < 4) return;
    b.act({ type: 'move', zone: id, at: now, walked: [...walked.current], ...(id === 'kingdom' ? {} : { explored: [...explored.current] }) });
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
  const early = (z: Zone) => !!z.home && !book.current?.save.progress.story[z.story]?.ending;
  const goKingdom = () => {
    if (spot.current === 'zone' && early(inside.current)) { setToast((t) => ({ text: '先去長明塔下看看吧。那個聲音，好像在等你。', id: (t?.id ?? 0) + 1 })); return; }
    if (spot.current === 'zone') marker.current();
    road.current?.arrive(at.current);
    world!.kingdom({ kingdom, terrain, at: at.current, walked: walked.current, places, big: big() });
    setNear(null); setOverlay(null); setWhere('kingdom');
  };
  /** 這個地區現在該擺出來的東西：主線解開前後不同，支線也會添上人和物件 */
  const viewOf = (z: Zone): Zone => { const { progress } = book.current!.save; return dress(present(z, !!progress.story[z.story]?.ending), onOffer(quests, progress), progress); };
  const completed = () => { const { story } = book.current!.save.progress; return Object.keys(story).filter(id => story[id]?.ending); };
  const looks = (z: Zone) => objectsOf(viewOf(z)).map((e) => e.id).join() + '/' + completed().join();
  const shown = useRef('');
  /** 劇情走完一段後，把新出現或消失的東西換上 */
  const redress = () => { const now = looks(inside.current); if (spot.current === 'zone' && now !== shown.current) { shown.current = now; world!.zoneScene.refresh(viewOf(inside.current), completed()); } };
  const goZone = (z: Zone, from: [number, number] | null = null) => {
    const { progress, player } = book.current!.save, solved = !!progress.story[z.story]?.ending;
    const calmed = objectsOf(viewOf(z)).flatMap((o) => (o.foe && progress.restored.includes(o.foe) ? [o.id] : []));
    const opened = objectsOf(viewOf(z)).flatMap((o) => (progress.opened.includes(`${z.id}/${o.id}`) ? [o.id] : []));
    shown.current = looks(z);
    world!.zone({ zone: viewOf(z), explored: progress.explored[z.id] ?? [], completed: completed(), foes, childGrade: player.grade, restored: solved || !!z.home, alone: early(z), calmed, opened, at: from, big: big() });
    explored.current = [...progress.explored[z.id] ?? []];
    inside.current = z; setZone(z); setPlace(null); setOverlay(null); setWhere('zone');
  };
  /** 先備好內容與圖再繼續。很快就好的時候不閃出等待畫面 */
  const ready = (job: () => Promise<unknown>, then: () => void) => {
    const slow = setTimeout(() => setWait({ retry: null }), 180);
    void job().then(() => { clearTimeout(slow); setWait(null); then(); }, (e: unknown) => { clearTimeout(slow); console.error('內容下載失敗', e); setWait({ retry: () => { setWait({ retry: null }); ready(job, then); } }); });
  };
  const spritesOf = (z: Zone) => [...sceneryKeys(z.id), ...(z.ground ? [`ground-${z.ground}`] : []), ...[...objectsOf(z), ...quests.filter((q) => q.zone === z.id).flatMap((q) => q.adds ?? [])].map((o) => bodyOf(o))];
  const fetchZone = async (z: Zone) => { await needPacks(zonePacks(z.id)); await world!.prepare(spritesOf(z)); };
  const enter = (z: Zone, from: [number, number] | null = null) => ready(() => fetchZone(z), () => goZone(z, from));
  /** 搭驛馬到去過的地方 */
  const ride = (z: Zone) => {
    marker.current();
    at.current = z.home ? START : [stopOf(z).at[0], stopOf(z).at[1] + 16];
    road.current?.arrive(at.current);
    ready(() => fetchZone(z), () => { goZone(z); setToast((t) => ({ text: `驛馬把你們送到了${z.name}`, id: (t?.id ?? 0) + 1 })); });
  };
  const open = (slot: number, data: Extract<Slot, { save: unknown }>['save'], begin = false) => {
    book.current?.close();
    book.current = new Book(backend!, slot, data, content, () => redraw((n) => n + 1));
    road.current = new RoadWatch();
    walked.current = data.progress.walked.map((p) => [...p]);
    const pos = data.player.mapPos, stay = zones.find((z) => z.id === pos?.zone);
    if (pos?.zone === 'kingdom') at.current = pos.at;
    else if (stay) at.current = stay.home ? START : [stopOf(stay).at[0], stopOf(stay).at[1] + 16];
    else at.current = START;
    if (begin) act({ type: 'time', mode: data.settings.time }); else act({ type: 'tick' });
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
  }, () => open(slot, data, fresh));
  const begin = (slot: number, grade: Grade, time: TimeMode) => { const s = defaultSave('小騎士', grade); s.settings.time = time; openBook(slot, s, true); };
  const backToTitle = () => { book.current?.close(); book.current = null; setOverlay(null); setWhere('title'); void list(backend!); };

  const told = save?.progress.story[zone.story] ?? { beat: 0, at: null, ending: null };
  const restored = told.ending !== null;
  const goal = zone.beats[told.beat];
  /** 第一幕走完之後，接著演的那一幕 */
  const act2 = save && !goal ? actOf(quests, zone.id, save.progress) : undefined, scene = act2 && beatOf(act2, save!.progress);
  const local = save ? onOffer(quests, save.progress).filter((q) => q.zone === zone.id).map((q) => ({ q, state: stateOf(q, save.progress), beat: beatOf(q, save.progress) })) : [];
  /** 還埋在地下的目標不標出來，讓幼龍去聞 */
  const hidden = (id: string) => !!save && !save.progress.opened.includes(`${zone.id}/${id}`) && objectsOf(viewOf(zone)).some((e) => e.id === id && e.buried);
  const pins: Pin[] = [...(goal ? [{ id: goal.object, kind: 'main' as const, shy: !!goal.trail || hidden(goal.object) }] : []), ...local.flatMap(({ q, state, beat }): Pin[] => (beat && (state === 'taken' || state === 'open') ? [{ id: beat.object, kind: q.thread === 'main' ? 'main' : state, shy: (state === 'taken' || q.thread === 'main') && (!!beat.trail || hidden(beat.object)) }] : []))];
  /** 正在循的線索：主線優先 */
  const trail = (save && trackedOf(quests, save.progress)?.zone === zone.id ? beatOf(trackedOf(quests, save.progress)!, save.progress)?.trail : null) ?? goal?.trail ?? scene?.trail ?? local.find((l) => l.state === 'taken' && l.beat?.trail)?.beat?.trail ?? null;
  useEffect(() => { if (world && where === 'zone') world.zoneScene.point(pins); }, [world, where, zone, JSON.stringify(pins)]);
  useEffect(() => { if (world && where === 'zone') world.zoneScene.follow(trail); }, [world, where, zone, trail]);
  const stand = (id: string) => book.current!.save.progress.story[id] ?? { beat: 0, at: null };
  const keep = (id: string, next: string | null, beat = stand(id).beat, turns?: readonly string[]) => act({ type: 'story', chapter: id, beat, at: next, turns });
  /** 從上次停下的地方接著走這份劇本的目前一段 */
  const resume = (id: string, at?: string): Overlay | null => { const s = stand(id), b = scriptOf(id).beats[s.beat]; return b ? { kind: 'story', script: id, at: at ?? s.at ?? b.at, until: b.until } : null; };

  const rival = (f: Fight) => (f.heart ? heartFoe(f.heart.breath, f.heart.layer, f.heart.won) : f.curse ? curseFoe(f.curse) : foeById(f.foe));
  /** 解咒與試煉：借用失名者的樣子，不算在圖鑑裡 */
  const rite = (f: Fight) => (f.heart ? 'heart' as const : f.curse ? 'curse' as const : undefined);
  const descend = (b: Breath) => { const { layer, won } = trialOf(book.current!.save, b); fight({ foe: heartOf(b).layers[layer]!.foe, object: null, next: null, script: null, heart: { breath: b, layer, won } }); };
  const against = (f: Fight) => (f.heart ? `heart:${f.heart.breath}` : f.curse ? `curse:${f.curse}` : f.foe);
  const helper = useRef<string | null>(null);
  /** 這一場用掉的旅途用品：贏了才真的扣，輸了或中途關掉就和開戰前一樣 */
  const [spent, setSpent] = useState<readonly string[]>([]);
  /** 落敗後回鎮上：站在路砧旁邊，修裝備、補給都在附近（SPEC §2.13） */
  const rest = (zone: Zone) => {
    const anvil = zone.objects.find((e) => e.forge);
    goZone(zone, anvil ? [(anvil.at[0] + 0.5) * TILE, (anvil.at[1] + 1.5) * TILE] : null);
    marker.current(); void book.current!.flush();
    setToast((t) => ({ text: `希爾薇揹著你回到${zone.name}。先歇一歇，東西一樣都沒少`, id: (t?.id ?? 0) + 1 }));
  };
  /** 在路上落敗：回到最近一個去過的城鎮 */
  const retreat = () => {
    const [x, y] = at.current, away = (z: Zone) => { const p = z.home ? START : stopOf(z).at; return Math.hypot(p[0] - x, p[1] - y); };
    const near = zones.filter((z) => z.home || visited(z, book.current!.save.progress)).sort((a, b) => away(a) - away(b))[0]!;
    marker.current(); at.current = near.home ? START : [stopOf(near).at[0], stopOf(near).at[1] + 16];
    road.current?.arrive(at.current);
    ready(() => fetchZone(near), () => rest(near));
  };
  const fight = (f: Fight) => {
    if (f.curse === REGALIA && regaliaState(book.current!.save.progress) !== 'ready') return;
    const { losses, ember, restored: back } = book.current!.save.progress, past = losses[against(f)];
    // 開戰前先存檔，寫不進去也不擋住孩子，照常會再試
    marker.current(); void book.current!.flush(); setSpent([]);
    // 開場的幫助在這裡定下來；戰鬥中途關掉不會用掉餘燼
    const start: Start = { ember, kept: past?.kept ?? 0, times: past?.times ?? 0, ally: !rite(f) && back.includes(f.foe) ? null : helper.current };
    ready(() => needPacks([bankOf(rival(f).level), ...(rite(f) ? [bankOf(3), bankOf(5)] : [])]), () => void world!.battle({ foe: rival(f), scene: f.heart ? 'tower-deep' : zone.id, height: Math.round(stage.current!.clientHeight * 0.45), stage: save!.dragon.stage, look: save!.dragon.look, vigor: vigor(save!.progress.subjects[KIND_SUBJECT[rival(f).kind]].mastery) })
      .then(() => setOverlay({ kind: 'battle', fight: f, start })));
  };
  const endFight = (f: Fight, won: boolean) => {
    if (won && f.object) world!.zoneScene.calm(f.object);
    // 劇情戰落敗：從開戰前再來一次，不必重讀殘卷
    if (f.script && f.next && (won || stand(f.script).at)) return setOverlay(resume(f.script, won ? f.next : undefined));
    setOverlay(f.heart ? { kind: 'hearts', at: f.heart.breath, won: won && f.heart.layer === LAYERS - 1 } : f.curse ? { kind: 'bag' } : null);
  };
  const finish = (f: Fight, start: Start, won: boolean, back: number, missed: Question[]) => {
    world!.endBattle(); helper.current = null;
    if (start.ember) act({ type: 'kindle' });
    if (won) return endFight(f, true);
    if (rite(f) || !book.current!.save.progress.restored.includes(f.foe)) act({ type: 'lose', foe: against(f), back });
    setOverlay({ kind: 'camp', fight: f, missed });
  };
  const touch = () => {
    if (!near) return;
    if (near.kind === 'gate') return near.to === 'kingdom' ? goKingdom() : world!.zoneScene.pass(near);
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
    if (near.kind === 'foe') return setOverlay({ kind: 'ask', o: near });
    // 第一次仔細看，可能會發現小東西
    if (foundAt(zone.id, near.id) && !save!.progress.opened.includes(`${zone.id}/${near.id}`)) cheer(act({ type: 'open', zone: zone.id, object: near.id }).gains);
    if (!shut && near.talk) setOverlay({ kind: 'talk', o: near, line: 0 });
  };

  /** 故事解開之後，鎮民會說不同的話 */
  const words = (e: ZoneObject) => (save && changedTalk(quests, zone.id, e.id, save.progress)) || (restored && e.later) || e.talk!;
  const following = save ? trackedOf(quests, save.progress) : undefined;
  /** 上方說的、「帶路」走的是同一件事：跟著的支線最優先，再來是主線、已接下的支線 */
  const aim = (following?.zone === zone.id ? beatOf(following, save!.progress) : undefined) ?? goal ?? scene ?? local.find((l) => l.state === 'taken')?.beat;
  const guide = aim && !aim.trail && !hidden(aim.object) ? aim.object : undefined;
  useEffect(() => () => world?.zoneScene.stopWalk(), [world, where, guide, overlay]);
  const free = overlay === null && where !== 'title';
  useEffect(() => { const id = errand.current; if (free && id) { errand.current = null; world!.zoneScene.guideTo(id, true); } }, [free]);
  const desk: Desk = { size: save?.settings.text ?? 'medium', resize: (size) => act({ type: 'text', size }), markOf: (key) => book.current!.save.progress.marks[key], mark: (key, mark) => act({ type: 'bookmark', key, mark }) };
  const heading = following ? zoneById(following.zone) : save ? nextStop(journey(save.player.grade), quests, save.progress, save.player.grade) : undefined;
  const target = stopOf(heading ?? zones[0]!);
  const waiting = local.filter((l) => l.state === 'open').length;
  /** 這裡沒有要做的事時，說清楚下一站 */
  const onward = following ? `〈${following.title}〉還在${zoneById(following.zone).name}等你` : heading && heading.id !== zone.id ? `接下來去${heading.name}，按「離開」上路` : waiting ? `還有 ${waiting} 個人想找你幫忙` : '可以四處走走，或回到大地圖';
  const parts = save ? partsDone(journey(save.player.grade), quests, save.progress, save.player.grade) : [], ended = parts.at(-1), unread = parts.find((x) => !save!.progress.flags.includes(x.flag));
  useEffect(() => { if (free && unread) setOverlay({ kind: 'part', part: unread }); }, [free, unread]);
  const way = travel ? bearing(kingdom.geo, travel.at, target.at) : null;
  const here = zoneNamed(place?.name);
  const reading = overlay?.kind === 'story' && scriptOf(overlay.script).nodes[stand(overlay.script).at ?? overlay.at]?.type === 'passage';
  const tune = overlay?.kind === 'battle' || overlay?.kind === 'road' ? 'battle' : reading || overlay?.kind === 'dictation' || overlay?.kind === 'nest' || overlay?.kind === 'shop' ? 'quiet' : where === 'zone' ? 'town' : 'road';
  useEffect(() => sound.music(tune), [tune]);
  const o = overlay, grade = save?.player.grade ?? 3;
  const foe = o?.kind === 'ask' ? foeById(o.o.foe!) : null;
  const wants = save && (save.dragon.needs.hunger < 30 || nextStage(save)?.ready);
  const perks = save && perksOf(save.equipment, (id) => forged(itemById(id), save.progress.tempered), save.progress.lifted, content.sets);
  boots.pace = perks?.pace ?? 0; boots.sight = perks?.sight ?? 0;
  const teamFor = (id: string): Team => ({ perks: perks!, equipment: save!.equipment, stage: save!.dragon.stage, hunger: save!.dragon.needs.hunger, sylvieLevel: save!.sylvie.level, mastery: save!.progress.subjects[KIND_SUBJECT[foeById(id).kind]].mastery });
  const carried = (use: string) => (save?.inventory ?? []).filter((i) => { const d = itemById(i.item); return i.count > 0 && d?.kind === 'tool' && d.use === use; }).map((i) => ({ ...i, count: i.count - spent.filter((x) => x === i.item).length })).filter((i) => i.count > 0);

  return (<DeskContext.Provider value={desk}>
    <main className="phone" data-text={desk.size} onClick={(e) => { sound.unlock(); const b = (e.target as Element).closest('button, label'); if (b) sound.play(b.matches('.bubble, .book .go, .letter .go') ? 'page' : 'tap'); }}>
      <div ref={stage} className="stage" />
      {where === 'title' && <Title slots={slots} where={backend?.where ?? 'none'} ready={!!world} failed={failed} error={slotError}
        onOpen={(i) => { const s = slots![i]; if (s && 'save' in s) openBook(i, s.save); }} onNew={begin} onRetry={() => void list(backend!)}
        onRemove={(i) => { void backend!.remove(i).then(() => list(backend!), () => setSlotError(true)); }} />}

      {free && (
        <header className="hud">
          {where === 'kingdom'
            ? <><p><b>{heading ? `往${way?.dir ?? '北'}方走，${following ? `回${heading.name}找${following.giver}` : `找到${heading.name}`}` : ended ? `第${ended.id === 'one' ? '一' : '二'}部走完了，後面的故事還在寫` : '這一帶的墨線都長回來了'}</b>
                {heading && way && <span>還有大約 {way.km} 公里</span>}</p>
                {travel && <small>北緯 {degree(travel.lat)}　{travel.lon < 0 ? '西' : '東'}經 {degree(travel.lon)}　{travel.terrain}</small>}</>
            : <div className="objective"><p><b>{zone.name}</b><span>{aim?.objective ?? onward}</span></p>
                {(guiding || (guide && near?.id !== guide)) && <button className="guide-walk" type="button"
                  onClick={() => guiding ? world?.zoneScene.stopWalk() : world?.zoneScene.guideTo(guide!)}>{guiding ? '停下' : '帶路'}</button>}
              </div>}
          {save && where === 'zone' && <MiniMap zone={viewOf(zone)} points={explored.current} pins={pins} onTrace={(p) => { explored.current = p; redraw((n) => n + 1); }} onOpen={() => setOverlay({ kind: 'town' })} />}
        </header>
      )}
      {free && save && (
        <nav className="tools">
          {!(where === 'zone' && early(zone)) && <button type="button" onClick={() => { act({ type: 'tick' }); setOverlay({ kind: 'nest' }); }}>龍巢{wants && <b>！</b>}</button>}
          <button type="button" onClick={() => setOverlay({ kind: 'bag' })}>行囊</button>
          <button type="button" onClick={() => setOverlay({ kind: 'book' })}>手札{save!.progress.wrongBook.length > 0 && <b>{save!.progress.wrongBook.length}</b>}</button>
          {where === 'zone' ? !early(zone) && <button type="button" onClick={goKingdom}>離開</button> : <button type="button" onClick={() => setOverlay({ kind: 'map' })}>地圖</button>}
        </nav>
      )}
      {free && save && <Status save={save} alone={aloneIn(save)} onOpen={() => setOverlay({ kind: 'book', tab: 'party' })} />}
      <Stick hidden={!free} />
      <Arrive show={where === 'zone' && overlay?.kind !== 'battle'} />
      {free && where === 'zone' && !guiding && near && (
        <button type="button" className="act" onClick={touch}>{near.kind === 'gate' ? near.label : near.kind === 'npc' ? `和${near.name}說話` : near.kind === 'foe' ? `靠近${near.name}` : near.kind === 'chest' && !save!.progress.opened.includes(`${zone.id}/${near.id}`) ? near.buried ? '跟幼龍一起挖' : '打開箱子' : `查看${near.name}`}</button>
      )}
      {free && where === 'kingdom' && place && (here
        ? <button type="button" className="act" onClick={() => closedTo(here, save!.progress) ? setOverlay({ kind: 'closed', zone: here }) : enter(here)}>{closedTo(here, save!.progress) ? '看看路口的木牌' : `走進${place.name}`}</button>
        : <button type="button" className="act" onClick={() => {
            setOverlay({ kind: 'survey', place: place.name, picked: [], q: surveyQuestion(kingdom, home, place, grade, Math.random) });
          }}>{save!.progress.surveyed.includes(place.name) ? '再量一次' : `測繪${place.name}`}</button>)}
      {free && <output className="fps">{SAVING[book.current?.state ?? 'saved']}　{fps} FPS</output>}
      {toast && o?.kind !== 'battle' && o?.kind !== 'road' && <p key={toast.id} className={free ? 'toast under' : 'toast'} role="status">{toast.text}</p>}

      {o?.kind === 'story' && save && <Speech.Provider value={{ on: save.settings.voice, subtitle: save.settings.subtitle }}>
        <StoryPanel key={`${o.script}/${o.at}`} story={scriptOf(o.script)} place={zone.name} at={o.at} until={o.until} holds={(flag) => has(book.current!.save.progress, flag)}
          told={() => retell(scriptOf(o.script), book.current!.save.progress.story[o.script])}
          onAt={(id, turns) => keep(o.script, id, undefined, turns)} onAnswer={(id, choice) => cheer(act({ type: 'answer', id, choice }).gains)}
          onBattle={(f, next, turns) => fight({ foe: f, object: null, next, script: o.script, turns })} onFlag={(flag) => act({ type: 'flag', flag })}
          onStop={(turns) => { const { quest } = scriptOf(o.script); keep(o.script, null, stand(o.script).beat + 1, turns); if (quest && quest.thread !== 'main') act({ type: 'track', quest: o.script }); setOverlay(null); redress(); }}
          onEnding={(ending) => {
            const script = scriptOf(o.script), test = save.settings.voice && heardIn(script).some((h) => voice.canSay(h.key));
            cheer(act({ type: 'ending', chapter: o.script, ending }).gains);
            if (script.quest) redress(); else if (zone.home) { world!.zoneScene.befriend(); redress(); } else world!.zoneScene.restore(redress);
            setOverlay(test ? { kind: 'dictation', script: o.script } : null);
          }} /></Speech.Provider>}
      {o?.kind === 'dictation' && save && <Dictation script={scriptOf(o.script)} grade={grade} seen={save.progress.seen} onAnswer={(id, text) => cheer(act({ type: 'dictate', id, text }).gains)} onDone={() => { voice.stop(); setOverlay(null); }} />}
      {o?.kind === 'settings' && save && <Settings save={save} state={book.current!.state} onSave={() => { marker.current(); return book.current!.saveNow(); }} act={act} onClose={() => setOverlay(null)} />}
      {o?.kind === 'talk' && <Bubble key={o.line} who={o.o.name} compact face={o.o.kind === 'npc' ? PEOPLE[o.o.name] ?? '' : undefined} text={words(o.o)[o.line]!}
        onNext={() => setOverlay(o.line + 1 < words(o.o).length ? { ...o, line: o.line + 1 } : o.o.shop ? { kind: 'shop', id: o.o.shop } : o.o.forge ? { kind: 'forge' } : null)} />}
      {o?.kind === 'road' && save && world && <RoadEncounter encounter={o.encounter} world={world} save={save}
        height={Math.round(stage.current!.clientHeight * 0.45)} team={teamFor(o.encounter.foe.id)} onAnswer={(q, choice) => act({ type: 'answer', id: q.id, choice }).gains} onLeave={(lost) => { setOverlay(null); if (lost) retreat(); }} />}
      {o?.kind === 'ask' && foe && (
        <section className="sheet low">
          <h2>{foe.name}</h2><p>{foe.intro}</p>
          {isTooHard(foe.level, grade) && <p className="note"><b>太難</b>　牠比你老練得多。就算落敗，你也不會失去任何東西。</p>}
          <div className="row"><button type="button" className="quiet" onClick={() => setOverlay(null)}>先繞開</button>
            <button type="button" className="go" onClick={() => fight({ foe: foe.id, object: o.o.id, next: null, script: null })}>{isTooHard(foe.level, grade) ? '還是要試' : '替牠喚名'}</button></div>
        </section>
      )}
      {o?.kind === 'battle' && world && save && <BattlePanel regalia={o.fight.curse === REGALIA} foe={rival(o.fight)} rite={rite(o.fight)} deck={o.fight.heart ? () => heartQuestions(o.fight.heart!.breath, o.fight.heart!.layer, o.fight.heart!.won, grade, save.progress.seen) : o.fight.curse ? () => hardQuestions(grade, save.progress.seen) : undefined} grade={grade} time={save.settings.time} world={world}
        team={teamFor(o.fight.foe)} seen={save.progress.seen} wrong={save.progress.wrongBook} friend={!rite(o.fight) && save.progress.restored.includes(o.fight.foe)}
        onAnswer={(q: Question, choice) => act({ type: 'answer', id: q.id, choice }).gains}
        onWin={() => { for (const item of spent) act({ type: 'use', item }); setSpent([]); const { gains } = act(o.fight.heart ? { type: 'layer', breath: o.fight.heart.breath } : o.fight.curse ? { type: 'lift', item: o.fight.curse } : { type: 'win', foe: o.fight.foe }); if (o.fight.next && o.fight.script) keep(o.fight.script, o.fight.next, undefined, o.fight.turns); return gains; }}
        start={o.start} onEnd={(won, back, missed) => finish(o.fight, o.start, won, back, missed)}
        tools={{ hint: carried('hint').reduce((n, i) => n + i.count, 0), heal: carried('heal').reduce((n, i) => n + i.count, 0) }}
        onUse={(use) => { const i = carried(use)[0]; if (i) { setSpent([...spent, i.item]); if (use === 'heal') sound.play('feed'); } return !!i; }} />}
      {o?.kind === 'camp' && save && <Campfire missed={o.missed} times={save.progress.losses[against(o.fight)]?.times ?? 0} hunger={save.dragon.needs.hunger} time={save.settings.time}
        ally={foes.find((f) => f.id !== o.fight.foe && save.progress.restored.includes(f.id))?.friend}
        onAnswer={(q, choice) => cheer(act({ type: 'answer', id: q.id, choice }).gains)} onEmber={() => act({ type: 'ember' })}
        onAlly={(name) => { helper.current = name; }} onSlower={() => act({ type: 'time', mode: save.settings.time === 'standard' ? 'relaxed' : 'off' })} onFeed={() => setOverlay({ kind: 'nest' })}
        town={rite(o.fight) ? null : zone.name} spent={spent.length > 0}
        onLeave={(again) => (again ? (o.fight.script ? endFight(o.fight, false) : fight(o.fight)) : rite(o.fight) ? endFight(o.fight, false) : rest(zone))} />}
      {o?.kind === 'bag' && save && <Bag save={save} act={(a) => { const r = act(a); cheer(r.gains); return r; }} onClose={() => setOverlay(null)} onLift={(item) => fight({ foe: 'ink-wraith', object: null, next: null, script: null, curse: item })}
        onHome={(item) => { if (act({ type: 'use', item }).refused) return; if (where === 'zone') marker.current(); at.current = [...START]; spot.current = 'kingdom'; goKingdom(); }} />}
      {o?.kind === 'shop' && save && <Shop shop={content.shop(o.id)!} zone={zone.id} save={save} act={(a) => { const r = act(a); if (a.type === 'haggle') cheer(r.gains); return r; }} onClose={() => setOverlay(null)} />}
      {lost && <Broken />}
      {o?.kind === 'forge' && save && <Forge save={save} act={act} onClose={() => setOverlay(null)} />}
      {o?.kind === 'survey' && (
        <section className="sheet low">
          <p className="count">測繪{o.place}　這裡的故事還沒有人寫下，先替地圖量一量</p>
          <h2 className="ask">{o.q.prompt}</h2>
          <Choices choices={o.q.choices} answer={o.q.answer} picked={o.picked} done={o.picked.includes(o.q.answer)} onPick={(i) => setOverlay({ ...o, picked: [...o.picked, i] })} />
          {o.picked.includes(o.q.answer) && <p className="why">{o.q.explanation}</p>}
          <button type="button" className={o.picked.includes(o.q.answer) ? 'go' : 'quiet'} onClick={() => { if (o.picked.includes(o.q.answer)) cheer(act({ type: 'survey', place: o.place }).gains); setOverlay(null); }}>
            {o.picked.includes(o.q.answer) ? '記在地圖上' : '先不量'}</button>
        </section>
      )}
      {o?.kind === 'nest' && save && book.current && <Nest save={save} state={book.current.state} friends={foes.filter((f) => save.progress.restored.includes(f.id))}
        act={(a) => { const r = act(a); cheer(r.gains); return r; }}
        onPractice={(f) => fight({ foe: f.id, object: null, next: null, script: null })}
        onDoors={() => setOverlay({ kind: 'hearts', at: null, won: false })}
        onEvolve={(hearts) => { const from = save.dragon.stage, { gains, save: now } = act({ type: 'evolve', hearts }); if (gains.stage) setOverlay({ kind: 'evolve', from, to: gains.stage, look: now.dragon.look, heart: hearts[0]! }); }}
        onSettings={() => setOverlay({ kind: 'settings' })} onClose={() => setOverlay(null)} />}
      {o?.kind === 'hearts' && save && <Hearts save={save} today={taipeiDate(new Date())} at={o.at} won={o.won} onAt={(at) => setOverlay({ kind: 'hearts', at, won: false })} onEnter={descend} onClose={() => setOverlay({ kind: 'nest' })} />}
      {o?.kind === 'evolve' && <Evolve from={o.from} to={o.to} look={o.look} heart={o.heart} onDone={() => { if (where === 'zone') goZone(zone, world!.zoneScene.where); else goKingdom(); }} />}
      {o?.kind === 'book' && save && <Journal save={save} first={o.tab} onTrack={(quest) => { act({ type: 'track', quest }); setOverlay(null); }} keep={{ where: backend!.where, slot: book.current!.slot, state: book.current!.state, savedAt: book.current!.savedAt, onSave: () => { marker.current(); return book.current!.saveNow(); }, onLeave: backToTitle }} onAnswer={(id, choice) => cheer(act({ type: 'answer', id, choice }).gains)} onDictate={(script) => setOverlay({ kind: 'dictation', script })} onClose={() => setOverlay(null)} />}
      {o?.kind === 'part' && save && <PartEnd part={o.part} next={nextStop(journey(save.player.grade), quests, { ...save.progress, flags: [...save.progress.flags, o.part.flag] }, save.player.grade)?.name} save={save} onClose={() => { act({ type: 'flag', flag: o.part.flag }); setOverlay(null); }} />}
      {o?.kind === 'closed' && <section className="sheet low"><h2>{o.zone.name}</h2><p>路口拉著一條麻繩，繩子上掛著一塊木牌：</p><blockquote>{o.zone.closed}</blockquote>
        <button type="button" className="go" onClick={() => setOverlay(null)}>往回走</button></section>}
      {o?.kind === 'map' && save && <RealmMap save={save} at={at.current} zone={where === 'zone' ? zone : null} target={heading} onRide={ride} onTown={where === 'zone' ? () => setOverlay({ kind: 'town' }) : undefined} onClose={() => setOverlay(null)} />}
      {o?.kind === 'town' && save && world && <TownMap zone={viewOf(zone)} points={explored.current} pins={pins} here={world.zoneScene.where} onGo={(id) => { errand.current = id; setOverlay(null); }}
        onRealm={early(zone) ? undefined : () => { marker.current(); setOverlay({ kind: 'map' }); }} onClose={() => setOverlay(null)} />}
      {o?.kind === 'recap' && save && <Recap save={save} place={where === 'zone' ? zone.name : '路上'} next={where === 'zone' ? aim?.objective ?? onward : heading ? `往${way?.dir ?? '北'}方走，${following ? `回${heading.name}找${following.giver}` : `找到${heading.name}`}` : '四處走走，看看還有誰想找你幫忙'} onClose={() => setOverlay(null)} />}
      {wait && <section className="sheet low top" role="status">{wait.retry
        ? <><h2>這一頁還沒送到</h2><p>網路好像斷了。你的進度都還在。</p><div className="row"><button type="button" className="quiet" onClick={() => setWait(null)}>先等等</button><button type="button" className="go" onClick={wait.retry}>再試試</button></div></>
        : <p>翻到下一頁……</p>}</section>}
      {where !== 'title' && book.current?.state === 'conflict' && (
        <section className="sheet low top"><h2>另一台裝置有新的進度</h2>
          <p>這本書在別的地方又往後翻了。要從哪一份繼續？沒選的那一份會被蓋掉。</p>
          <p className="soft">這裡：{levelOf(save!.dragon.xp)} 級　另一份：{levelOf(book.current.other!.dragon.xp)} 級</p>
          <div className="row"><button type="button" className="quiet" onClick={() => void book.current!.keepMine()}>用這裡的</button>
            <button type="button" className="go" onClick={backToTitle}>用另一份</button></div></section>
      )}
    </main></DeskContext.Provider>
  );
}
