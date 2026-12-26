import { available, practiceSet } from '../../assets/gentle/quiz.ts';
import { gentle } from '../../assets/gentle/mode.ts';
import { battleCue } from '../../assets/gentle/trials.ts';
import { gentleName, gentleText, shownMoves } from '../../assets/gentle/display.ts';
/** 喚名戰（docs/battle.md）：上方血量與真名，下方星星、計時、題目與技能 */
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { gradeOf, levelAt } from '../engine/reach.ts';
import { HAND, handFor, handTurn } from '../engine/duel-hand.ts';
import { KIND_SUBJECT } from '../engine/foe.ts';
import { judge, type Hand } from '../engine/hands-core.ts';
import { isLost } from '../engine/gen.ts';
import { Hands } from './Hands.tsx';
import type { Foe, Question } from '../content/schema.ts';
import { BREATH, breathOf, type Breath } from '../engine/breath.ts';
import { partnerTurn } from '../../assets/battle/trials/partner.ts';
import { forecast } from '../../assets/battle/trials/forecast.ts';
import { SKILL_ART } from './art-list.ts';
import { airText } from './flow.ts';
import { Challenge } from '../../assets/battle/encounters/Challenge.tsx';
import { CHAIN, charged, hintChoice, equippedTime, spellsOf, callName, canCall, tilesOf, mixedDraw, lostDue, gradeLabel, difficultyLabel, difficultyRange, heal, answer, clueOf, opening, canUse, cast, costOf, draw, inscriptionOf, intentOf, NAME_ROW, rowsOf, steady, newDuel, PLAYER_HP, timeout, type Duel, type Skill, type Start, type Team } from '../engine/duel.ts';
import { speedBonus, timeLimit } from '../engine/foe.ts';
import { BERRY, type Gains, type GameAction, type Result } from '../save/actions.ts';
import type { SaveData, TimeMode } from '../save/types.ts';
import { sound } from './audio.ts';
import type { Reviews, Units } from '../engine/study.ts';
import { foes, lookup, owedQuestions, questionsFor, recalled, toldIn } from './content.ts';
import { OddButton } from './OddButton.tsx';
import { outfitFromPerks, wornItems } from './battle-art.ts';
import { Fitting, racks } from './Fitting.tsx';
import { NameCall } from './NameCall.tsx';
import { Ask } from './Ask.tsx';
import { Choices, useShuffled } from './Quiz.tsx';
import { DragonXP, Grown, Loot, useUrls, useWas } from './Reward.tsx';
import { StarRow, VitalBar } from '../../assets/ui/kit.tsx';
import { dataUri } from './world/figures.ts';
import type { World } from './world/index.ts';

function SpellBook({ duel, rules, spells, lacks, paused, choose, close }: {
  duel: Duel; rules: Parameters<typeof cast>[2]; spells: Breath[]; lacks: Breath; paused: boolean;
  choose: (air: Breath) => void; close: () => void;
}) {
  const rows = spells.map(air => ({ air, ...forecast(duel, rules, air) }));
  const icons = useUrls(rows.map(row => SKILL_ART[row.icon]!));
  return <div className="spellbook" role="group" aria-label="選一種龍息" onKeyDown={e => { if (e.key === 'Escape') close(); }}>
    <div className="spell-head">選一種龍息 {paused && <small>沙漏暫停</small>}<button type="button" onClick={close}>收起</button></div>
    {rows.map(({ air, name, dealt, effect }, i) => <button className="spell-choice" key={air} type="button"
      style={{ borderLeftColor: BREATH[air].color }} onClick={() => choose(air)}>
      <i aria-hidden="true">{icons[i] ? <img src={icons[i]} alt="" /> : BREATH[air].name[0]}</i>
      <b>{name}{air === lacks && <em>牠缺的</em>}{duel.team.attuned?.includes(air) && <em>本命</em>}</b>
      <strong>{dealt} 點</strong><span>{effect}</span>
    </button>)}
  </div>;
}

const SKILLS: readonly { id: Skill; name: string }[] = [{ id: 'guard', name: '守護' }, { id: 'breath', name: '龍息' }, { id: 'combo', name: '合擊' }];

