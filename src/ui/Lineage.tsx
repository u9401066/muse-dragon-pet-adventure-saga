/** 進化圖鑑：成長階段與十九種外觀，還差什麼寫清楚（docs/elements.md §4）。只寫氣息，不寫學科 */
import { grown } from '../../assets/dragon/battle.ts';
import { awakened, BREATH, BREATHS, LOOKS, type Breath, type Look } from '../engine/breath.ts';
import { formsOf } from '../engine/hearts.ts';
import { AIR_AT, AIR_XP, airOf, levelOf, RULES, STAGE_NAME, STAGES } from '../engine/growth.ts';
import type { Heartstones, SaveData } from '../save/types.ts';
import { useForms } from '../../assets/runtime/capacity/useForms.ts';
import { LOOK } from './art-list.ts';
import { heartOf } from './content.ts';

const GROUPS: readonly [string, string, (l: Look) => boolean][] = [
  ['一種氣息', '吃下哪一種心石，就會長成那種樣子，那種氣息也會變成牠的本命。少年龍以後可以換。', (l) => l.from === 'juvenile'],
  ['兩種氣息', '兩種氣息都練得夠深，再一起吃下兩種心石，樣子就會融合。合擊時兩種氣息一起發動。青年龍以後可以換。', (l) => l.from === 'young'],
  ['稀有的樣子', '成年龍以後，一次吃下越多種心石，樣子就越稀有。本命是牠練得最深的那幾種。', (l) => l.from === 'adult'],
];

/** 換這種樣子要用掉哪幾顆；不指定種類的，先用手上最多的 */
export const costOf = (l: Look, h: Heartstones): Breath[] => (typeof l.needs === 'number' ? [...BREATHS].sort((a, b) => (h[b] ?? 0) - (h[a] ?? 0)).slice(0, l.needs) : [...l.needs]);

/** 這種樣子的本命氣息，寫成一句話 */
export const bornText = (l: Look): string => (typeof l.needs === 'number' ? `本命是牠練得最深的 ${l.needs} 種氣息。` : `本命是${l.needs.map((b) => BREATH[b].name).join('和')}。`);

export function Lineage({ save, onLook, onReshape }: { save: SaveData; onLook?: (look: string) => void; /** 用心石換一種新樣子 */ onReshape?: (look: string, hearts: Breath[]) => void }) {
  const forms = useForms();
  const { dragon } = save, now = STAGES.indexOf(dragon.stage), have = awakened(save), open = new Set(formsOf(save).map((l) => l.id));
  const missing = (l: Look): string => {
    const out = STAGES.indexOf(l.from) > now ? [`先長成${STAGE_NAME[l.from]}`] : [];
    const left = costOf(l, dragon.hearts).filter((b) => !dragon.hearts[b]);
    const deep = RULES[l.from]?.air ?? 0, thin = BREATHS.filter((b) => airOf(dragon.essence, b) >= deep).length;
    if (typeof l.needs === 'number' ? thin < l.needs : l.needs.some((b) => airOf(dragon.essence, b) < deep)) out.push(typeof l.needs === 'number' ? `再把 ${l.needs - thin} 種氣息練到 ${deep} 級` : `${l.needs.filter((b) => airOf(dragon.essence, b) < deep).map((b) => BREATH[b].name).join('、')}練到 ${deep} 級`);
    if (left.length) out.push(typeof l.needs === 'number' ? `再找 ${left.length} 種心石` : `找到${left.map((b) => heartOf(b).stone).join('、')}`);
    return out.join('，');
  };
  const card = (l: Look) => {
    const got = open.has(l.id), drawn = l.id === 'silver' || grown(dragon.stage) || !!LOOK[`${l.id}-idle`], on = dragon.look === l.id;
    return <li key={l.id} className={got ? 'got' : ''}>
      <img src={forms[l.id === 'silver' ? `stage-${dragon.stage}` : l.id]} alt="" loading="lazy" />
      <b>{l.name}龍</b>
      <span className="need-air">{typeof l.needs === 'number' ? (l.needs ? `任意 ${l.needs} 種` : '本來的樣子') : l.needs.map((b) => <i key={b} style={{ color: BREATH[b].color }}>{BREATH[b].name}</i>)}</span>
      {!got ? (missing(l) || !drawn || !onReshape ? <small>{missing(l) || (drawn ? '心石齊了' : '心石齊了，畫師還在描繪')}</small> : <button type="button" className="quiet" onClick={() => onReshape(l.id, costOf(l, dragon.hearts))}>用 {costOf(l, dragon.hearts).length} 顆心石換上</button>) : on ? <small>現在的樣子</small> : !drawn ? <small>已經換過，畫師還在描繪</small> : onLook ? <button type="button" className="quiet" onClick={() => onLook(l.id)}>換上</button> : <small>可以換上</small>}
    </li>;
  };
  return <div className="lineage">
    <h3>長大的路</h3>
    <ol className="stages">{STAGES.map((s, i) => { const r = RULES[s]; return <li key={s} className={i <= now ? 'got' : ''} aria-current={i === now ? 'step' : undefined}>
      <img src={forms[`stage-${s}`]} alt="" /><div><b>{STAGE_NAME[s]}{i === now && <em>現在</em>}</b>
        <span>{r ? [`${r.level} 級`, r.hearts > 1 ? `${r.hearts} 種氣息練到 ${r.air} 級` : `1 種氣息練到 ${r.air} 級`, r.hearts > 1 ? `那 ${r.hearts} 種心石各 1 顆` : '那種心石 1 顆', r.lights ? `點亮 ${r.lights} 座燈塔` : '', r.bond ? `親密 ${r.bond}` : ''].filter(Boolean).join('・') : s === 'egg' ? '等著有人聽見牠' : '破殼而出'}</span></div></li>; })}</ol>
    <p className="soft">牠現在 {levelOf(dragon.xp)} 級。{have.length ? `已經記住${have.map((b) => BREATH[b].name).join('、')}。` : '還沒有記住任何一種氣息。'}</p>
    <h3>五種氣息</h3>
    <ul className="airs-left">{BREATHS.map((b) => { const { name, color, wakes } = BREATH[b], n = dragon.essence[b] ?? 0, v = airOf(dragon.essence, b), to = AIR_AT[v];
      return <li key={b}><b style={{ color }}>{name} {v} 級</b><span>{to ? `再練 ${to - n} 就升級，去找${wakes}失名者` : '練滿了'}</span></li>; })}</ul>
    <p className="soft">第一次替失名者找回名字，氣息 +{AIR_XP.first}；每天第一次找牠練習，+{AIR_XP.practice}。真名有兩排的大傢伙，得到的加倍。練到 1 級就永遠記住，塔底的門也會打開。</p>
    <ul className="forms">{LOOKS.filter((l) => l.id === 'silver').map(card)}</ul>
    {GROUPS.map(([title, note, test]) => <section key={title}><h3>{title}</h3><p className="soft">{note}</p><ul className="forms">{LOOKS.filter(test).map(card)}</ul></section>)}
    <p className="soft">樣子決定牠的本命氣息。那幾種氣息的龍息多打三成，合擊時會一起發動。換過的樣子，隨時都能再換回來，不必再用心石。</p>
  </div>;
}
