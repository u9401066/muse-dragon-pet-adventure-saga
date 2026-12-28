import { gentleName, gentleText } from '../../assets/gentle/display.ts';
/** 和失名者有關的畫面：要不要靠近、戰鬥、營火。打完去哪裡在 useBattle.ts */
import { useState } from 'react';
import { Challenge } from '../../assets/battle/encounters/Challenge.tsx';
import { BREATH } from '../engine/breath.ts';
import { absent } from '../engine/company.ts';
import { isTooHard, KIND_SUBJECT } from '../engine/foe.ts';
import { firstFight } from '../engine/first.ts';
import { levelAt } from '../engine/reach.ts';
import { REGALIA } from '../engine/regalia.ts';
import { taipeiDate } from '../save/actions.ts';
import type { Foe } from '../content/schema.ts';
import type { SaveData, Subject } from '../save/types.ts';
import { sound } from './audio.ts';
import { BattlePanel } from './BattlePanel.tsx';
import { Campfire } from './Campfire.tsx';
import { firstQuestions, foeById, foes, hardQuestions, heartQuestions } from './content.ts';
import { useFirstTips } from './FirstTips.tsx';
import { against, practising, rite, type Fight, type Overlay } from './flow.ts';
import { teamFor } from './useBattle.ts';
import type { Play } from './usePlay.ts';
import { callOf } from '../engine/names.ts';
import type { World } from './world/index.ts';

type Page<K extends Overlay['kind']> = { play: Play; save: SaveData; o: Extract<Overlay, { kind: K }> };

function Ask({ play: { battle, show }, save, o }: Page<'ask'>) {
  const foe = foeById(o.o.foe!), /** 第一場只出一看就會的題，不必先提醒 */ hard = !firstFight(save) && isTooHard(foe.level, save.player.grade);
  return (
    <section className="sheet low">
      <h2>{gentleName(foe.id, foe.name)}</h2><Challenge foe={foe} hard={hard} /><p>{gentleText(foe.intro)}</p>
      {hard && <p className="note">這裡的題目比較深。{absent('sylvie', save.progress)
        ? '龍會迎戰，你在旁邊幫忙念字。'
        : '希爾薇和龍會迎戰，你可以在後方幫忙念字。'}</p>}
      <div className="row"><button type="button" data-back className="quiet" onClick={() => show(null)}>先繞開</button>
        <button type="button" className="go" onClick={() => battle.fight({ foe: foe.id, object: o.o.id, next: null, script: null })}>{hard ? '還是想試試看' : '替牠喚名'}</button></div>
    </section>
  );
}

/** 試煉與解咒自己出題，全書第一場只出一看就會的；其他的照種類抽 */
const deckOf = ({ heart, curse }: Fight, foe: Foe, save: SaveData) => {
  const { progress } = save;
  const depth = (s: Subject) => levelAt(progress.subjects[s].reach);
  if (heart) return () => heartQuestions(heart.breath, heart.layer, heart.won, depth(BREATH[heart.breath].subject), progress.seen);
  if (curse) return () => hardQuestions(depth, progress.seen);
  return firstFight(save) ? () => firstQuestions(foe, progress.seen) : undefined;
};

/** 這次打開遊戲以後，已經說過「這是另一隻」的種類。每種說一次就好，不寫進存檔 */
const parted = new Set<string>();

