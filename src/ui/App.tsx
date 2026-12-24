/** 可玩的第一段：大地圖 → 石磨鎮〈牆上的數字〉。試玩版不存檔，正式存檔走 server action */
import { useEffect, useRef, useState } from 'react';
import mapImage from '../../assets/maps/kingdom.webp';
import type { Question, ZoneObject } from '../content/schema.ts';
import { isTooHard, type TimeMode } from '../engine/foe.ts';
import { bearing } from '../engine/map.ts';
import { surveyQuestion, type SurveyQuestion } from '../engine/survey.ts';
import { BattlePanel } from './BattlePanel.tsx';
import { foeById, foes, kingdom, places, story, terrain, zone } from './content.ts';
import { Choices } from './Quiz.tsx';
import { Stick } from './Stick.tsx';
import { Bubble, StoryPanel } from './StoryPanel.tsx';
import { World } from './world/index.ts';
import { hold, on, type PlaceMark, type Travel } from './world/link.ts';

type Fight = { foe: string; object: string | null; next: string | null };
type Overlay =
  | { kind: 'story'; at: string; until?: string | undefined }
  | { kind: 'talk'; o: ZoneObject; line: number }
  | { kind: 'ask'; o: ZoneObject }
  | { kind: 'battle'; fight: Fight }
  | { kind: 'survey'; q: SurveyQuestion; picked: number[]; place: string }
  | { kind: 'book' } | { kind: 'map' };

const home = kingdom.center;
const degree = (v: number) => { const m = Math.round(Math.abs(v) * 60); return `${Math.floor(m / 60)}°${String(m % 60).padStart(2, '0')}′`; };

