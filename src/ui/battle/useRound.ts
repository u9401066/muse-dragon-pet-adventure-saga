/** 回合狀態：體力、星星、現在哪一題、畫面停在哪一步，以及演出時晚一點才改的數字。怎麼變動在 useClock、useTurn、useMoves */
import { useEffect, useRef, useState } from 'react';
import type { Question } from '../../content/schema.ts';
import { intentOf, newDuel, type Duel } from '../../engine/duel.ts';
import type { Hand } from '../../engine/hands-core.ts';
import { outfitFromPerks, wornItems } from '../battle-art.ts';
import { useShuffled } from '../Quiz.tsx';
import type { BattleProps } from './props.ts';
import type { Questions } from './useQuestions.ts';
import { rulesOf } from './words.ts';

export function useRound({ foe, team, road, friend, guest, rite, start, world }: BattleProps, questions: Questions) {
  // 勝利後 friend、guest 會變，餘燼會用掉；本場都以開戰時為準
  const known = useRef(friend).current, visitor = useRef(guest).current, opened = useRef(start).current;
  const scene = world.battleScene, rules = rulesOf(foe, rite);

  const [duel, setDuel] = useState<Duel>(() => newDuel(foe.hp, team, opened));
  const [q, setQ] = useState<Question>(() => questions.next(newDuel(foe.hp)));
  /** 這一題是動手題時的題目，與目前寫下的作答 */
  const [task, setTask] = useState<Hand | undefined>(undefined), [draft, setDraft] = useState<string | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  /** 用提示劃掉的選項 */
  const [struck, setStruck] = useState<number[]>([]);
  const [note, setNote] = useState('');
  /** 剛念完一句時，寫在對手預告上面的話；換下一題就收起來 */
  const [told, setTold] = useState('');
  const [intro, setIntro] = useState(!road), [over, setOver] = useState<'won' | 'lost' | null>(null);
  /** 野外碰到就開打，沒有開場那一頁：先看清楚，點一下才開始（first-tap.ts）。那一下不算作答 */
  const [waiting, setWaiting] = useState(!!road);
  /** 正在挑要吐哪一種氣息；答題中停下來選招；這一回已經出過招 */
  const [casting, setCasting] = useState(false), [choosing, setChoosing] = useState(false), [ordered, setOrdered] = useState(false);
  /** 正在問要不要離開；正在想真名（可以挑的字）。沙漏都停著等 */
  const [leaving, setLeaving] = useState(false), [calling, setCalling] = useState<string[] | null>(null);
  const options = useShuffled(q.id, q.choices ?? [], q.answer as number);

  /** 正在等孩子作答 */
  const live = !intro && !over && picked === null && !calling;
  const ended = duel.foeHp <= 0 || duel.hp <= 0, intent = intentOf(duel.turn, foe.period);

  const [playing, setPlaying] = useState(false);
  // 引擎立即結算。上方銘文與體力等到命中才改，若同回合反擊則分兩次顯示。
  const [shown, setShown] = useState(duel);
  const bars = playing ? shown : duel;
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  /** 開始演出 ms 毫秒，回傳「命中時把數字改成這樣」 */
  const play = (ms: number, done?: () => void) => {
    clearTimeout(timer.current);
    setShown(duel);
    setPlaying(true);
    const id = setTimeout(() => { setPlaying(false); done?.(); }, ms);
    timer.current = id;
    // 分頁切回來時，上一回合的動畫可能剛恢復，勿覆蓋新回合的數字。
    return (next: Duel) => { if (timer.current === id) setShown(next); };
  };

  const outfit = team.equipment ?? outfitFromPerks(team.perks), dressed = JSON.stringify(outfit);
  useEffect(() => { scene.equip(wornItems(outfit)); }, [scene, dressed]);
  // 還沒開戰就換了裝備：用新的能力重新準備這一場
  useEffect(() => { if (!intro) return; const d = newDuel(foe.hp, team, opened); setDuel(d); setShown(d); }, [dressed]);
  useEffect(() => { scene.syncWard(bars.shield && !intro && !over); }, [scene, bars.shield, intro, over]);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => { if (!intro && !over && !playing) scene.stance(duel.acted ? 'attack' : intent); }, [intro, over, live, intent, duel.acted, playing]);

  return {
    scene, rules, known, visitor, opened, duel, setDuel, bars, setShown, playing, play, live, ended, intent, dressed,
    q, setQ, options, task, setTask, draft, setDraft, picked, setPicked, struck, setStruck, note, setNote, told, setTold, intro, setIntro, waiting, setWaiting, over, setOver,
    casting, setCasting, choosing, setChoosing, ordered, setOrdered, leaving, setLeaving, calling, setCalling,
  };
}
export type Round = ReturnType<typeof useRound>;
