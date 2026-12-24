/** 可玩的第一段：書封 → 大地圖 → 石磨鎮〈牆上的數字〉，進度由 src/save 結算與保存 */
import { useEffect, useRef, useState } from 'react';
import mapImage from '../../assets/maps/kingdom.webp';
import type { Question, ZoneObject } from '../content/schema.ts';
import type { Team } from '../engine/duel.ts';
import { isTooHard, KIND_SUBJECT } from '../engine/foe.ts';
import { nextStage, levelOf, STAGE_NAME } from '../engine/growth.ts';
import { bearing } from '../engine/map.ts';
import { surveyQuestion, type SurveyQuestion } from '../engine/survey.ts';
import type { Gains, GameAction, Result } from '../save/actions.ts';
import { Book, type Backend } from '../save/book.ts';
import { parseSave } from '../save/schema.ts';
import { defaultSave, type DragonStage, type Grade, type TimeMode } from '../save/types.ts';
import { BattlePanel } from './BattlePanel.tsx';
import { content, foeById, foes, kingdom, lookup, places, story, terrain, zone } from './content.ts';
import { Evolve, Nest } from './Nest.tsx';
import { Choices } from './Quiz.tsx';
import { Stick } from './Stick.tsx';
import { openBackend, SLOTS } from './storage.ts';
import { Bubble, StoryPanel } from './StoryPanel.tsx';
import { Title, type Slot } from './Title.tsx';
import { World } from './world/index.ts';
import { hold, on, type PlaceMark, type Travel } from './world/link.ts';

/** object：鎮上的對手；next：劇情戰勝利後的節點 */
type Fight = { foe: string; object: string | null; next: string | null };
type Overlay =
  | { kind: 'story'; at: string; until?: string | undefined }
  | { kind: 'talk'; o: ZoneObject; line: number }
  | { kind: 'ask'; o: ZoneObject }
  | { kind: 'battle'; fight: Fight }
  | { kind: 'survey'; q: SurveyQuestion; picked: number[]; place: string }
  | { kind: 'evolve'; from: DragonStage; to: DragonStage }
  | { kind: 'nest' } | { kind: 'book' } | { kind: 'map' };

const home = kingdom.center;
const START: [number, number] = [home.at[0], home.at[1] + 16];
const CHAPTER = zone.story;
/** 石牛只在劇情裡出現；其餘對手對應鎮上的物件 */
const objectOf = (foe: string) => zone.objects.find((o) => o.foe === foe)?.id;
const degree = (v: number) => { const m = Math.round(Math.abs(v) * 60); return `${Math.floor(m / 60)}°${String(m % 60).padStart(2, '0')}′`; };
const gainText = (g: Gains) => [g.xp && `經驗 +${g.xp}`, g.berries && `星莓 +${g.berries}`, g.coins && `金幣 +${g.coins}`, g.level && `升到 ${g.level} 級`].filter(Boolean).join('　');