export function App() {
  const stage = useRef<HTMLDivElement>(null);
  const [world, setWorld] = useState<World | null>(null);
  const [failed, setFailed] = useState(false);
  const [where, setWhere] = useState<'title' | 'kingdom' | 'zone'>('title');
  const [grade, setGrade] = useState(3);
  const [time, setTime] = useState<TimeMode>('standard');
  const [overlay, setOverlay] = useState<Overlay | null>(null);
  const [near, setNear] = useState<ZoneObject | null>(null);
  const [place, setPlace] = useState<PlaceMark | null>(null);
  const [travel, setTravel] = useState<Travel | null>(null);
  const [fps, setFps] = useState(0);
  const [beat, setBeat] = useState(0);
  const [restored, setRestored] = useState(false);
  const [missed, setMissed] = useState<Question[]>([]);
  const [surveyed, setSurveyed] = useState<string[]>([]);
  const calmed = useRef<string[]>([]);
  const at = useRef<[number, number]>([home.at[0], home.at[1] + 16]);
  const walked = useRef<[number, number][]>([]);

  useEffect(() => {
    let alive = true;
    World.boot(stage.current!).then((w) => { if (alive) setWorld(w); }, (e: unknown) => { console.error('世界啟動失敗', e); setFailed(true); });
    const off = [on('near', setNear), on('place', setPlace), on('fps', (f) => setFps(Math.round(f))),
      on('travel', (t) => {
        setTravel(t); at.current = t.at;
        const last = walked.current.at(-1);
        if (!last || Math.hypot(last[0] - t.at[0], last[1] - t.at[1]) > 30) walked.current.push(t.at);
      })];
    return () => { alive = false; off.forEach((f) => f()); };
  }, []);
  useEffect(() => { hold.on = overlay !== null; }, [overlay]);

  const goKingdom = () => { world!.kingdom({ kingdom, terrain, at: at.current, walked: walked.current, places }); setNear(null); setOverlay(null); setWhere('kingdom'); };
  const goZone = () => {
    world!.zone({ zone, foes, childGrade: grade, restored, calmed: calmed.current, at: null });
    setPlace(null); setOverlay(null); setWhere('zone');
  };
  const goal = zone.beats[beat];
  useEffect(() => { if (world && where === 'zone') world.zoneScene.point(goal?.object ?? null); }, [world, where, beat]);

  const fight = (f: Fight) => {
    void world!.battle({ foe: foeById(f.foe), scene: zone.id, height: Math.round(stage.current!.clientHeight * 0.45) })
      .then(() => setOverlay({ kind: 'battle', fight: f }));
  };
  const endFight = (f: Fight, won: boolean) => {
    world!.endBattle();
    if (won && f.object) { calmed.current = [...new Set([...calmed.current, f.object])]; world!.zoneScene.calm(f.object); }
    if (won && f.next) return setOverlay({ kind: 'story', at: f.next });
    // 劇情戰落敗：從開戰前再來一次，不必重讀整封信
    if (f.next) return setOverlay({ kind: 'story', at: 'n09' });
    setOverlay(null);
  };
  const act = () => {
    if (!near) return;
    if (goal && near.id === goal.object) return setOverlay({ kind: 'story', at: goal.at, until: goal.until });
    if (near.kind === 'foe') return setOverlay({ kind: 'ask', o: near });
    if (near.talk) setOverlay({ kind: 'talk', o: near, line: 0 });
  };

  const free = overlay === null && where !== 'title';
  const target = kingdom.regions.flatMap((r) => r.stops).find((s) => s.name === zone.name)!;
  const way = travel ? bearing(kingdom.geo, travel.at, target.at) : null;
  const here = place?.name === zone.name;
  const o = overlay;
  const foe = o?.kind === 'ask' ? foeById(o.o.foe!) : null;

  return (
    <main className="phone">
      <div ref={stage} className="stage" />
      {where === 'title' && (
        <section className="title" style={{ backgroundImage: `linear-gradient(#ecdcb400 30%, #ecdcb4 62%), url(${mapImage})` }}>
          <div>
            <h1>幼龍養成冒險記</h1>
            <p>你翻開一本空白的書，跌進了書裡的王國。</p>
            <fieldset><legend>讀者程度</legend>{[3, 4, 5].map((g) => (
              <label key={g}><input type="radio" name="grade" checked={grade === g} onChange={() => setGrade(g)} />{'三四五'[g - 3]}年級</label>))}</fieldset>
            <fieldset><legend>作答時間</legend>{([['standard', '標準'], ['relaxed', '加長'], ['off', '不限時']] as const).map(([v, t]) => (
              <label key={v}><input type="radio" name="time" checked={time === v} onChange={() => setTime(v)} />{t}</label>))}</fieldset>
            {failed ? <p className="note">這台裝置無法啟動遊戲畫面，請換一個瀏覽器再試。</p>
              : <button type="button" className="go" disabled={!world} onClick={goKingdom}>{world ? '翻開第一頁' : '準備中…'}</button>}
            <p className="soft">試玩版：第一章〈{story.title}〉，進度不會保存</p>
          </div>
        </section>
      )}

      {free && (
        <header className="hud">
          {where === 'kingdom'
            ? <><p><b>{restored ? '石磨鎮已經寫回地圖' : `往${way?.dir ?? '北'}方走，找到石磨鎮`}</b>
                {!restored && way && <span>還有大約 {way.km} 公里</span>}</p>
                {travel && <small>北緯 {degree(travel.lat)}　{travel.lon < 0 ? '西' : '東'}經 {degree(travel.lon)}　{travel.terrain}</small>}</>
            : <p><b>{zone.name}</b><span>{goal ? goal.objective : '可以四處走走，或回到大地圖'}</span></p>}
        </header>
      )}
      {free && (
        <nav className="tools">
          <button type="button" onClick={() => setOverlay({ kind: 'book' })}>正誤錄{missed.length > 0 && <b>{missed.length}</b>}</button>
          {where === 'zone' ? <button type="button" onClick={goKingdom}>離開鎮上</button> : <button type="button" onClick={() => setOverlay({ kind: 'map' })}>攤開地圖</button>}
        </nav>
      )}
      <Stick hidden={!free} />
      {free && where === 'zone' && near && (
        <button type="button" className="act" onClick={act}>{near.kind === 'npc' ? `和${near.name}說話` : near.kind === 'foe' ? `靠近${near.name}` : `查看${near.name}`}</button>
      )}
      {free && where === 'kingdom' && place && (here
        ? <button type="button" className="act" onClick={goZone}>走進{place.name}</button>
        : <button type="button" className="act" onClick={() => {
            const from = place.name === home.name ? target : home;
            setOverlay({ kind: 'survey', place: place.name, picked: [], q: surveyQuestion(kingdom, from, place, grade, Math.random) });
          }}>{surveyed.includes(place.name) ? '再測量一次' : `測繪${place.name}`}</button>)}
      {free && <output className="fps">{fps} FPS</output>}

      {o?.kind === 'story' && <StoryPanel key={o.at} at={o.at} until={o.until}
        onBattle={(f, next) => fight({ foe: f, object: null, next })} onFlag={() => {}}
        onStop={() => { setBeat((b) => b + 1); setOverlay(null); }}
        onEnding={() => { setBeat(zone.beats.length); setRestored(true); setOverlay(null); world!.zoneScene.restore(); }} />}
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
      {o?.kind === 'battle' && world && <BattlePanel foe={foeById(o.fight.foe)} grade={grade} time={time} world={world}
        onMiss={(q) => setMissed((m) => (m.some((e) => e.id === q.id) ? m : [...m, q]))} onEnd={(won) => endFight(o.fight, won)} />}
      {o?.kind === 'survey' && (
        <section className="sheet low">
          <p className="count">測繪{o.place}　這裡的故事還沒寫好，先替地圖量一量</p>
          <h2 className="ask">{o.q.prompt}</h2>
          <Choices choices={o.q.choices} answer={o.q.answer} picked={o.picked} done={o.picked.includes(o.q.answer)} onPick={(i) => setOverlay({ ...o, picked: [...o.picked, i] })} />
          {o.picked.includes(o.q.answer) && <p className="why">{o.q.explanation}</p>}
          <button type="button" className={o.picked.includes(o.q.answer) ? 'go' : 'quiet'} onClick={() => { if (o.picked.includes(o.q.answer)) setSurveyed((v) => [...new Set([...v, o.place])]); setOverlay(null); }}>
            {o.picked.includes(o.q.answer) ? '記在地圖上' : '先不量'}</button>
        </section>
      )}
      {o?.kind === 'book' && (
        <section className="sheet"><h2>正誤錄</h2>
          <div className="scroll">{missed.length === 0 ? <p>這裡會收錄你念錯過的字。現在還是空白的。</p> : missed.map((q) => (
            <article key={q.id}><p>{q.prompt}</p><p><b>{q.choices![q.answer as number]}</b></p><p className="soft">{q.explanation}</p></article>))}</div>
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
    </main>
  );
}