export function BattlePanel({ command, dress, road, growth, foe, grade, reach, time, world, team, tools, seen, wrong, story = {}, study, friend, part, rite, regalia, deck, start, voice = false, onEnd, onQuit, onAnswer, onWin, onUse }: {
  /** 打到一半不打了：again 是從頭再打一次。都當作沒打過這一場，只有答過的題留著 */ onQuit: (again: boolean) => void;
  /** 正式遊戲由存檔管理，獨立試打可不傳入。 */
  command?: { auto: boolean; change: (on: boolean) => void };
  /** 戰前換裝直接穿在存檔裡；路上的殘影不換 */ dress?: { save: SaveData; act: (a: GameAction) => Result };
  /** 設定裡開著英文配音 */ voice?: boolean; /** 旅途上的殘影，只在本場練習。 */ road?: boolean; /** 幼龍的名字與目前累計經驗 */ growth: { name: string; xp: number };
  foe: Foe; grade: number; /** 這一科的程度；題目照它混不同年級 */ reach?: number; time: TimeMode; world: World; team: Team; seen: Readonly<Record<string, number>>; /** 錯題本 */ wrong: readonly string[]; /** 讀過的故事 */ story?: Readonly<Record<string, { ending: string | null }>>; /** 各單元練得如何、隔幾天要再遇到的題 */ study?: { units: Units; review: Reviews; today: string };
  /** 已經復名、只是來練習的夥伴 */
  /** 分好幾場才念得完，這一場贏了要寫的話 */ part?: string | undefined; /** 替禮甲喚名（Codex：regalia.ts） */ regalia?: boolean; friend: boolean; /** 解咒戰或心石試煉 */ rite?: 'curse' | 'heart' | undefined; /** 這兩種戰鬥自己準備題目 */ deck?: (() => Question[]) | undefined; /** 餘燼、保留的真名、來幫忙的夥伴 */ start: Start;
  /** back 為這一場念回的真名比例，missed 為答錯的題 */ onEnd: (won: boolean, back: number, missed: Question[]) => void; /** 動手題沒有選項，改交寫下的 text */ onAnswer: (q: Question, choice: number, text?: string) => Gains; onWin: () => Gains;
  /** 行囊裡可用的提示用品與熱湯；onUse 用掉一個，成功才回傳 true */
  tools: { hint: number; heal: number }; onUse: (kind: 'hint' | 'heal') => boolean;
}) {
  const pool = useRef<Question[] | null>(null);
  pool.current ??= practiceSet(deck?.() ?? questionsFor(foe, seen, wrong, story, reach, study?.units));
  /** 補對過、隔了幾天該再遇到的題：不另外說，混在平常的題裡 */
  const owed = useRef<Question[] | null>(null);
  owed.current ??= rite || deck || !study ? [] : practiceSet(owedQuestions(foe, study.review, seen, study.today));
  const known = useRef(friend).current; // 勝利後 friend 會變，本場以開戰時為準
  const used = useRef(new Set<string>()), missed = useRef<Question[]>([]);
  const opened = useRef(start).current;
  const lostTurn = useRef(Math.floor(Math.random() * 3)).current;
  /** 讀過的路邊故事，或聽過的海語：大約兩場遇到一題，和消失題錯開 */
  const recallTurn = useRef(Math.random() < 0.5 ? 3 : -1).current, memory = useRef<Question[] | null>(null);
  memory.current ??= rite || deck ? [] : practiceSet(recalled(foe, story));
  /** 和消失題、讀過的故事錯開 */
  const owedTurns = [lostTurn === 1 ? 2 : 1, 4];
  const mixed = useRef<ReturnType<typeof mixedDraw> | null>(null);
  if (rite === 'curse') mixed.current ??= mixedDraw(pool.current, id => lookup(id)?.subject);
  const depth = reach === undefined ? foe.level : levelAt(reach);
  /** 五年級以上，一場一題動手題。解咒、試煉和路上的殘影不出 */
  const handAt = useRef(rite || deck || road ? -1 : handTurn(Math.max(grade, depth), lostTurn, Math.random)).current;
  const [task, setTask] = useState<Hand | undefined>(undefined), [draft, setDraft] = useState<string | null>(null);
  const next = (d: Duel) => {
    if (mixed.current) return mixed.current(d.difficulty);
    const n = used.current.size, due = n === owedTurns[0] || n === owedTurns[1] ? owed.current!.shift() : undefined;
    if (due) { used.current.add(due.id); return due; }
    const back = n === recallTurn ? memory.current! : [];
    const q = draw(rite ? pool.current! : back.length > 0 ? back : lostDue(pool.current!, used.current, lostTurn, isLost), used.current, d.difficulty, Math.random);
    used.current.add(q.id);
    return q;
  };
  const pet = growth.name;
  const [duel, setDuel] = useState<Duel>(() => newDuel(foe.hp, team, opened));
  const [q, setQ] = useState<Question>(() => next(newDuel(foe.hp)));
  const [picked, setPicked] = useState<number | null>(null);
  const [intro, setIntro] = useState(!road);
  const [over, setOver] = useState<'won' | 'lost' | null>(null);
  const [note, setNote] = useState('');
  const [got, setGot] = useState({ xp: 0, berries: 0, coins: 0, level: 0, items: [] as string[], air: undefined as Gains['air'] });
  const [free, setFree] = useState(team.perks.hint);
  const [struck, setStruck] = useState<number[]>([]);
  /** 正在挑要吐哪一種氣息 */
  const [casting, setCasting] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const [trialAuto, setTrialAuto] = useState(true);
  const assisted = command?.auto ?? trialAuto;
  const setAssisted = command?.change ?? setTrialAuto;
  const [ordered, setOrdered] = useState(false);
  /** 正在問要不要離開；沙漏停著等 */
  const [leaving, setLeaving] = useState(false);
  // 夥伴出招演到一半也能接手，演完時要看當下是誰在指揮
  const auto = useRef(assisted); auto.current = assisted;
  const gain = (g: Gains) => setGot((s) => ({ xp: s.xp + g.xp, berries: s.berries + g.berries, coins: s.coins + g.coins, level: g.level ?? s.level, items: [...s.items, ...g.items], air: g.air ?? s.air }));
  const why = useRef<HTMLParagraphElement>(null);
  // 題目太長時：先縮小行距（1），再把戰鬥畫面往上推（2），還放不下才提示往下滑
  const sheet = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState<{ q: string; step: number }>({ q: q.id, step: 0 });
  const step = fit.q === q.id ? fit.step : 0;
  const [slid, setSlid] = useState(''), [more, setMore] = useState(false);
  /** 附圖載入後高度才確定，要再量一次 */
  const [, setDrawn] = useState('');
  // 每一題都從頭讀起，不留在上一題捲到的位置
  useLayoutEffect(() => { sheet.current?.scrollTo(0, 0); }, [q.id]);
  const s = useShuffled(q.id, q.choices ?? [], q.answer as number);
  const plain = timeLimit(q.difficulty, q.prompt.length + (q.choices ?? []).join('').length, grade, time, !!q.figure), base = plain && plain * (task ? HAND.time : 1), limit = equippedTime(base, team.perks.time);
  const [left, setLeft] = useState(limit ?? 0);
  const told = toldIn(q, story);
  const late = limit !== null && left <= 0;
  /** 正在想真名：沙漏停下來等 */
  const [calling, setCalling] = useState<string[] | null>(null), [named, setNamed] = useState(false), [luck] = useState(Math.random);
  const live = !intro && !over && picked === null && !calling;
  const scene = world.battleScene;
  useLayoutEffect(() => {
    const el = sheet.current;
    if (!el || !live) return;
    const over = el.scrollHeight > el.clientHeight + 2;
    if (over && step < 2) setFit({ q: q.id, step: step + 1 }); else setMore(over);
  });
  const [fitting, setFitting] = useState(false);
  const outfit = team.equipment ?? outfitFromPerks(team.perks), dressed = JSON.stringify(outfit);
  useEffect(() => { scene.equip(wornItems(outfit)); }, [scene, dressed]);
  // 還沒開戰就換了裝備：用新的能力重新準備這一場
  useEffect(() => { if (!intro) return; const d = newDuel(foe.hp, team, opened); setDuel(d); setShown(d); setFree(team.perks.hint); }, [dressed]);
  const [playing, setPlaying] = useState(false);
  // 引擎立即結算。上方銘文與體力等到命中才改，若同回合反擊則分兩次顯示。
  const [shown, setShown] = useState(duel);
  const bars = playing ? shown : duel;
  useEffect(() => { scene.syncWard(bars.shield && !intro && !over); }, [scene, bars.shield, intro, over]);
  const hpWas = useWas(bars.hp), foeWas = useWas(bars.foeHp), starsWas = useWas(duel.stars);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const play = (ms: number, done?: () => void) => {
    clearTimeout(timer.current);
    setShown(duel);
    setPlaying(true);
    const id = setTimeout(() => { setPlaying(false); done?.(); }, ms);
    timer.current = id;
    // 分頁切回來時，上一回合的動畫可能剛恢復，勿覆蓋新回合的數字。
    return (next: Duel) => { if (timer.current === id) setShown(next); };
  };
  const intent = intentOf(duel.turn, foe.period);
  // 解咒只借用墨漬鬼影外觀，不套用牠的招式。
  const rules = rite ? { period: foe.period, power: foe.power, kind: foe.kind } : foe;
  const chance = opening(duel, rules);
  const clue = rite ? undefined : clueOf(foe.id);
  const { attack, charge, heavy } = shownMoves(foe.id, foe.moves);
  const bonus = chance && ({
    slash: '答對多打 ' + chance.amount + ' 點',
    block: duel.hp === PLAYER_HP ? '' : '擋下可回復 ' + Math.min(PLAYER_HP - duel.hp, chance.amount) + ' 點',
    weaken: '大招減弱 ' + chance.amount + '%',
    breath: '龍息多打 ' + chance.amount + ' 點',
    combo: '合擊多打 ' + chance.amount + ' 點',
  })[chance.effect];
  const threat = timeout(duel, rules);
  const warning = duel.acted ? '牠喘了口氣' : intent === 'attack' ? `準備${attack}` : intent === 'charge' ? `${charge}，下回合${heavy}` : duel.shield ? `${heavy}！護盾已立好` : `${heavy}！會扣 ${threat.taken} 點體力`;

  useEffect(() => { setLeft(limit ?? 0); }, [q.id, limit]);
  useEffect(() => { if (!intro && !over && !playing) scene.stance(duel.acted ? 'attack' : intent); }, [intro, over, live, intent, duel.acted, playing]);
  useEffect(() => { if (picked !== null) why.current?.scrollIntoView({ block: 'nearest' }); }, [picked]);
  useEffect(() => {
    if (choosing || casting || leaving || playing || !live || limit === null || late) return;
    let last = performance.now();
    const t = setInterval(() => {
      const now = performance.now();
      if (!document.hidden) setLeft((v) => Math.max(0, v - Math.min(0.5, (now - last) / 1000)));
      last = now;
    }, 100);
    return () => clearInterval(t);
  }, [live, limit, late, q.id, playing, casting, choosing, leaving]);
  useEffect(() => {
    if (!late || !live) return;
    setCasting(false); setChoosing(false);
    const r = timeout(duel, rules);
    if (r.taken || r.blocked) {
      const show = play(520);
      scene.strike(r.taken, r.blocked, intent === 'heavy', () => show(r.next));
      sound.play(...battleCue(gentle(), r.blocked ? 'guard' : 'hurt', 0.14));
    }
    setDuel(r.next);
    setNote(intent === 'charge' ? '沙漏漏完了，牠還在蓄力。題目還在，慢慢想。' : '沙漏漏完了，牠搶先出手。題目還在，慢慢想。');
    if (r.next.hp <= 0) setOver('lost');
  }, [late]);
  useEffect(() => { if (over === 'won') { gain(onWin()); const t = setTimeout(() => scene.restore(), playing ? 1380 : 200); return () => clearTimeout(t); } return undefined; }, [over]);

  const pick = (i: number) => {
    if (choosing || casting || playing || picked !== null) return;
    const right = i === s.answer, r = answer(duel, right, q, rules, late ? 0 : speedBonus(left, limit), task ? HAND.power : 1);
    // 營火邊回頭看的是四選一；動手題已經記進錯題本
    if (!right && !task) missed.current.push(q);
    setCasting(false);
    setPicked(i); setDuel(r.next); setNote('');
    gain(task ? onAnswer(q, -1, draft!) : onAnswer(q, q.choices!.indexOf(s.choices[i]!)));
    const counter = r.taken || r.blocked;
    const show = play(right && counter ? 1040 : 480);
    if (right) {
      scene.slash(r.dealt, () => show({ ...duel, foeHp: r.next.foeHp }));
      sound.play(...battleCue(gentle(), 'slash', 0.165));
    }
    if (counter) {
      scene.strike(r.taken, r.blocked, intent === 'heavy', () => show(r.next), right ? 700 : 0);
      sound.play(...battleCue(gentle(), r.blocked ? 'guard' : 'hurt', right ? 0.84 : 0.14));
    }
    if (r.burnt) { scene.singe(r.burnt); if (!right) show(r.next); }
  };
  const advance = (d: Duel) => {
    let h: Hand | undefined;
    if (used.current.size === handAt) {
      for (let tries = 0; tries < 4; tries++) {
        const candidate = handFor(KIND_SUBJECT[foe.kind], Math.max(5, depth), d.difficulty, Math.random);
        if (available(candidate)) { h = candidate; break; }
      }
    }
    if (h) used.current.add(h.id);
    setLeft(limit ?? 0); setPicked(null); setStruck([]); setNote(''); setCasting(false); setOrdered(false); setTask(h); setDraft(null);
    setQ(h ? { id: h.id, unitId: h.unitId, type: 'choice', difficulty: h.difficulty, prompt: h.prompt, choices: [], answer: -1, explanation: h.explanation, status: 'published' } as Question : next(d));
  };
  const enhanced = charged(duel);
  const turn = assisted && !ordered && picked !== null ? partnerTurn(duel, rules) : undefined;
  const plan = typeof turn === 'string' ? undefined : turn;
  const forward = () => {
    if (playing) return;
    if (duel.foeHp <= 0) return setOver('won');
    if (duel.hp <= 0) return setOver('lost');
    if (plan) return use(plan.skill, plan.skill === 'breath' ? plan.air : undefined, true);
    advance(duel);
  };
  const lacks = breathOf(foe.kind), spells = spellsOf(duel.team, lacks);
  const short = (id: Skill) => {
    if (id === 'guard' && duel.shield) return '盾已立好';
    const cost = '★' + costOf(duel.team, id);
    if (!canUse(duel, id) || id === 'guard' || (id === 'breath' && spells.length > 1)) return cost;
    return cost + ' · ' + cast(duel, id, rules).dealt + '點';
  };
  const use = (skill: Skill, air: Breath = lacks, byPartner = false) => {
    setCasting(false);
    if (playing) return;
    const r = cast(duel, skill, rules, skill === 'breath' ? air : undefined);
    if (r.next === duel) return;
    setChoosing(false);
    if (picked !== null) setOrdered(true);
    const show = play(skill === 'combo' ? 1350 : skill === 'breath' ? 780 : 460,
      byPartner && r.next.foeHp > 0 ? () => { if (auto.current) advance(r.next); } : undefined);
    setDuel(r.next); sound.play(...battleCue(gentle(), skill));
    if (skill === 'guard') { scene.guard(enhanced); show(r.next); setNote((duel.team.solo ? `你舉起鍋蓋，擋在${pet}前面，能擋下一次攻擊。` : '希爾薇舉盾護住龍，能擋下一次攻擊。') + (enhanced ? '拿回 1 顆星。' : '')); }
    else {
      const hit = () => {
        show(r.next);
        const recovered = r.next.hp - duel.hp;
        if (recovered > 0) scene.recover(recovered);
      };
      if (skill === 'breath') {
        const preview = forecast(duel, rules, air);
        scene.breath(r.dealt, hit, air, enhanced);
        setNote(`${enhanced ? '加強' : ''}${preview.name}打了 ${r.dealt} 點。${preview.effect}。`);
      } else {
        const airs = duel.team.attuned ?? [];
        scene.combo(r.dealt, hit, airs, enhanced);
        setNote(`${duel.team.solo ? (gentle() ? `你喊一聲，${pet}使出合擊，` : `你喊一聲，和${pet}一起衝過去，`) : `希爾薇和${pet}使出${enhanced ? '加強' : ''}合擊，`}打了 ${r.dealt} 點！` + (airs.length ? airs.map(b => BREATH[b].name).join('、') + '一起發動。' : ''));
      }
    }
    if (r.next.foeHp <= 0) setOver('won');
  };
  const strike = () => {
    if (!live || playing || struck.length || s.choices.length <= 2) return;
    const wrong = hintChoice(s.choices.length, s.answer, Math.random);
    if (wrong === null) return;
    if (free > 0) setFree(free - 1); else if (!onUse('hint')) return;
    setStruck([wrong]);
  };
  const drink = () => {
    if (!live || playing) return;
    const after = heal(duel);
    if (after === duel || !onUse('heal')) return;
    setDuel(after);
    scene.recover(after.hp - duel.hp);
    setNote(`喝下熱湯，恢復 ${after.hp - duel.hp} 點體力。`);
  };
  const hints = free + tools.hint;
  const ready = SKILLS.some(k => canUse(duel, k.id));
  /** 切回手動馬上就能出招：答題中有星星可用，直接打開招式，不等下一題 */
  const swap = () => { setAssisted(!assisted); setCasting(false); setChoosing(assisted && live && ready); };
  const toggle = <button className="partner-switch" type="button" aria-pressed={assisted} onClick={swap}>{assisted ? '改成手動' : '交給夥伴'}</button>;
  const ended = duel.foeHp <= 0 || duel.hp <= 0;
  const planned = plan?.skill === 'breath' ? forecast(duel, rules, plan.air).name : plan?.skill === 'guard' ? '守護' : '合擊';
  const finishing = plan && cast(duel, plan.skill, rules, plan.skill === 'breath' ? plan.air : undefined).next.foeHp <= 0;
  const advice = ended ? '戰鬥結束' : ordered ? (playing ? '夥伴出招中' : '這回已出招')
    : plan ? (finishing ? '用' + planned + '收尾' : '換題時用' + planned) + (enhanced ? '（加強）' : '') : typeof turn === 'string' ? turn : '這回先存星星';
  const nameable = !choosing && !casting && !rite && live && !playing && canCall(duel, foe.hp);
  // 混進去的字整場不變，重開幾次也比對不出來
  const openName = () => setCalling(tilesOf(foe.inscription, duel.foeHp, foe.hp, foes.filter((f) => f.id !== foe.id).map((f) => f.inscription), steady(luck)));
  const shout = (said: string) => {
    const r = callName(duel, said, foe.inscription, foe);
    setCalling(null); setDuel(r.next);
    if (r.right) { setShown(r.next); setNamed(true); setOver('won'); return; }
    const show = play(520);
    scene.strike(r.taken, r.blocked, false, () => show(r.next));
    sound.play(...battleCue(gentle(), r.blocked ? 'guard' : 'hurt', 0.14));
    if (gentle()) setNote(r.blocked ? '名字還差一點，護盾擋下了這一回。' : `名字還差一點，這回少了 ${r.taken} 點體力。`);
    else setNote(r.blocked ? '那不是牠的名字！牠撲了過來，護盾替你們擋下這一擊。' : '那不是牠的名字！牠撲了過來。');
    if (r.next.hp <= 0) setOver('lost');
  };
  const name = gentleName(foe.id, foe.name);
  const companion = foe.friend && gentleName(foe.id, foe.friend);
  const text = inscriptionOf(foe.inscription, bars.foeHp, foe.hp);

  return (
    <div className="battle" data-fit={intro || over ? 0 : step} data-lost={intro || over || !isLost(q.id) ? undefined : picked === s.answer ? 'back' : 'gone'}>
      <div className="bars">
        <div className="bar"><span>{duel.team.solo ? '你和龍' : '騎士與龍'}{bars.shield && <em>盾</em>}</span><VitalBar compact label={duel.team.solo ? '你和龍的體力' : '希爾薇與龍的體力'} state={bars.hp > PLAYER_HP / 2 ? 'safe' : bars.hp > PLAYER_HP / 4 ? 'worn' : 'danger'} value={bars.hp} before={hpWas} max={PLAYER_HP} /></div>
        <div className="bar foe"><span>{name}</span>
          <button type="button" className={text.length > NAME_ROW ? 'words two' : 'words'} disabled={!nameable} onClick={openName} aria-label={`真名還差 ${text.filter((c) => !c.known).length} 個字${nameable ? '，點這裡喊出真名' : ''}`}>
            {text.map((c, i) => <b key={i} className={c.known ? 'known' : ''}>{c.known ? c.char : ''}</b>)}{nameable && <em>點空格，喊出真名</em>}</button>
          <VitalBar compact state="true" value={foe.hp - bars.foeHp} before={foe.hp - foeWas} max={foe.hp} /></div>
      </div>
      {!intro && !over && !playing && <p key={warning} className={intent === 'attack' || duel.acted ? 'warn' : 'warn hot'} role="status">{warning}{bonus && <small>{bonus}</small>}
        {(bars.burn > 0 || bars.chill > 0) && <small className="lingering">{[bars.burn ? '餘火 ' + bars.burn + ' 題' : '', bars.chill ? '冰霜減傷 ' + bars.chill + ' 次' : ''].filter(Boolean).join(' · ')}</small>}</p>}
      {!over && <small className="exam">{gradeLabel(gradeOf(q.id) ?? depth)}</small>}
      {!intro && !over && !ended && !calling && <button type="button" className="quit" onClick={() => setLeaving(true)}>離開・重來</button>}
      {leaving && !over && !ended && <section className="desk ask-quit" role="dialog" aria-modal="true" aria-labelledby="quit">
        <h2 id="quit">先不打了嗎？</h2>
        <div className="scroll"><p>{road ? '影子會退回霧裡，你們留在原地，不用回城鎮。' : rite ? '這一場就當作沒打過，隨時可以再來。' : known ? `${companion}說沒關係，想練習的時候再來。` : `${name}會留在這裡等你們，這一場就當作沒打過。`}</p>
          <p className="soft">行囊裡的東西一樣都不會少。答過的題還是會記著。</p></div>
        <button type="button" className="go" onClick={() => setLeaving(false)}>繼續打</button>
        <div className="row"><button type="button" className="quiet" onClick={() => onQuit(false)}>先離開</button><button type="button" className="quiet" onClick={() => onQuit(true)}>從頭再打</button></div>
      </section>}
      <section className="desk" inert={leaving && !over && !ended}>
        {intro ? (
          fitting && dress ? <Fitting {...dress} onDone={() => setFitting(false)} /> : <><div className="after"><h2>{name}</h2>
            <Challenge foe={foe} difficulty={difficultyRange(pool.current)} mixed={rite === 'curse'} />
            <p>{known ? `${companion}想陪你練習。輸贏都沒關係。` : opened.times > 0 ? `牠停下來，看了你一眼。牠記得你${opened.kept > 0 ? '，也記得你幫牠找回的那幾個字' : ''}。` : gentleText(foe.intro)}</p>
            {opened.ally && <p className="note">{gentleText(opened.ally)}趕來支援：「第一下我幫你們擋。」</p>}
            {opened.ember && <p className="note">帶著營火的餘燼上場，開場多 2 顆星，最多 5 顆。</p>}
            {clue && <p className="foe-clue">{gentleText(clue)}</p>}
            <p className="soft">{rite === 'heart' ? '每答對一題，石壁上的字就會亮起幾個。整句亮完，這一層就過了。' : rite ? '這裡只有難題。每答對一題，被刮掉的字就會浮現幾個。輸了也不會少掉任何東西，可以再試一次。' : team.solo ? '你答題，龍迎戰。答對能存星星，出招不占回合。' : '你答題，希爾薇和龍迎戰。答對能存星星，出招不占回合。'}</p></div>
            <div className="partner-row">{toggle}<span>{assisted ? '夥伴會出招，你來答題。' : '連對三題，下一招會更強。'}</span></div>
            <div className="row outfit-row">
              <button type="button" className="quiet" onClick={() => onQuit(false)}>先不打</button>
              {dress && racks(dress.save).length > 0 && <button type="button" className="quiet" onClick={() => setFitting(true)}>換裝備</button>}
              <button type="button" className="go" onClick={() => setIntro(false)}>{regalia ? '替禮甲喚名' : rite === 'heart' ? '開始試煉' : rite ? '開始解開詛咒' : '開始喚名'}</button>
            </div></>
        ) : road && over && !playing ? (
          <>
            <h2>{over === 'won' ? '影子想起了名字' : '影子退回霧裡'}</h2>
            {over === 'won' && <p className="whole">{rowsOf(foe.inscription).map((r) => <span key={r}>{r}</span>)}</p>}
            <p>{over === 'won' ? `路又亮了。${pet}拍了拍翅膀，等你跟上來。` : duel.team.solo ? `你拉著${pet}退開，喘了好幾口氣。下次再試一次。` : '希爾薇收劍，帶著龍回到你身邊。「先喘口氣。下次遇到牠，我們再一起念。」'}</p>
            <p className="soft">練習 {duel.answered} 題，答對 {duel.correct} 題{got.xp > 0 && `　經驗 +${got.xp}`}{got.air && `　${airText(got.air)}`}</p>
            <button type="button" className="go" onClick={() => onEnd(over === 'won', 0, missed.current)}>{over === 'won' ? '繼續趕路' : '回城鎮休息'}</button>
          </>
        ) : over && !playing ? (
          <><div className="after"><h2>{over === 'won' ? (regalia ? '禮甲想起了自己的名字' : rite === 'heart' ? '這一層過關了' : rite ? '詛咒解開了' : known ? '練習完成' : part ? '只念回了一部分' : '牠想起自己的名字了') : '先回營火邊'}</h2>
            {over === 'won' && <p className="whole">{rowsOf(foe.inscription).map((r) => <span key={r}>{r}</span>)}</p>}
            <p>{over === 'won' ? (known ? `${companion}高興地繞著你走了一圈。` : gentleText(part ?? foe.restored)) : duel.team.solo ? `你拉著${pet}退開，喘了好幾口氣。${rite === 'heart' ? '門還開著' : rite ? '那些字不會跑掉' : '牠的名字還在那裡'}，下次再來。你的東西一樣都沒有少。` : `希爾薇收劍，帶著龍回到你身邊。「先休息一下，${rite === 'heart' ? '門還開著' : rite ? '那些字不會跑掉' : '牠的名字還在那裡'}。」你的東西一樣都沒有少。`}</p>
            {named && <p className="note">你想出了剩下的字，大聲喊出牠的真名，牠立刻停了下來。</p>}
            <p className="soft">作答 {duel.answered} 題，答對 {duel.correct} 題</p>
            <p className="got">經驗 +{got.xp}{got.air && `　${airText(got.air)}`}{got.coins > 0 && `　金幣 +${got.coins}`}{got.level > 0 && `　${growth.name}升到 ${got.level} 級`}</p>
            {got.level > 0 && <Grown name={growth.name} stage={team.stage} level={got.level} />}
            <DragonXP size="result" xp={growth.xp} before={growth.xp - got.xp} />
            <Loot items={[...Array.from({ length: got.berries }, () => BERRY), ...got.items]} /></div>
            <button type="button" className="go" onClick={() => onEnd(over === 'won', 1 - duel.foeHp / foe.hp, missed.current)}>{over === 'won' ? '繼續' : '在火邊坐下'}</button></>
        ) : calling ? (
          <NameCall name={companion} text={foe.inscription} foeHp={duel.foeHp} max={foe.hp} clue={gentleText(foe.intro)} tiles={calling} onCall={shout} onBack={() => setCalling(null)} />
        ) : (
          <>
            <div className="status">
              <StarRow value={duel.stars} before={Math.min(starsWas, duel.stars)} ready={ready && (choosing || picked !== null)} />
              <span role="status" className={enhanced ? 'chain full' : 'chain'}>{enhanced ? '下招加強' : '加強 ' + duel.chain + '/' + CHAIN.need}</span>
              {choosing ? <button type="button" className="partner-switch" onClick={() => { setCasting(false); setChoosing(false); }}>回到題目</button>
                : picked !== null ? (ended ? null : toggle) : limit !== null
                ? <span className={late ? 'clock late' : 'clock'} role="timer"><i style={{ width: `${(left / limit) * 100}%` }} /><em>{late ? '時間到' : `${Math.ceil(left)} 秒`}</em></span>
                : <span className="soft">不限時</span>}
            </div>
            <div className="scroll" ref={sheet} inert={casting || choosing} onScroll={(e) => { if (e.currentTarget.scrollTop > 8) setSlid(q.id); }}>
              {note && <p className="note" role="status">{note}</p>}
              {live && ((hints > 0 && struck.length === 0 && s.choices.length > 2) || (tools.heal > 0 && duel.hp < PLAYER_HP)) && <div className="kit" inert={playing}>
                {hints > 0 && struck.length === 0 && s.choices.length > 2 && <button type="button" onClick={strike}>劃掉一個<small>{free > 0 ? `免費剩 ${free} 次` : `木籤剩 ${hints} 支`}</small></button>}
                {tools.heal > 0 && duel.hp < PLAYER_HP && <button type="button" onClick={drink}>喝熱湯<small>回 {heal(duel).hp - duel.hp} 點 · 剩 {tools.heal}</small></button>}</div>}
              <div className="question-text"><span className="question-rank">{difficultyLabel[q.difficulty]}</span>{isLost(q.id) && <span className="question-rank lost">{picked === s.answer ? '回來了' : '有東西消失了'}</span>}<Ask q={q} on={voice} done={picked !== null} className="prompt" /></div>
              {q.figure && <img className="figure" src={dataUri(q.figure)} alt="題目附圖" onLoad={() => setDrawn(q.id)} />}
              {task ? <div key={task.id} className="hand-duel">{picked === null && <p className="soft">這題自己寫，沙漏慢一倍。</p>}<Hands h={task} voiced={false} done={picked !== null} onChange={setDraft} />{picked !== null && <p>{picked === s.answer ? '寫對了，這一劍特別重！' : <>正確答案：<b>{task.shown}</b></>}</p>}</div>
                : <div inert={playing} className={s.choices.every(c => c.length <= 14) ? 'brief-options' : undefined}><Choices choices={s.choices} answer={s.answer} picked={picked === null ? [] : [picked]} done={picked !== null} struck={struck} once onPick={pick} /></div>}
              {picked !== null && <p className="why" ref={why}>{q.explanation}{told && <><br /><b>這件事，你在〈{told}〉裡讀過。</b></>}</p>}{picked !== null && !ended && !task && <OddButton key={q.id} id={q.id} />}
            </div>
            {live && !choosing && !casting && more && slid !== q.id && <p className="more" role="status">往下滑，還有選項</p>}
            {casting && canUse(duel, 'breath') && !playing && <SpellBook duel={duel} rules={rules} spells={spells} lacks={lacks} paused={live && !late && limit !== null} choose={b => use('breath', b)} close={() => setCasting(false)} />}
            {task && picked === null && !choosing && !casting ? <div className="partner-row">
              {/* 動手題沒有選項：沒有選項的題目答案位置是 -1，寫對就當成選到它 */}
              {!assisted && ready && <button className="partner-switch" type="button" disabled={playing} onClick={() => setChoosing(true)}>暫停選招</button>}{toggle}
              <button type="button" className="go" disabled={draft === null || playing} onClick={() => pick(judge(task, draft!) ? s.answer : 0)}>寫好了</button>
            </div> : picked === null && !choosing ? <div className="partner-row">
              {assisted ? <span>換題時由夥伴出招</span> : ready
                ? <button className="partner-switch" type="button" disabled={playing} onClick={() => setChoosing(true)}>暫停選招</button>
                : <span>答對存星星，就能出招</span>}
              {toggle}
            </div> : assisted ? <div className="partner-row">
              <span>{advice}</span>
              <button type="button" className="go" disabled={playing} onClick={forward}>{ended ? '繼續' : finishing ? '出招' : '下一題'}</button>
            </div> : <div data-enhanced={enhanced} className={picked === null ? 'skills' : 'skills next'}>
              {SKILLS.map((k) => (
                <button key={k.id} type="button" className={`skill ${k.id}`} disabled={playing || !canUse(duel, k.id)} aria-expanded={k.id === 'breath' && spells.length > 1 ? casting : undefined} onClick={() => (k.id === 'breath' && spells.length > 1 ? setCasting(!casting) : use(k.id))}>{casting && k.id === 'breath' ? '收起' : k.name}<small>{short(k.id)}</small>
                  {enhanced && !casting && !(k.id === 'guard' && duel.shield) && <em>{k.id === 'guard' ? '還 1 星' : '最多加 ' + CHAIN[k.id]}</em>}</button>
              ))}
              {picked !== null && <button type="button" className="go" disabled={playing} onClick={forward}>{duel.foeHp <= 0 || duel.hp <= 0 ? '繼續' : '下一題'}</button>}
            </div>}
          </>
        )}
      </section>
    </div>
  );
}
