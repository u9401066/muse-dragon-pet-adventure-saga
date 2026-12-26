/** 出招的畫面：交給夥伴或手動、三個技能、選龍息，以及最下面的「下一題」「寫好了」 */
import { forecast } from '../../../assets/battle/trials/forecast.ts';
import { BREATH, type Breath } from '../../engine/breath.ts';
import { canUse, CHAIN } from '../../engine/duel.ts';
import { SKILL_ART } from '../art-list.ts';
import { useUrls } from '../Reward.tsx';
import type { Bout } from './useBout.ts';
import { SKILLS, type Moves as Orders } from './useMoves.ts';
import { priceText } from './words.ts';

/** 直接當函式呼叫，不寫成元件：這顆鈕和「下一題」輪流出現在同一格，寫成元件會每次重建，鍵盤的焦點就跑掉 */
export const partnerSwitch = ({ assisted, swap }: Orders) =>
  <button className="partner-switch" type="button" aria-pressed={assisted} onClick={swap}>{assisted ? '改成手動' : '交給夥伴'}</button>;

function SpellBook({ bout: { round: { duel, rules, live }, clock: { limit, late }, moves: { spells, lacks } }, choose, close }: {
  bout: Bout; choose: (air: Breath) => void; close: () => void;
}) {
  const rows = spells.map((air) => ({ air, ...forecast(duel, rules, air) })), icons = useUrls(rows.map((row) => SKILL_ART[row.icon]!));
  return <div className="spellbook" role="group" aria-label="選一種龍息" onKeyDown={(e) => { if (e.key === 'Escape') close(); }}>
    <div className="spell-head">選一種龍息 {live && !late && limit !== null && <small>沙漏暫停</small>}<button type="button" onClick={close}>收起</button></div>
    {rows.map(({ air, name, dealt, effect }, i) => <button className="spell-choice" key={air} type="button"
      style={{ borderLeftColor: BREATH[air].color }} onClick={() => choose(air)}>
      <i aria-hidden="true">{icons[i] ? <img src={icons[i]} alt="" /> : BREATH[air].name[0]}</i>
      <b>{name}{air === lacks && <em>牠缺的</em>}{duel.team.attuned?.includes(air) && <em>本命</em>}</b>
      <strong>{dealt} 點</strong><span>{effect}</span>
    </button>)}
  </div>;
}

/** 自己指揮：守護、龍息、合擊，答完了多一顆「下一題」 */
function skillRow({ round, moves: { enhanced, spells, use, forward } }: Bout) {
  const { duel, rules, picked, playing, ended, casting, setCasting } = round, several = spells.length > 1;
  return <div data-enhanced={enhanced} className={picked === null ? 'skills' : 'skills next'}>
    {SKILLS.map(({ id, name }) => {
      const book = id === 'breath' && several;
      return <button key={id} type="button" className={`skill ${id}`} disabled={playing || !canUse(duel, id)} aria-expanded={book ? casting : undefined}
        onClick={() => (book ? setCasting(!casting) : use(id))}>{casting && id === 'breath' ? '收起' : name}<small>{priceText(duel, id, rules, several)}</small>
        {enhanced && !casting && !(id === 'guard' && duel.shield) && <em>{id === 'guard' ? '還 1 星' : '最多加 ' + CHAIN[id]}</em>}</button>;
    })}
    {picked !== null && <button type="button" className="go" disabled={playing} onClick={forward}>{ended ? '繼續' : '下一題'}</button>}
  </div>;
}

/** 最下面那一排：正在答題、夥伴代放、自己指揮，三種輪流 */
function bottomRow(bout: Bout) {
  const { round, turn, moves } = bout, { task, draft, picked, playing, casting, choosing, ended, setChoosing } = round, { assisted, ready } = moves;
  const hold = <button className="partner-switch" type="button" disabled={playing} onClick={() => setChoosing(true)}>暫停選招</button>;
  if (task && picked === null && !choosing && !casting) return <div className="partner-row">
    {!assisted && ready && hold}{partnerSwitch(moves)}
    <button type="button" className="go" disabled={draft === null || playing} onClick={turn.submit}>寫好了</button>
  </div>;
  if (picked === null && !choosing) return <div className="partner-row">
    {assisted ? <span>換題時由夥伴出招</span> : ready ? hold : <span>答對存星星，就能出招</span>}
    {partnerSwitch(moves)}
  </div>;
  if (assisted) return <div className="partner-row">
    <span>{moves.advice}</span>
    <button type="button" className="go" disabled={playing} onClick={moves.forward}>{ended ? '繼續' : moves.finishing ? '出招' : '下一題'}</button>
  </div>;
  return skillRow(bout);
}

export function Moves({ bout }: { bout: Bout }) {
  const { duel, playing, casting, setCasting } = bout.round;
  return <>
    {casting && canUse(duel, 'breath') && !playing && <SpellBook bout={bout} choose={(air) => bout.moves.use('breath', air)} close={() => setCasting(false)} />}
    {bottomRow(bout)}
  </>;
}