/** backend：由外層提供存檔位置（Muse space）；沒有就自動選帳號或瀏覽器 */
export function App({ backend: given }: { backend?: Backend }) {
  const stage = useRef<HTMLDivElement>(null);
  const [world, setWorld] = useState<World | null>(null);
  const [failed, setFailed] = useState(false);
  const [where, setWhere] = useState<'title' | 'kingdom' | 'zone'>('title');
  const [backend, setBackend] = useState<Backend | null>(null);
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const [slotError, setSlotError] = useState(false);
  const book = useRef<Book | null>(null);
  const [, redraw] = useState(0);
  const [overlay, setOverlay] = useState<Overlay | null>(null);
  const [near, setNear] = useState<ZoneObject | null>(null);
  const [place, setPlace] = useState<PlaceMark | null>(null);
  const [travel, setTravel] = useState<Travel | null>(null);
  const [fps, setFps] = useState(0);
  const [toast, setToast] = useState<{ text: string; id: number } | null>(null);
  const at = useRef<[number, number]>(START);
  const walked = useRef<[number, number][]>([]);
  const spot = useRef<'title' | 'kingdom' | 'zone'>('title');
  spot.current = where;

  useEffect(() => {
    let alive = true;
    World.boot(stage.current!).then((w) => { if (alive) setWorld(w); }, (e: unknown) => { console.error('世界啟動失敗', e); setFailed(true); });
    if (given) setBackend(given); else void openBackend().then((b) => { if (alive) setBackend(b); });
    const off = [on('near', setNear), on('place', setPlace), on('fps', (f) => setFps(Math.round(f))),
      on('travel', (t) => {
        setTravel(t); at.current = t.at;
        const last = walked.current.at(-1);
        if (last && Math.hypot(last[0] - t.at[0], last[1] - t.at[1]) <= 30) return;
        if (!walked.current.some((p) => Math.hypot(p[0] - t.at[0], p[1] - t.at[1]) < 20)) walked.current.push([Math.round(t.at[0]), Math.round(t.at[1])]);
      })];
    return () => { alive = false; off.forEach((f) => f()); };
  }, []);
  useEffect(() => { hold.on = overlay !== null || where === 'title'; }, [overlay, where]);

  const list = async (b: Backend) => {
    setSlotError(false); setSlots(null);
    try {
      const raw = await Promise.all(Array.from({ length: SLOTS }, (_, i) => b.read(i)));
      setSlots(raw.map((r) => { if (!r) return null; try { return { save: parseSave(r) }; } catch (e) { console.warn('存檔讀不出來，保留原檔', e); return { broken: true }; } }));
    } catch (e) { console.warn('讀不到存檔', e); setSlots([]); setSlotError(true); }
  };
  useEffect(() => { if (backend) void list(backend); }, [backend]);

  const save = book.current?.save ?? null;
  const act = (a: GameAction): Result => book.current!.act(a);
  const cheer = (g: Gains) => { const text = gainText(g); if (text) setToast((t) => ({ text, id: (t?.id ?? 0) + 1 })); };
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 2600); return () => clearTimeout(t); }, [toast]);

  /** 走動時每 6 秒記一次位置；離開頁面時立刻寫入 */
  const mark = () => {
    const b = book.current;
    if (!b || spot.current === 'title') return;
    const now = spot.current === 'zone' ? world!.zoneScene.where : at.current.map(Math.round) as [number, number], old = b.save.player.mapPos;
    const id = spot.current === 'zone' ? zone.id : 'kingdom';
    if (old?.zone === id && Math.hypot(old.at[0] - now[0], old.at[1] - now[1]) < 4) return;
    b.act({ type: 'move', zone: id, at: now, walked: [...walked.current] });
  };
  const marker = useRef(mark);
  marker.current = mark;
  useEffect(() => {
    const t = setInterval(() => { if (!document.hidden) marker.current(); }, 6000);
    const leave = () => { if (document.hidden) { marker.current(); void book.current?.flush(); } };
    document.addEventListener('visibilitychange', leave);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', leave); };
  }, []);

  const big = () => (book.current!.save.dragon.stage === 'hatchling' ? 1 : 1.4);
  const goKingdom = () => {
    if (spot.current === 'zone') marker.current();
    world!.kingdom({ kingdom, terrain, at: at.current, walked: walked.current, places, big: big() });
    setNear(null); setOverlay(null); setWhere('kingdom');
  };
  const goZone = (from: [number, number] | null = null) => {
    const { progress, player } = book.current!.save;
    const calmed = progress.restored.flatMap((f) => objectOf(f) ?? []);
    world!.zone({ zone, foes, childGrade: player.grade, restored: !!progress.story[CHAPTER]?.ending, calmed, at: from, big: big() });
    setPlace(null); setOverlay(null); setWhere('zone');
  };
  const open = (slot: number, data: Extract<Slot, { save: unknown }>['save'], begin = false) => {
    book.current?.close();
    book.current = new Book(backend!, slot, data, content, () => redraw((n) => n + 1));
    walked.current = data.progress.walked.map((p) => [...p]);
    const pos = data.player.mapPos;
    if (pos?.zone === 'kingdom') at.current = pos.at;
    else if (pos?.zone === zone.id) { const s = kingdom.regions.flatMap((r) => r.stops).find((e) => e.name === zone.name)!; at.current = [s.at[0], s.at[1] + 16]; }
    else at.current = START;
    if (begin) act({ type: 'time', mode: data.settings.time }); else act({ type: 'tick' });
    if (pos?.zone === zone.id) goZone(pos.at); else goKingdom();
  };
  const begin = (slot: number, grade: Grade, time: TimeMode) => { const s = defaultSave('小騎士', grade); s.settings.time = time; open(slot, s, true); };
  const backToTitle = () => { book.current?.close(); book.current = null; setOverlay(null); setWhere('title'); void list(backend!); };

  const told = save?.progress.story[CHAPTER] ?? { beat: 0, at: null, ending: null };
  const restored = told.ending !== null;
  const goal = zone.beats[told.beat];
  useEffect(() => { if (world && where === 'zone') world.zoneScene.point(goal?.object ?? null); }, [world, where, told.beat]);
  const keep = (next: string | null, beat = told.beat) => act({ type: 'story', chapter: CHAPTER, beat, at: next });

  const fight = (f: Fight) => {
    void world!.battle({ foe: foeById(f.foe), scene: zone.id, height: Math.round(stage.current!.clientHeight * 0.45), stage: save!.dragon.stage })
      .then(() => setOverlay({ kind: 'battle', fight: f }));
  };
  const endFight = (f: Fight, won: boolean) => {
    world!.endBattle();
    if (won && f.object) world!.zoneScene.calm(f.object);
    if (won && f.next) return setOverlay({ kind: 'story', at: f.next });
    // 劇情戰落敗：從開戰前再來一次，不必重讀整封信
    if (f.next) return setOverlay({ kind: 'story', at: 'n09' });
    setOverlay(null);
  };
  const touch = () => {
    if (!near) return;
    if (goal && near.id === goal.object) return setOverlay({ kind: 'story', at: told.at ?? goal.at, until: goal.until });
    if (near.kind === 'foe') return setOverlay({ kind: 'ask', o: near });
    if (near.talk) setOverlay({ kind: 'talk', o: near, line: 0 });
  };

  const free = overlay === null && where !== 'title';
  const target = kingdom.regions.flatMap((r) => r.stops).find((s) => s.name === zone.name)!;
  const way = travel ? bearing(kingdom.geo, travel.at, target.at) : null;
  const here = place?.name === zone.name;
  const o = overlay, grade = save?.player.grade ?? 3;
  const foe = o?.kind === 'ask' ? foeById(o.o.foe!) : null;
  const wants = save && (save.dragon.needs.hunger < 30 || nextStage(save)?.ready);
  const teamFor = (id: string): Team => ({ stage: save!.dragon.stage, hunger: save!.dragon.needs.hunger, sylvieLevel: save!.sylvie.level, mastery: save!.progress.subjects[KIND_SUBJECT[foeById(id).kind]].mastery });
  const missed = (save?.progress.wrongBook ?? []).flatMap((id) => { const q = lookup(id); return q ? [{ id, ...q }] : []; });

  return (
    <main className="phone">
      <div ref={stage} className="stage" />
      {where === 'title' && <Title slots={slots} where={backend?.where ?? 'none'} ready={!!world} failed={failed} error={slotError}
        onOpen={(i) => { const s = slots![i]; if (s && 'save' in s) open(i, s.save); }} onNew={begin} onRetry={() => void list(backend!)}
        onRemove={(i) => { void backend!.remove(i).then(() => list(backend!), () => setSlotError(true)); }} />}

      {free && (
        <header className="hud">
          {where === 'kingdom'
            ? <><p><b>{restored ? '石磨鎮已經寫回地圖' : `往${way?.dir ?? '北'}方走，找到石磨鎮`}</b>
                {!restored && way && <span>還有大約 {way.km} 公里</span>}</p>
                {travel && <small>北緯 {degree(travel.lat)}　{travel.lon < 0 ? '西' : '東'}經 {degree(travel.lon)}　{travel.terrain}</small>}</>
            : <p><b>{zone.name}</b><span>{goal ? goal.objective : '可以四處走走，或回到大地圖'}</span></p>}
        </header>
      )}
      {free && save && (
        <nav className="tools">
          <button type="button" onClick={() => { act({ type: 'tick' }); setOverlay({ kind: 'nest' }); }}>{STAGE_NAME[save.dragon.stage]} {levelOf(save.dragon.xp)} 級{wants && <b>！</b>}</button>
          <button type="button" onClick={() => setOverlay({ kind: 'book' })}>正誤錄{missed.length > 0 && <b>{missed.length}</b>}</button>
          {where === 'zone' ? <button type="button" onClick={goKingdom}>離開鎮上</button> : <button type="button" onClick={() => setOverlay({ kind: 'map' })}>攤開地圖</button>}
        </nav>
      )}
      <Stick hidden={!free} />
      {free && where === 'zone' && near && (
        <button type="button" className="act" onClick={touch}>{near.kind === 'npc' ? `和${near.name}說話` : near.kind === 'foe' ? `靠近${near.name}` : `查看${near.name}`}</button>
      )}
      {free && where === 'kingdom' && place && (here
        ? <button type="button" className="act" onClick={() => goZone()}>走進{place.name}</button>
        : <button type="button" className="act" onClick={() => {
            const from = place.name === home.name ? target : home;
            setOverlay({ kind: 'survey', place: place.name, picked: [], q: surveyQuestion(kingdom, from, place, grade, Math.random) });
          }}>{save!.progress.surveyed.includes(place.name) ? '再測量一次' : `測繪${place.name}`}</button>)}
      {free && <output className="fps">{fps} FPS</output>}
      {toast && o?.kind !== 'battle' && <p key={toast.id} className={overlay ? 'toast low' : 'toast'} role="status">{toast.text}</p>}

      {o?.kind === 'story' && <StoryPanel key={o.at} at={o.at} until={o.until}
        onAt={(id) => keep(id)} onAnswer={(id, choice) => cheer(act({ type: 'answer', id, choice }).gains)}
        onBattle={(f, next) => fight({ foe: f, object: null, next })} onFlag={(flag) => act({ type: 'flag', flag })}
        onStop={() => { keep(null, told.beat + 1); setOverlay(null); }}
        onEnding={(ending) => { cheer(act({ type: 'ending', chapter: CHAPTER, ending }).gains); setOverlay(null); world!.zoneScene.restore(); }} />}
      {o?.kind === 'talk' && <Bubble key={o.line} who={o.o.name} art={o.o.kind === 'npc' ? o.o.sprite : undefined} text={o.o.talk![o.line]!}
        onNext={() => setOverlay(o.line + 1 < o.o.talk!.length ? { ...o, line: o.line + 1 } : null)} />}
      {o?.kind === 'ask' && foe && (
        <section className="sheet low">
          <h2>{foe.name}</h2><p>{foe.intro}</p>
          {isTooHard(foe.level, grade) && <p className="note"><b>太難</b>　牠的程度比你高。落敗也不會失去任何東西。</p>}
          <div className="row"><button type="button" className="quiet" onClick={() => setOverlay(null)}>先繞開</button>
            <button type="button" className="go" onClick={() => fight({ foe: foe.id, object: o.o.id, next: null })}>{isTooHard(foe.level, grade) ? '還是要試' : '替牠校銘'}</button></div>
        </section>
      )}
      {o?.kind === 'battle' && world && save && <BattlePanel foe={foeById(o.fight.foe)} grade={grade} time={save.settings.time} world={world}
        team={teamFor(o.fight.foe)} seen={save.progress.seen} friend={save.progress.restored.includes(o.fight.foe)}
        onAnswer={(q: Question, choice) => act({ type: 'answer', id: q.id, choice }).gains}
        onWin={() => { const { gains } = act({ type: 'win', foe: o.fight.foe }); if (o.fight.next) keep(o.fight.next); return gains; }}
        onEnd={(won) => endFight(o.fight, won)} />}
      {o?.kind === 'survey' && (
        <section className="sheet low">
          <p className="count">測繪{o.place}　這裡的故事還沒寫好，先替地圖量一量</p>
          <h2 className="ask">{o.q.prompt}</h2>
          <Choices choices={o.q.choices} answer={o.q.answer} picked={o.picked} done={o.picked.includes(o.q.answer)} onPick={(i) => setOverlay({ ...o, picked: [...o.picked, i] })} />
          {o.picked.includes(o.q.answer) && <p className="why">{o.q.explanation}</p>}
          <button type="button" className={o.picked.includes(o.q.answer) ? 'go' : 'quiet'} onClick={() => { if (o.picked.includes(o.q.answer)) cheer(act({ type: 'survey', place: o.place }).gains); setOverlay(null); }}>
            {o.picked.includes(o.q.answer) ? '記在地圖上' : '先不量'}</button>
        </section>
      )}
      {o?.kind === 'nest' && save && book.current && <Nest save={save} state={book.current.state} friends={foes.filter((f) => save.progress.restored.includes(f.id))}
        act={(a) => { const r = act(a); cheer(r.gains); return r; }}
        onPractice={(f) => fight({ foe: f.id, object: null, next: null })}
        onEvolve={() => { const from = save.dragon.stage, { gains } = act({ type: 'evolve' }); if (gains.stage) setOverlay({ kind: 'evolve', from, to: gains.stage }); }}
        onClose={() => setOverlay(null)} />}
      {o?.kind === 'evolve' && <Evolve from={o.from} to={o.to} onDone={() => { if (where === 'zone') goZone(world!.zoneScene.where); else goKingdom(); }} />}
      {o?.kind === 'book' && (
        <section className="sheet"><h2>正誤錄</h2>
          <div className="scroll">{missed.length === 0 ? <p>這裡會收錄你念錯過的字。現在是空白的。</p> : <><p className="soft">再遇到同一題並答對，就會從這裡劃掉。</p>{missed.map((q) => (
            <article key={q.id}><p>{q.prompt}</p><p><b>{q.right}</b></p><p className="soft">{q.explanation}</p></article>))}</>}</div>
          <button type="button" className="go" onClick={() => setOverlay(null)}>闔上</button></section>
      )}
      {o?.kind === 'map' && travel && (
        <section className="sheet map"><div className="scroll" ref={(el) => {
          // 打開時把自己放在畫面中央
          if (el && !el.dataset.ready) { el.dataset.ready = '1'; const m = el.firstElementChild as HTMLElement; el.scrollTo(m.offsetWidth * travel.at[0] / kingdom.size[0] - el.clientWidth / 2, m.offsetWidth * travel.at[1] / kingdom.size[0] - el.clientHeight / 2); }
        }}><div className="sheetmap"><img src={mapImage} alt="洛恩王國全圖" />
          <i style={{ left: `${(travel.at[0] / kingdom.size[0]) * 100}%`, top: `${(travel.at[1] / kingdom.size[1]) * 100}%` }} aria-label="你在這裡" /></div></div>
          <button type="button" className="go" onClick={() => setOverlay(null)}>收起地圖</button></section>
      )}
      {where !== 'title' && book.current?.state === 'conflict' && (
        <section className="sheet low top"><h2>另一台裝置有新的進度</h2>
          <p>這本書在別的地方又往後翻了。要從哪一份繼續？沒選的那一份會被蓋掉。</p>
          <p className="soft">這裡：{levelOf(save!.dragon.xp)} 級　另一份：{levelOf(book.current.other!.dragon.xp)} 級</p>
          <div className="row"><button type="button" className="quiet" onClick={() => void book.current!.keepMine()}>用這裡的</button>
            <button type="button" className="go" onClick={backToTitle}>用另一份</button></div></section>
      )}
    </main>
  );
}
