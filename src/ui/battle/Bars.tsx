/** 戰鬥上半：兩邊的體力與真名、對手的預告、這一場的年級。立繪與演出在 world/BattleScene.ts */
import { gentleName, shownMoves } from '../../../assets/gentle/display.ts';
import { VitalBar } from '../../../assets/ui/kit.tsx';
import { gradeLabel, inscriptionOf, NAME_ROW, opening, PLAYER_HP, stopsOf, timeout } from '../../engine/duel.ts';
import { gradeOf } from '../../engine/reach.ts';
import type { Bout } from './useBout.ts';
import { Old } from './Old.tsx';
import { bonusText, warningText } from './words.ts';

export function Bars({ bout: { props: { foe }, questions, round, turn: { nameable, openName }, was } }: { bout: Bout }) {
  const { duel, bars, rules, intent, q, told, intro, over, playing, ended, calling, setLeaving } = round, { solo } = duel.team;
  const text = inscriptionOf(foe.inscription, bars.foeHp, foe.hp), stops = stopsOf(foe.inscription, duel.gates, foe.hp);
  const warning = warningText(duel, intent, shownMoves(foe.id, foe.moves), timeout(duel, rules).taken), bonus = bonusText(opening(duel, rules), duel.hp);
  return (
    <div className="bars">
      <div className="party-head">
        <div className="bar"><span>{solo ? '你和龍' : '騎士與龍'}{bars.shield && <em>盾</em>}</span>
          <VitalBar compact label={solo ? '你和龍的體力' : '希爾薇與龍的體力'} state={bars.hp > PLAYER_HP / 2 ? 'safe' : bars.hp > PLAYER_HP / 4 ? 'worn' : 'danger'} value={bars.hp} before={was.hp} max={PLAYER_HP} /></div>
        {!intro && !over && !ended && !calling && <button type="button" className="quit" onClick={() => setLeaving(true)}>離開・重來</button>}
      </div>
      <div className="foe-head">
        <div className="bar foe"><span>{gentleName(foe.id, foe.name)}</span>
          <button type="button" className={text.length > NAME_ROW ? 'words two' : 'words'} disabled={!nameable} onClick={openName}
            aria-label={`真名還差 ${text.filter((c) => !c.known).length} 個字${nameable ? '，點這裡喊出真名' : ''}`}>
            {text.map((c, i) => <b key={i} className={[c.known && 'known', stops.has(i) && 'verse-end'].filter(Boolean).join(' ')}>{c.known ? c.char : <Old foe={foe} char={c.char} at={i} />}</b>)}{nameable && <em>點空格，喊出真名</em>}</button>
          <VitalBar compact state="true" value={foe.hp - bars.foeHp} before={foe.hp - was.foeHp} max={foe.hp} /></div>
        {!intro && !over && <p key={warning} className={playing ? 'warn wait' : intent === 'attack' || duel.acted ? 'warn' : 'warn hot'} role="status">{told && <b className="verse-note">{told}</b>}{warning}{bonus && <small>{bonus}</small>}
          {(bars.burn > 0 || bars.chill > 0) && <small className="lingering">
            {[bars.burn ? '餘火 ' + bars.burn + ' 題' : '', bars.chill ? '冰霜減傷 ' + bars.chill + ' 次' : ''].filter(Boolean).join(' · ')}</small>}</p>}
      </div>
      {!over && <small className="exam">{gradeLabel(gradeOf(q.id) ?? questions.depth)}</small>}
    </div>
  );
}
