/** 進化圖鑑：成長階段與十九種外觀，還差什麼寫清楚（docs/elements.md §4）。只寫氣息，不寫學科 */
import { grown } from '../../assets/dragon/battle.ts';
import { awakened, BREATH, BREATHS, LOOKS, type Breath, type Look } from '../engine/breath.ts';
import { formsOf } from '../engine/hearts.ts';
import { levelOf, PASS, RULES, STAGE_NAME, STAGES } from '../engine/growth.ts';
import type { Heartstones, SaveData } from '../save/types.ts';
import { FORM, LOOK } from './art-list.ts';
import { heartOf } from './content.ts';

const GROUPS: readonly [string, string, (l: Look) => boolean][] = [
  ['一種氣息', '吃下哪一種心石，就會長成那種樣子。少年龍以後可以換。', (l) => l.from === 'juvenile'],
  ['兩種氣息', '兩種心石一起吃，樣子就會融合，先後順序沒有關係。青年龍以後可以換。', (l) => l.from === 'young'],
  ['稀有的樣子', '成年龍以後，一次吃下越多種心石，樣子就越稀有。', (l) => l.from === 'adult'],
];

/** 換這種樣子要用掉哪幾顆；不指定種類的，先用手上最多的 */
export const costOf = (l: Look, h: Heartstones): Breath[] => (typeof l.needs === 'number' ? [...BREATHS].sort((a, b) => (h[b] ?? 0) - (h[a] ?? 0)).slice(0, l.needs) : [...l.needs]);

export function Lineage({ save, onLook, onReshape }: { save: SaveData; onLook?: (look: string) => void; /** 用心石換一種新樣子 */ onReshape?: (look: string, hearts: Breath[]) => void }) {
  const { dragon, progress } = save, now = STAGES.indexOf(dragon.stage), have = awakened(save), open = new Set(formsOf(save).map((l) => l.id));
  const missing = (l: Look): string => {
    const out = STAGES.indexOf(l.from) > now ? [`先長成${STAGE_NAME[l.from]}`] : [];
    const left = costOf(l, dragon.hearts).filter((b) => !dragon.hearts[b]);
    if (left.length) out.push(typeof l.needs === 'number' ? `再找 ${left.length} 種心石` : `找到${left.map((b) => heartOf(b).stone).join('、')}`);
    return out.join('，');
  };
  const card = (l: Look) => {
    const got = open.has(l.id), drawn = l.id === 'silver' || grown(dragon.stage) || !!LOOK[`${l.id}-idle`], on = dragon.look === l.id;
    return <li key={l.id} className={got ? 'got' : ''}>
      <img src={FORM[l.id === 'silver' ? `stage-${dragon.stage}` : l.id]} alt="" loading="lazy" />
      <b>{l.name}龍</b>
      <span className="need-air">{typeof l.needs === 'number' ? (l.needs ? `任意 ${l.needs} 種` : '本來的樣子') : l.needs.map((b) => <i key={b} style={{ color: BREATH[b].color }}>{BREATH[b].name}</i>)}</span>
      {!got ? (missing(l) || !drawn || !onReshape ? <small>{missing(l) || (drawn ? '心石齊了' : '心石齊了，畫師還在描繪')}</small> : <button type="button" className="quiet" onClick={() => onReshape(l.id, costOf(l, dragon.hearts))}>用 {costOf(l, dragon.hearts).length} 顆心石換上</button>) : on ? <small>現在的樣子</small> : !drawn ? <small>已經換過，畫師還在描繪</small> : onLook ? <button type="button" className="quiet" onClick={() => onLook(l.id)}>換上</button> : <small>可以換上</small>}
    </li>;
  };
  return <div className="lineage">
    <h2>進化圖鑑</h2>
    <h3>長大的路</h3>
    <ol className="stages">{STAGES.map((s, i) => { const r = RULES[s]; return <li key={s} className={i <= now ? 'got' : ''} aria-current={i === now ? 'step' : undefined}>
      <img src={FORM[`stage-${s}`]} alt="" /><div><b>{STAGE_NAME[s]}{i === now && <em>現在</em>}</b>
        <span>{r ? [`${r.level} 級`, r.hearts > 1 ? `${r.hearts} 顆不同的心石` : '1 顆心石', r.lights ? `點亮 ${r.lights} 座燈塔` : '', r.bond ? `親密 ${r.bond}` : ''].filter(Boolean).join('・') : s === 'egg' ? '等著有人聽見牠' : '破殼而出'}</span></div></li>; })}</ol>
    <p className="soft">牠現在 {levelOf(dragon.xp)} 級。{have.length ? `已經記住${have.map((b) => BREATH[b].name).join('、')}。` : '還沒有記住任何一種氣息。'}</p>
    <h3>五種氣息</h3>
    <ul className="airs-left">{BREATHS.map((b) => { const { name, subject, color, wakes } = BREATH[b], p = progress.subjects[subject], done = have.includes(b), rate = p.answered ? Math.floor((p.correct / p.answered) * 100) : 0;
      return <li key={b}><b style={{ color }}>{name}</b><span>{done ? '已經記住' : p.answered < PASS.answered ? `再幫${wakes}失名者答 ${PASS.answered - p.answered} 題` : `答對率 ${rate}%，到 ${PASS.rate * 100}% 就會記住`}</span></li>; })}</ul>
    <p className="soft">每種氣息要答滿 {PASS.answered} 題、答對六成。記住以後永遠不會忘記，塔底的門也會跟著打開。</p>
    <ul className="forms">{LOOKS.filter((l) => l.id === 'silver').map(card)}</ul>
    {GROUPS.map(([title, note, test]) => <section key={title}><h3>{title}</h3><p className="soft">{note}</p><ul className="forms">{LOOKS.filter(test).map(card)}</ul></section>)}
    <p className="soft">樣子只是收藏，不會讓牠變強或變弱。換過的樣子，隨時都能再換回來，不必再用心石。</p>
  </div>;
}
