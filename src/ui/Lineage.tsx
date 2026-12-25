/** 進化圖鑑：成長階段與十九種外觀，還差什麼寫清楚（docs/elements.md §4）。只寫氣息，不寫學科 */
import { awakened, BREATH, BREATHS, LOOKS, looksFor, type Look } from '../engine/breath.ts';
import { levelOf, PASS, RULES, STAGE_NAME, STAGES } from '../engine/growth.ts';
import type { SaveData } from '../save/types.ts';
import { FORM, LOOK } from './art-list.ts';

const GROUPS: readonly [string, string, (l: Look) => boolean][] = [
  ['一種氣息', '少年龍以後，記住哪一種氣息，就能長成那種樣子。', (l) => l.from === 'juvenile'],
  ['兩種氣息', '青年龍以後，兩種都記住就能融合，先後順序沒有關係。', (l) => l.from === 'young'],
  ['稀有的樣子', '成年龍以後，記住越多種氣息，能換的樣子就越稀有。', (l) => l.from === 'adult'],
];

export function Lineage({ save, onLook }: { save: SaveData; onLook?: (look: string) => void }) {
  const { dragon, progress } = save, now = STAGES.indexOf(dragon.stage), have = awakened(save), open = new Set(looksFor(save).map((l) => l.id));
  const missing = (l: Look): string => {
    const out = STAGES.indexOf(l.from) > now ? [`先長成${STAGE_NAME[l.from]}`] : [];
    if (typeof l.needs === 'number') { if (have.length < l.needs) out.push(`再記住 ${l.needs - have.length} 種氣息`); }
    else { const left = l.needs.filter((b) => !have.includes(b)); if (left.length) out.push(`記住${left.map((b) => BREATH[b].name).join('、')}`); }
    return out.join('，');
  };
  const card = (l: Look) => {
    const got = open.has(l.id), drawn = l.id === 'silver' || !!LOOK[`${l.id}-idle`], on = dragon.look === l.id;
    return <li key={l.id} className={got ? 'got' : ''}>
      <img src={FORM[l.id === 'silver' ? `stage-${dragon.stage}` : l.id]} alt="" loading="lazy" />
      <b>{l.name}龍</b>
      <span className="need-air">{typeof l.needs === 'number' ? (l.needs ? `任意 ${l.needs} 種` : '本來的樣子') : l.needs.map((b) => <i key={b} style={{ color: BREATH[b].color }}>{BREATH[b].name}</i>)}</span>
      {!got ? <small>{missing(l)}</small> : on ? <small>現在的樣子</small> : !drawn ? <small>已經記住，畫師還在描繪</small> : onLook ? <button type="button" className="quiet" onClick={() => onLook(l.id)}>換上</button> : <small>可以換上</small>}
    </li>;
  };
  return <div className="lineage">
    <h2>進化圖鑑</h2>
    <h3>長大的路</h3>
    <ol className="stages">{STAGES.map((s, i) => { const r = RULES[s]; return <li key={s} className={i <= now ? 'got' : ''} aria-current={i === now ? 'step' : undefined}>
      <img src={FORM[`stage-${s}`]} alt="" /><div><b>{STAGE_NAME[s]}{i === now && <em>現在</em>}</b>
        <span>{r ? [`${r.level} 級`, `記住 ${r.subjects} 種氣息`, r.lights ? `點亮 ${r.lights} 座燈塔` : '', r.bond ? `親密 ${r.bond}` : ''].filter(Boolean).join('・') : s === 'egg' ? '等著有人聽見牠' : '破殼而出'}</span></div></li>; })}</ol>
    <p className="soft">牠現在 {levelOf(dragon.xp)} 級。{have.length ? `已經記住${have.map((b) => BREATH[b].name).join('、')}。` : '還沒有記住任何一種氣息。'}</p>
    <h3>五種氣息</h3>
    <ul className="airs-left">{BREATHS.map((b) => { const { name, subject, color, wakes } = BREATH[b], p = progress.subjects[subject], done = have.includes(b), rate = p.answered ? Math.floor((p.correct / p.answered) * 100) : 0;
      return <li key={b}><b style={{ color }}>{name}</b><span>{done ? '已經記住' : p.answered < PASS.answered ? `再幫${wakes}失名者答 ${PASS.answered - p.answered} 題` : `答對率 ${rate}%，到 ${PASS.rate * 100}% 就會記住`}</span></li>; })}</ul>
    <p className="soft">每種氣息要答滿 {PASS.answered} 題、答對六成。記住以後，永遠不會忘記。</p>
    <ul className="forms">{LOOKS.filter((l) => l.id === 'silver').map(card)}</ul>
    {GROUPS.map(([title, note, test]) => <section key={title}><h3>{title}</h3><p className="soft">{note}</p><ul className="forms">{LOOKS.filter(test).map(card)}</ul></section>)}
    <p className="soft">樣子只是收藏，不會讓牠變強或變弱。解鎖過的都能隨時換回來。</p>
  </div>;
}
