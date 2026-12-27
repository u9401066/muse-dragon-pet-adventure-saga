import { gentleName, gentleText } from '../../assets/gentle/display.ts';
/** 和失名者有關的畫面：要不要靠近、路上的影子、戰鬥、營火。打完去哪裡在 useBattle.ts */
import { Challenge } from '../../assets/battle/encounters/Challenge.tsx';
import { RoadEncounter } from '../../assets/battle/encounters/RoadEncounter.tsx';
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
import { against, rite, type Fight, type Overlay } from './flow.ts';
import { teamFor } from './useBattle.ts';
import type { Play } from './usePlay.ts';
import { callOf } from '../engine/names.ts';
import type { World } from './world/index.ts';

type Page<K extends Overlay['kind']> = { play: Play; save: SaveData; o: Extract<Overlay, { kind: K }> };
/** 戰場佔畫面的高度 */
const tall = (play: Play) => Math.round(play.walk.stage.current!.clientHeight * 0.45);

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

function Shadow({ play, save, o, world }: Page<'road'> & { world: World }) {
  const { shelf: { act }, battle, show } = play, { foe } = o.encounter;
  return <RoadEncounter encounter={o.encounter} world={world} save={save} height={tall(play)} team={teamFor(save, foe.id)}
    onAnswer={(q, choice) => act({ type: 'answer', id: q.id, choice }).gains} onWin={() => act({ type: 'win', foe: foe.id, road: true }).gains} onSaid={(flag) => act({ type: 'flag', flag })}
    onLeave={(lost) => { show(null); if (lost) battle.retreat(); }} />;
}

/** 試煉與解咒自己出題，全書第一場只出一看就會的；其他的照種類抽 */
const deckOf = ({ heart, curse }: Fight, foe: Foe, save: SaveData) => {
  const { progress } = save;
  const depth = (s: Subject) => levelAt(progress.subjects[s].reach);
  if (heart) return () => heartQuestions(heart.breath, heart.layer, heart.won, depth(BREATH[heart.breath].subject), progress.seen);
  if (curse) return () => hardQuestions(depth, progress.seen);
  return firstFight(save) ? () => firstQuestions(foe, progress.seen) : undefined;
};

function Battle({ play, save, o, world }: Page<'battle'> & { world: World }) {
  const { shelf: { act }, trip, story: { keep }, battle } = play, { fight, foe, start } = o, { progress, settings } = save;
  const tips = useFirstTips(save, foe, o.run, (flag) => act({ type: 'flag', flag }));
  return <><BattlePanel key={o.run} world={world} foe={foe} start={start} team={teamFor(save, fight.foe)} deck={deckOf(fight, foe, save)}
    command={{ auto: settings.autoSkills, change: (on) => act({ type: 'autoSkills', on }) }} dress={{ save, act }}
    growth={{ name: callOf(save.dragon.name), xp: save.dragon.xp }} regalia={fight.curse === REGALIA} rite={rite(fight)} part={fight.tune?.part}
    friend={!fight.bridge && !rite(fight) && !fight.tune && progress.restored.includes(fight.foe)}
    grade={save.player.grade} reach={progress.subjects[KIND_SUBJECT[foe.kind]].reach} time={settings.time} voice={settings.voice}
    seen={progress.seen} wrong={progress.wrongBook} story={progress.story} study={{ units: progress.units, review: progress.review, today: taipeiDate(new Date()) }}
    onAnswer={(q, choice, text) => { tips.answered(q, choice); return act(text === undefined ? { type: 'answer', id: q.id, choice } : { type: 'hand', id: q.id, text, duel: true }).gains; }}
    onWin={() => { const gains = battle.win(fight); if (fight.next && fight.script) keep(fight.script, fight.next, undefined, fight.turns); return gains; }}
    onEnd={(won, back, missed) => battle.finish(fight, start, won, back, missed)}
    onQuit={(again) => { battle.quit(fight, again); if (!again) trip.redress(); }}
    tools={{ hint: battle.left('hint'), heal: battle.left('heal') }}
    onUse={(use) => { const used = battle.spend(use); if (used && use === 'heal') sound.play('feed'); return used; }} />{tips.view}</>;
}

function Camp({ play, save, o: { fight, missed } }: Page<'camp'>) {
  const { shelf: { act }, notice: { cheer }, walk: { zone }, battle } = play, { progress, settings: { time } } = save;
  return <Campfire solo={absent('sylvie', progress)} missed={missed} times={progress.losses[against(fight)]?.times ?? 0} time={time}
    ally={foes.find((f) => f.id !== fight.foe && progress.restored.includes(f.id))?.friend}
    onAnswer={(q, choice) => cheer(act({ type: 'answer', id: q.id, choice }).gains)} onEmber={() => act({ type: 'ember' })}
    onAlly={battle.call} onSlower={() => act({ type: 'time', mode: time === 'standard' ? 'relaxed' : 'off' })}
    town={rite(fight) ? null : fight.bridge ? '橋頭' : zone.name} spent={battle.spent} onLeave={(again) => battle.depart(fight, again)} />;
}

export function Fights({ play, save }: { play: Play; save: SaveData }) {
  const { overlay: o, walk: { world } } = play;
  switch (o?.kind) {
    case 'ask': return <Ask play={play} save={save} o={o} />;
    case 'road': return world && <Shadow play={play} save={save} o={o} world={world} />;
    case 'battle': return world && <Battle play={play} save={save} o={o} world={world} />;
    case 'camp': return <Camp play={play} save={save} o={o} />;
    default: return null;
  }
}