function Battle({ play, save, o, world }: Page<'battle'> & { world: World }) {
  const { shelf: { act }, trip, story: { keep }, battle } = play, { fight, foe, start } = o, { progress, settings } = save;
  /** 野外和練習的題，算在今天的數字裡 */
  const { wild } = fight, mark = practising(fight) ? { practice: true as const } : wild ? { road: true as const } : {};
  /** 喚回以後牠去哪裡：這一種還沒有誰住下來，就是牠 */
  const guest = !wild || wild.mate ? undefined : !progress.settled[fight.foe] ? 'stay' : parted.has(fight.foe) ? undefined : 'other';
  const tips = useFirstTips(save, foe, o.run, (flag) => act({ type: 'flag', flag }));
  return <><BattlePanel key={o.run} world={world} foe={foe} start={start} team={teamFor(save, fight.foe)} deck={deckOf(fight, foe, save)}
    command={{ auto: settings.autoSkills, change: (on) => act({ type: 'autoSkills', on }) }} dress={{ save, act }}
    growth={{ name: callOf(save.dragon), xp: save.dragon.xp }} regalia={fight.curse === REGALIA} rite={rite(fight)} part={fight.tune?.part} road={!!wild && !wild.mate} mate={!!wild?.mate} guest={guest} most={wild?.might.maxDifficulty}
    friend={!!wild?.mate || !wild && !fight.bridge && !rite(fight) && !fight.tune && progress.restored.includes(fight.foe)}
    grade={save.player.grade} reach={progress.subjects[KIND_SUBJECT[foe.kind]].reach} time={settings.time} voice={settings.voice}
    seen={progress.seen} wrong={progress.wrongBook} story={progress.story} study={{ units: progress.units, review: progress.review, today: taipeiDate(new Date()) }}
    onAnswer={(q, choice, text) => { tips.answered(q, choice); const { gains } = act({ ...(text === undefined ? { type: 'answer', id: q.id, choice } : { type: 'hand', id: q.id, text, duel: true }), ...mark }); if (gains.tired) battle.weary(true); return gains; }}
    onWin={() => { if (guest === 'other') parted.add(fight.foe); const gains = battle.win(fight); if (fight.next && fight.script) keep(fight.script, fight.next, undefined, fight.turns); return gains; }}
    onEnd={(won, back, missed) => battle.finish(fight, start, won, back, missed)}
    onQuit={(again) => { battle.quit(fight, again); if (!again) trip.redress(); }}
    tools={{ hint: battle.left('hint'), heal: battle.left('heal') }}
    onUse={(use) => { const used = battle.spend(use); if (used && use === 'heal') sound.play('feed'); return used; }} />{tips.view}</>;
}

function Camp({ play, save, o: { fight, missed } }: Page<'camp'>) {
  const { shelf: { act }, notice: { cheer }, walk: { zone }, battle } = play, { progress, settings: { time }, daily } = save, wild = fight.wild && !fight.wild.mate;
  /** 回哪一座城，坐下來那一刻就定了 */
  const [stay] = useState(() => (wild ? battle.shelter() : null));
  return <Campfire solo={absent('sylvie', progress)} missed={missed} times={wild ? daily.wild.lost : progress.losses[against(fight)]?.times ?? 0} time={time}
    ally={foes.find((f) => f.id !== fight.foe && progress.restored.includes(f.id))?.friend}
    onAnswer={(q, choice) => { const { gains } = act({ type: 'answer', id: q.id, choice, ...(practising(fight) ? { practice: true } : wild && { road: true }) }); if (gains.tired) battle.weary(true); cheer(gains); }} onEmber={() => act({ type: 'ember' })}
    onAlly={battle.call} onSlower={() => act({ type: 'time', mode: time === 'standard' ? 'relaxed' : 'off' })}
    town={rite(fight) ? null : fight.bridge ? '橋頭' : zone.name} spent={battle.spent} onLeave={(again) => battle.depart(fight, again ? 'retry' : 'rest')}
    wild={stay && { town: stay.zone.name, near: stay.near, deck: stay.deck, small: daily.wild.easy, calm: daily.wild.calm, onEase: (pick) => act({ type: 'ease', pick }), onStay: () => battle.depart(fight, 'on') }} />;
}

export function Fights({ play, save }: { play: Play; save: SaveData }) {
  const { overlay: o, walk: { world } } = play;
  switch (o?.kind) {
    case 'ask': return <Ask play={play} save={save} o={o} />;
    case 'meet': return <div className="meeting" aria-hidden="true" />;
    case 'battle': return world && <Battle play={play} save={save} o={o} world={world} />;
    case 'camp': return <Camp play={play} save={save} o={o} />;
    default: return null;
  }
}
