/** 出招：夥伴代放或自己指揮、守護・龍息・合擊、答完以後往下走 */
import { gentle } from '../../../assets/gentle/mode.ts';
import { battleCue } from '../../../assets/gentle/trials.ts';
import { useRef, useState } from 'react';
import { forecast } from '../../../assets/battle/trials/forecast.ts';
import { partnerTurn } from '../../../assets/battle/trials/partner.ts';
import { BREATH, breathOf, type Breath } from '../../engine/breath.ts';
import { canUse, cast, charged, spellsOf, type Skill } from '../../engine/duel.ts';
import { sound } from '../audio.ts';
import type { BattleProps } from './props.ts';
import type { Round } from './useRound.ts';
import type { Turn } from './useTurn.ts';
import { adviceText, verseText } from './words.ts';

export const SKILLS: readonly { id: Skill; name: string }[] = [{ id: 'guard', name: '守護' }, { id: 'breath', name: '龍息' }, { id: 'combo', name: '合擊' }];

export function useMoves({ foe, command, growth: { name: pet } }: BattleProps, round: Round, { advance }: Turn) {
  const { scene, rules, duel, picked, live, ended, playing, ordered, play } = round, { team } = duel;
  const [trialAuto, setTrialAuto] = useState(true), assisted = command?.auto ?? trialAuto, setAssisted = command?.change ?? setTrialAuto;
  // 夥伴出招演到一半也能接手，演完時要看當下是誰在指揮
  const auto = useRef(assisted); auto.current = assisted;
  /** 三題連對，下一招加強 */
  const enhanced = charged(duel), ready = SKILLS.some((k) => canUse(duel, k.id, rules));
  const lacks = breathOf(foe.kind), spells = spellsOf(team, lacks);

  /** 放一招。夥伴放的，演完就直接換題；念完一句時停下來，讓孩子看清楚，再自己按下一題 */
  const use = (skill: Skill, air: Breath = lacks, byPartner = false) => {
    round.setCasting(false);
    if (playing) return;
    const r = cast(duel, skill, rules, skill === 'breath' ? air : undefined);
    if (r.next === duel) return;
    const told = verseText(duel, r.next, round.intent === 'heavy');
    round.setChoosing(false);
    if (picked !== null) round.setOrdered(true);
    const show = play(skill === 'combo' ? 1350 : skill === 'breath' ? 780 : 460,
      byPartner && r.next.foeHp > 0 && !told ? () => { if (auto.current) advance(r.next); } : undefined);
    round.setDuel(r.next); if (told) round.setTold(told); sound.play(...battleCue(gentle(), skill));
    const hit = () => {
      show(r.next);
      const recovered = r.next.hp - duel.hp;
      if (recovered > 0) scene.recover(recovered);
    };
    switch (skill) {
      case 'guard':
        scene.guard(enhanced); show(r.next);
        round.setNote((team.solo ? `你舉起鍋蓋，擋在${pet}前面，能擋下一次攻擊。` : '希爾薇舉盾護住龍，能擋下一次攻擊。') + (!enhanced ? '' : r.next.stars < duel.stars ? `這次只用掉 ${duel.stars - r.next.stars} 顆星。` : '這次沒有用掉星星。'));
        break;
      case 'breath': {
        const preview = forecast(duel, rules, air);
        scene.breath(r.dealt, hit, air, enhanced);
        round.setNote(`${enhanced ? '加強' : ''}${preview.name}打了 ${r.dealt} 點。${preview.effect}。`);
        break;
      }
      case 'combo': {
        const airs = team.attuned ?? [];
        scene.combo(r.dealt, hit, airs, enhanced);
        round.setNote(`${team.solo ? (gentle() ? `你喊一聲，${pet}使出合擊，` : `你喊一聲，和${pet}一起衝過去，`) : `希爾薇和${pet}使出${enhanced ? '加強' : ''}合擊，`}打了 ${r.dealt} 點！` + (airs.length ? airs.map((b) => BREATH[b].name).join('、') + '一起發動。' : ''));
      }
    }
    if (r.next.foeHp <= 0) round.setOver('won');
  };

  /** 夥伴打算怎麼做：一招，或是一句先留星星的話 */
  const turn = assisted && !ordered && picked !== null ? partnerTurn(duel, rules) : undefined;
  const plan = typeof turn === 'string' ? undefined : turn, planAir = plan?.skill === 'breath' ? plan.air : undefined;
  const finishing = !!plan && cast(duel, plan.skill, rules, planAir).next.foeHp <= 0;
  const move = plan && (planAir ? forecast(duel, rules, planAir).name : plan.skill === 'guard' ? '守護' : '合擊');
  const advice = adviceText({ ended, ordered, playing, move, waits: typeof turn === 'string' ? turn : undefined, finishing, enhanced });
  /** 答完以後按「下一題」「出招」「繼續」 */
  const forward = () => {
    if (playing) return;
    if (duel.foeHp <= 0) return round.setOver('won');
    if (duel.hp <= 0) return round.setOver('lost');
    if (plan) return use(plan.skill, planAir, true);
    advance(duel);
  };
  /** 切回手動馬上就能出招：答題中有星星可用，直接打開招式，不等下一題 */
  const swap = () => { setAssisted(!assisted); round.setCasting(false); round.setChoosing(assisted && live && ready); };

  return { assisted, swap, enhanced, ready, lacks, spells, use, forward, advice, finishing };
}
export type Moves = ReturnType<typeof useMoves>;
