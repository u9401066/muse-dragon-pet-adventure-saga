import { gentleName } from '../../assets/gentle/display.ts';
/** 龍巢：餵食、陪伴、成長條件、和復名的夥伴練習（SPEC §2.1、§2.2） */
import { meal } from '../../assets/items/checks/consumables.ts';
import { NestDragon } from '../../assets/dragon/NestDragon.tsx';
import { grown } from '../../assets/dragon/battle.ts';
import { useState, type ReactNode } from 'react';
import type { Foe } from '../content/schema.ts';
import { awakened, BREATH, breathOf, BREATHS, mateOf, vigor, type Breath } from '../engine/breath.ts';
import { deepEnough, formOf, formsOf, heartsFor } from '../engine/hearts.ts';
import { AIR_AT, levelOf, nextStage, STAGE_NAME } from '../engine/growth.ts';
import { berries, taipeiDate, type GameAction, type Refusal, type Result } from '../save/actions.ts';
import type { DragonNeeds, DragonStage, SaveData } from '../save/types.ts';
import type { Crest } from '../engine/crest.ts';
import { portraitOf } from './art.ts';
import { LOOK } from './art-list.ts';
import { ACTOR_ART, dragonActor } from './battle-art.ts';
import { heartOf, itemById } from './content.ts';
import { adventureIdle, Lines } from './DragonFigure.tsx';
import { Purse, Stone } from './Hearts.tsx';
import { ItemIcon } from '../../assets/items/icons/ItemIcon.tsx';
import { bornText } from './Lineage.tsx';
import { DragonXP, useWas } from './Reward.tsx';
import { memory } from './knight.ts';

export const dragonImage = (stage: DragonStage, expr = 'neutral', look = 'silver'): string =>
  LOOK[`${look}-idle`] ?? (dragonActor(stage) === 'dragon' ? portraitOf('dragon', expr) : undefined) ?? ACTOR_ART[dragonActor(stage)]!.poses.idle;

const CALM = ['牠把下巴靠在你的書上。', '牠追著一粒灰塵，結果撲了個空。', '牠聞了聞你的袖子，打了個噴嚏。', '牠蜷在火爐邊，一隻眼睛還看著你。'];
const mood = (n: DragonNeeds, asleep: boolean): [string, string] =>
  asleep ? ['neutral', '牠睡著了，尾巴蓋住鼻子。'] : n.hunger < 30 ? ['hungry', '牠聞了聞你的行囊，又坐回去。'] : n.mood < 30 ? ['sad', '牠把頭埋在翅膀底下。'] : ['neutral', CALM[Math.floor(n.bond + n.hunger) % CALM.length]!];
const NO: Partial<Record<Refusal, string>> = { full: '牠搖搖頭，把食物推回你手裡。', sleeping: '牠睡得正熟，先不要吵牠。', tired: '牠打了個大呵欠，玩不動了。', 'not-tired': '牠睜大眼睛，一點都不睏。' };

function Bar({ label, value, max = 100, text, warn = false }: { label: string; value: number; max?: number; text?: string; warn?: boolean }) {
  return <div className="need"><span>{label}</span><i role="meter" aria-label={label} aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={max}><b className={warn && value < 30 ? 'low' : ''} style={{ width: `${Math.min(100, (value / max) * 100)}%` }} /></i><span>{text ?? Math.round(value)}</span></div>;
}

