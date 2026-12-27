import { available } from '../../gentle/quiz.ts';
import { useEffect, useRef, useState } from 'react';
import type { Question } from '../../../src/content/schema.ts';
import { FRESH, type Team } from '../../../src/engine/duel.ts';
import { breathOf, vigor } from '../../../src/engine/breath.ts';
import { firstFight } from '../../../src/engine/first.ts';
import { KIND_SUBJECT } from '../../../src/engine/foe.ts';
import { isTooHard } from '../../../src/engine/foe.ts';
import type { SaveData } from '../../../src/save/types.ts';
import type { Gains } from '../../../src/save/actions.ts';
import { BattlePanel } from '../../../src/ui/BattlePanel.tsx';
import { gentle } from '../../gentle/mode.ts';
import { gentleName, gentleText } from '../../gentle/display.ts';
import { FOES, SCENES, gentleUrl } from '../../../src/ui/battle-art.ts';
import { useFirstTips } from '../../../src/ui/FirstTips.tsx';
import { urlOf } from '../../../src/ui/bundle.ts';
import { firstQuestions, questionsFor } from '../../../src/ui/content.ts';
import { bankOf, nearGrades, needPacks } from '../../../src/ui/packs.ts';
import type { World } from '../../../src/ui/world/index.ts';
import { Challenge } from './Challenge.tsx';
import { callOf } from '../../../src/engine/names.ts';
import type { Encounter } from './road.ts';

/** 路上遇到的是殘影：勝負沒有獎勵，也不耗道具；答題照平常算經驗、記進手札。 */

export function RoadEncounter({ encounter, world, height, team, save, onAnswer, onWin, onSaid, onLeave }: {
  encounter: Encounter; world: World; height: number; team: Team; save: SaveData; onAnswer: (q: Question, choice: number) => Gains; /** 影子不算找回名字，只讓氣息熟一點 */ onWin: () => Gains; /** 第一場的提示說過了 */ onSaid: (flag: string) => void; /** lost：迎戰後落敗，要回最近的城鎮歇息 */ onLeave: (lost?: boolean) => void;
}) {
  const { foe, scene, lead, maxDifficulty } = encounter;
  const calm = gentle(), file = calm ? gentleUrl(foe.id) : FOES[foe.id]?.blank;
  const [image, show] = useState<{ file: string; url: string }>();
  const [state, setState] = useState<'ask' | 'loading' | 'starting' | 'failed'>('ask');
  const [deck, setDeck] = useState<Question[]>(), [run, setRun] = useState(0);
  useEffect(() => {
    let live = true;
    if (file) void urlOf(file).then(src => { if (live) show({ file, url: src }); }).catch(() => {});
    return () => { live = false; };
  }, [file]);

  const tips = useFirstTips(save, foe, run, onSaid);
  const left = useRef(false);
  const busy = state === 'loading' || state === 'starting';
  const accept = async () => { if (!busy) await begin(); };
  const begin = async () => {
    if (left.current) return;
    setState('loading');
    try {
      const first = firstFight(save);
      await needPacks([foe.level, ...nearGrades(save.progress), ...(first ? [3] : [])].map(bankOf));
      // 下載題庫時仍可繞路，晚到的回應不可把人拉回戰鬥。
      if (left.current) return;
      const { reach } = save.progress.subjects[KIND_SUBJECT[foe.kind]];
      const fits = (q: Question) => q.type === 'choice' && q.status === 'published' && q.difficulty <= maxDifficulty && available(q);
      let pool = (first ? firstQuestions(foe, save.progress.seen) : questionsFor(foe, save.progress.seen, [], {}, reach)).filter(fits);
      // 只剩難題沒答過時，複習同年級較容易的舊題。
      if (pool.length < 10) pool = questionsFor(foe, {}, [], {}, reach).filter(fits);
      if (!pool.length) throw Error('沒有適合這段旅程的題目');
      setState('starting');
      await world.battle({ foe, scene, height, solo: !!team.solo, stage: team.stage, look: save.dragon.look, vigor: vigor(save, breathOf(foe.kind)) });
      setDeck(pool); setRun((n) => n + 1);
    } catch (error) {
      if (left.current) return;
      console.warn('路上喚名暫時無法開始', error);
      setState('failed');
    }
  };

  if (deck) return <><BattlePanel key={run} road growth={{ name: callOf(save.dragon.name), xp: save.dragon.xp }} foe={foe} world={world} team={team} grade={save.player.grade} time={save.settings.time}
    start={FRESH} friend={false} deck={() => deck} seen={save.progress.seen} wrong={[]} tools={{ hint: 0, heal: 0 }}
    onUse={() => false} onAnswer={(q, choice) => { tips.answered(q, choice); return onAnswer(q, choice); }} onWin={onWin} onEnd={(won) => { world.endBattle(); onLeave(!won); }}
    onQuit={(again) => { if (again) return void begin(); world.endBattle(); onLeave(); }} />{tips.view}</>;

  return <section className="sheet low road-encounter" role="dialog" aria-modal="true" aria-labelledby="road-foe">
    <div className="road-view" style={{ backgroundImage: 'url(' + SCENES[scene] + ')' }}>
      {image && image.file === file && <img src={image.url} alt="" />}
    </div>
    <h2 id="road-foe">{calm ? gentleName(foe.id, foe.name) : foe.name}</h2>
    <Challenge foe={foe} hard={!firstFight(save) && isTooHard(foe.level, save.player.grade)} />
    <p>{calm ? gentleText(lead) : lead}</p>
    <p className="soft" role="status">{state === 'failed' ? '暫時讀不到題目。可以再試一次，或先繞開。' :
      `這是失名者的影子。你念出答案，${team.solo ? '龍' : '希爾薇和龍'}迎戰。輸了就回城鎮休息，行囊裡的東西一樣都不會少。`}</p>
    <div className="row">
      <button data-back className="quiet" type="button" disabled={state === 'starting'} onClick={() => { left.current = true; onLeave(); }}>先繞開</button>
      <button className="go" type="button" disabled={busy} onClick={() => void accept()}>{state === 'failed' ? '再試一次' : busy ? '準備中…' : '迎戰'}</button>
    </div>
  </section>;
}
