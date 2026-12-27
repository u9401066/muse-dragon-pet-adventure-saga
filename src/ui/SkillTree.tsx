/** 技能樹：「旅伴」面板的一頁，左右換人。點一格看說明，點「學會」用掉技能點；隨時可以全部重點（docs/growth.md） */
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { BREATH } from '../engine/breath.ts';
import { levelOf } from '../engine/growth.ts';
import { type Branch, canLearn, gateOf, pointsLeft, type Skill, skillsOf, TREE, type Who } from '../engine/skilltree.ts';
import type { GameAction } from '../save/actions.ts';
import type { SaveData } from '../save/types.ts';
import { SKILL_ART } from './art-list.ts';
import { useUrls } from './Reward.tsx';
import { sound } from './audio.ts';
import { Face } from './Face.tsx';
import { callOf } from '../engine/names.ts';
import { her } from './knight.ts';

const skillIds = Object.keys(SKILL_ART), skillUrls = Object.values(SKILL_ART);
const NEXT: Record<Who, string> = { sylvie: '每升一級，得到 1 點', dragon: '每升 4 級，得到 1 點' };

export function SkillTree({ head, save, alone, act }: { /** 面板的分頁列 */ head: ReactNode; save: SaveData; /** 還沒遇見小龍 */ alone: boolean; act: (a: GameAction) => { refused?: unknown } }) {
  const icons = useUrls(skillUrls);
  const [who, setWho] = useState<Who>(alone || canLearn(save, 'sylvie') || !canLearn(save, 'dragon') ? 'sylvie' : 'dragon');
  const [pick, setPick] = useState<string | null>(null), [sure, setSure] = useState(false);
  const name = { sylvie: her(), dragon: callOf(save.dragon.name) }, left = pointsLeft(save, who), have = skillsOf(save, who);
  const branches = TREE[who], open = branches.flatMap((b) => b.skills.map((s, i) => ({ s, b, i })));
  const now = open.find((o) => o.s.id === pick) ?? open.find((o) => gateOf(save, who, o.s.id) === 'ready') ?? open[0]!;
  const gate = gateOf(save, who, now.s.id);
  const why = { learned: '已經學會了。', ready: '', before: `要先學會「${now.b.skills[now.i - 1]?.name ?? ''}」。`, breath: now.s.breath ? `${BREATH[now.s.breath].name}要先練到 ${now.s.air} 級。多替${BREATH[now.s.breath].wakes}失名者找回名字。` : '', points: `還差 ${now.s.cost - left} 點。` };
  /** 樹從下面往上長，畫面放不下時先看樹根 */
  const trunk = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { if (trunk.current) trunk.current.scrollTop = trunk.current.scrollHeight; }, [who]);
  const go = (w: Who) => { setWho(w); setPick(null); setSure(false); };
  const learn = () => { act({ type: 'learn', who, skill: now.s.id }); sound.play('page'); setPick(now.s.id); };
  const Column = ({ b }: { b: Branch }) => <div className={`limb of-${b.id}`}><h3>{b.name}</h3>
    {[...b.skills].reverse().map((s) => <Node key={s.id} s={s} />)}</div>;
  const Node = ({ s }: { s: Skill }) => {
    const g = gateOf(save, who, s.id), art = icons[skillIds.indexOf(s.id)];
    return <button type="button" className={`bud ${g}`} aria-pressed={s.id === now.s.id} aria-label={`${s.name}，${g === 'learned' ? '已學會' : g === 'ready' ? '可以學' : '還不能學'}`} onClick={() => { setPick(s.id); setSure(false); }}>
      <i>{art ? <img src={art} alt="" /> : s.name[0]}</i><span>{s.name}</span></button>;
  };
  return <section className="sheet skilltree">{head}
    <div className="tabs" role="tablist">{(['sylvie', 'dragon'] as const).filter((w) => w === 'sylvie' || !alone).map((w) => <button key={w} type="button" role="tab" className={[...name[w]].length > 4 ? 'long' : undefined} aria-selected={who === w} onClick={() => go(w)}><Face code={w} name={name[w]} /><span className="called">{name[w]}</span>{pointsLeft(save, w) > 0 && canLearn(save, w) && <b className="dot">{pointsLeft(save, w)}</b>}</button>)}</div>
    <p className="soft points">{who === 'sylvie' ? save.sylvie.level : levelOf(save.dragon.xp)} 級　還有 <b>{left}</b> 個技能點　<small>{NEXT[who]}</small></p>
    <div ref={trunk} className={`scroll tree by-${who}`}>{branches.map((b) => <Column key={b.id} b={b} />)}</div>
    <div className="leaf" aria-live="polite"><div key={now.s.id}><p><strong>{now.s.name}</strong></p><p><em>{now.s.does}</em></p><p className="soft">{now.s.text}</p></div>
      {gate === 'ready' ? <button type="button" className="go" onClick={learn}>學會<small>用 {now.s.cost} 點</small></button> : <p key={now.s.id + gate} className="note">{why[gate ?? 'points']}{gate === 'points' && ` 要 ${now.s.cost} 點。`}</p>}</div>
    {have.length > 0 && <div className="row">{sure
      ? <button type="button" className="quiet" onClick={() => { act({ type: 'unlearn', who }); setSure(false); setPick(null); }}>確定，全部重點</button>
      : <button type="button" className="quiet" onClick={() => setSure(true)}>重新點過</button>}</div>}
  </section>;
}