export function Nest({ head, first, save, friends, act, onPractice, onEvolve, onDoors }: {
  /** 面板的分頁列 */ head: ReactNode; /** 剛換好樣子：先說這一句 */ first?: string | undefined; save: SaveData; friends: Foe[]; act: (a: GameAction) => Result; onPractice: (f: Foe) => void; onEvolve: (hearts: Breath[]) => void; /** 到塔底找心石 */ onDoors: () => void;
}) {
  const [say, setSay] = useState<[string, string] | null>(first ? ['excited', first] : null);
  const [n, setN] = useState(first ? 1 : 0);
  /** 進化時選中的心石 */
  const [chosen, setChosen] = useState<Breath[]>([]);
  const { dragon } = save, level = levelOf(dragon.xp), before = useWas(dragon.xp), next = nextStage(save), food = berries(save);
  const [expr, line] = say ?? mood(dragon.needs, dragon.sleeping);
  const awake = awakened(save), mate = mateOf(save, friends, taipeiDate(new Date()));
  const looks = formsOf(save).filter((l) => l.id === 'silver' || grown(dragon.stage) || LOOK[`${l.id}-idle`]);
  const foods = save.inventory.flatMap(({ item, count }) => { const i = itemById(item); return i?.kind === 'food' && (count > 0 || item === 'star-berry') ? [{ i, count, food: meal(dragon, i) }] : []; });
  const care = (type: 'feed' | 'pet' | 'play' | 'sleep' | 'wake', done: string, item?: string) => {
    const { refused } = act(type === 'feed' ? { type, item } : { type });
    setSay(refused ? ['neutral', NO[refused] ?? '牠歪著頭看你。'] : [type === 'sleep' || dragon.sleeping ? 'neutral' : 'excited', done]);
    setN((v) => v + 1);
  };
  return (
    <section className="sheet nest">{head}
      <div className="scroll">
        <div className="den"><NestDragon stage={dragon.stage} look={dragon.look} key={n} className={n ? 'hop' : ''} fallback={dragonImage(dragon.stage, expr, dragon.look)} alt={STAGE_NAME[dragon.stage]} />{save.nest.length > 0 && <div className="decor">{save.nest.map((id) => { const i = itemById(id); return i && <ItemIcon key={id} item={i} alt={i.name} />; })}</div>}<p role="status">{line}</p></div>
        <h2>{STAGE_NAME[dragon.stage]}<small>{level} 級</small></h2>
        <DragonXP size="companion" xp={dragon.xp} before={before} />
        <Bar label="飽食" value={dragon.needs.hunger} warn /><Bar label="精神" value={dragon.needs.energy} warn /><Bar label="心情" value={dragon.needs.mood} warn /><Bar label="親密" value={dragon.needs.bond} />
        <div className="row">
          {foods.map(({ i, count, food }) => <button key={i.id} type="button" className="quiet feed" data-tap={i.id} disabled={count < 1 || food.disabled} onClick={() => care('feed', '牠小口小口地吃，還抬頭看了你一眼。', i.id)}><ItemIcon item={i} alt="" />餵{i.name}<small>剩 {count}　{food.text.replaceAll(' ', '\u00a0')}</small></button>)}
        </div>
        <div className="row">
          <button type="button" className="quiet" onClick={() => care('pet', dragon.sleeping ? '牠在夢裡動了動翅膀。' : '牠閉上眼睛，尾巴輕輕拍著地。')}>摸摸牠</button>
          <button type="button" className="quiet" onClick={() => care('play', '牠撲向你丟出去的毛線球，滾了兩圈。')}>陪牠玩</button>
          {dragon.sleeping ? <button type="button" className="quiet" onClick={() => care('wake', '牠揉揉眼睛，慢吞吞地站起來。')}>叫醒牠</button>
            : <button type="button" className="quiet" onClick={() => care('sleep', '牠轉了三圈，蜷成一團睡著了。')}>讓牠睡</button>}
        </div>
        {food < 1 && <p className="soft">星莓吃完了。替失名者喚名、測繪新的地方，都能得到星莓，燭火商鋪也買得到。</p>}
        {next && <div className="grow"><h3>{next.ready ? `牠準備好長成${STAGE_NAME[next.stage]}了` : `長成${STAGE_NAME[next.stage]}需要`}</h3>
          <ul>{next.needs.map((r) => <li key={r.label} className={r.ok ? 'ok' : ''}><span>{r.label}</span><b>{r.have} / {r.want}</b></li>)}</ul>
          <Purse hearts={dragon.hearts} />
          <button type="button" className="quiet" onClick={onDoors}>到塔底找心石</button>
          {next.ready && (() => { const want = heartsFor(next.stage), form = chosen.length === want ? formOf(chosen) : undefined; return <>
            <p className="soft">選 {want} 顆{want > 1 ? '不同的' : ''}心石給牠。吃下哪一種，就長成哪一種樣子。</p>
            <div className="friends">{BREATHS.filter((b) => dragon.hearts[b] && deepEnough(save, next.stage, [b])).map((b) => <button key={b} type="button" className="quiet pickstone" aria-pressed={chosen.includes(b)} onClick={() => setChosen(chosen.includes(b) ? chosen.filter((x) => x !== b) : [...chosen, b].slice(-want))}><Stone breath={b} />{heartOf(b).stone}</button>)}</div>
            {form && <p className="note">牠會長成{form.name}龍，{bornText(form)}以後還能用別的心石換樣子，不用怕選錯。</p>}
            <button type="button" className="go" disabled={!form} onClick={() => onEvolve(chosen)}>陪牠長大</button></>; })()}</div>}
        {!next && <button type="button" className="quiet" onClick={onDoors}>到塔底找心石</button>}
        <div className="grow"><h3>牠的五種氣息</h3>
          <ul className="airs">{BREATHS.map((b) => { const { name, color, wakes } = BREATH[b], v = vigor(save, b), n = dragon.essence[b] ?? 0, to = AIR_AT[v];
            return <li key={b}><b style={{ color }}>{name}</b><span>喚醒{wakes}</span><i role="meter" aria-label={`${name}等級`} aria-valuenow={v} aria-valuemin={0} aria-valuemax={5} style={{ color }}>{[1, 2, 3, 4, 5].map((n) => <u key={n} className={n <= v ? 'on' : ''} />)}</i><small>{to ? `${n}／${to}` : '練滿了'}</small></li>; })}</ul>
          <p className="soft">打贏哪一種失名者，就練到哪一種氣息。{awake.length ? `牠已經記住了${awake.map((b) => BREATH[b].name).join('、')}。` : '練到 1 級，牠就會記住，塔底的門也會打開。'}{mate && `今天還沒練${BREATH[breathOf(mate.kind)].name}，找${gentleName(mate.id, mate.friend)}練一場，會多得 1 顆星莓。`}</p>
          {looks.length > 1 && <div className="friends">{looks.map((l) => <button key={l.id} type="button" className="quiet" aria-pressed={l.id === dragon.look} onClick={() => act({ type: 'look', look: l.id })}>{l.name}</button>)}</div>}</div>
        {friends.length > 0 && <div className="grow"><h3>找夥伴練習</h3>
          <p className="soft">每位夥伴每天第一次練習贏了，會送你 1 顆星莓。</p>
          <div className="friends">{(mate ? [mate, ...friends.filter((f) => f !== mate)] : friends).map((f) => <button key={f.id} type="button" className="quiet" onClick={() => onPractice(f)}>{gentleName(f.id, f.friend)}{save.daily.practiced.includes(f.id) && <small>今天練過了</small>}{f === mate && <small className="pick">推薦</small>}</button>)}</div></div>}
      </div>
    </section>
  );
}

