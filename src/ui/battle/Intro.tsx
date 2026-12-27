/** 開打前：對手是誰、帶了什麼幫助、怎麼打，還可以換裝備或先不打 */
import { gentleName, gentleText } from '../../../assets/gentle/display.ts';
import { useState } from 'react';
import { Challenge } from '../../../assets/battle/encounters/Challenge.tsx';
import { clueOf, difficultyRange } from '../../engine/duel.ts';
import { Fitting, racks } from '../Fitting.tsx';
import { partnerSwitch } from './Moves.tsx';
import type { Bout } from './useBout.ts';
import { companionOf } from './words.ts';

export function Intro({ bout: { props, questions, round, moves } }: { bout: Bout }) {
  const { foe, team, dress, rite, regalia, onQuit } = props, { known, opened } = round, clue = rite ? undefined : clueOf(foe.id);
  const [fitting, setFitting] = useState(false);
  if (fitting && dress) return <Fitting {...dress} onDone={() => setFitting(false)} />;
  return (
    <>
      <div className="after"><h2>{gentleName(foe.id, foe.name)}</h2>
        <Challenge foe={foe} difficulty={difficultyRange(questions.pool)} mixed={rite === 'curse'} />
        <p>{known ? `${companionOf(foe)}想陪你練習。輸贏都沒關係。`
          : opened.times > 0 ? `牠停下來，看了你一眼。牠記得你${opened.kept > 0 ? '，也記得你幫牠找回的那幾個字' : ''}。` : gentleText(foe.intro)}</p>
        {(opened.verses ?? 1) > 1 && <p className="note">牠的真名要分{opened.verses === 2 ? '兩' : '三'}句念。念完一句，牠會停下來重新蓄力。</p>}
        {opened.ally && <p className="note">{gentleText(opened.ally)}趕來支援：「第一下我幫你們擋。」</p>}
        {opened.ember && <p className="note">帶著營火的餘燼上場，開場多 2 顆星，最多 5 顆。</p>}
        {clue && <p className="foe-clue">{gentleText(clue)}</p>}
        <p className="soft">{rite === 'heart' ? '每答對一題，石壁上的字就會亮起幾個。整句亮完，這一層就過了。'
          : rite ? '這裡只有難題。每答對一題，被刮掉的字就會浮現幾個。輸了也不會少掉任何東西，可以再試一次。'
          : team.solo ? '你答題，龍迎戰。答對能存星星，出招不占回合。' : '你答題，希爾薇和龍迎戰。答對能存星星，出招不占回合。'}</p></div>
      <div className="partner-row">{partnerSwitch(moves)}<span>{moves.assisted ? '夥伴會出招，你來答題。' : '連對三題，下一招會更強。'}</span></div>
      <div className="row outfit-row">
        <button type="button" className="quiet" onClick={() => onQuit(false)}>先不打</button>
        {dress && racks(dress.save).length > 0 && <button type="button" className="quiet" onClick={() => setFitting(true)}>換裝備</button>}
        <button type="button" className="go" onClick={() => round.setIntro(false)}>{regalia ? '替禮甲喚名' : rite === 'heart' ? '開始試煉' : rite ? '開始解開詛咒' : '開始喚名'}</button>
      </div>
    </>
  );
}