/** 吃下心石；叫法跟著牠現在多大 */
export const swallowed = (heart: Breath, stage: DragonStage) => heartOf(heart).swallow.replaceAll('{dragon}', STAGE_NAME[stage]);
/** 牠長大的那一刻，希爾薇說的話 */
const GREW: Partial<Record<DragonStage, string>> = {
  juvenile: '昨天過橋的時候，牠還要我抱著。', young: '你看，牠站起來跟我一樣高了。', adult: '以前我走在前面替牠擋風，現在換牠替我們擋。', ancient: '我認識牠的時候，牠頭上還頂著一片蛋殼。',
};
export function Evolve({ from, to, look, heart, crest, onDone }: { from: DragonStage; to: DragonStage; look: string; heart: Breath; /** 認名以後的紋路 */ crest: Crest; onDone: () => void }) {
  return (
    <section className="evolve">
      <div className="shift"><NestDragon stage={from} className="old" fallback={dragonImage(from, 'excited')} alt="" /><NestDragon stage={to} look={look} className="new" fallback={crest === 'none' ? dragonImage(to, 'neutral', look) : adventureIdle(to, look)} alt={STAGE_NAME[to]} /><Lines stage={to} crest={crest} /></div>
      <h2>{STAGE_NAME[to]}</h2>
      <p>{swallowed(heart, from)}</p>
      {crest === 'full' && <p>牠脖子上的紋路一直往後長，連到了尾巴。</p>}
      {!memory.away && <p><b>希爾薇</b>「{GREW[to]}」</p>}
      <button type="button" className="go" onClick={onDone}>走吧</button>
    </section>
  );
}
