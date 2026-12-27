import { gentleText } from '../../assets/gentle/display.ts';
/** 塔底的五道門：心石試煉（docs/heart-stones.md）。只寫氣息，不寫學科 */
import { BREATH, BREATHS, type Breath } from '../engine/breath.ts';
import { doorOf, LAYERS, trialOf, type Door } from '../engine/hearts.ts';
import type { Heartstones, SaveData } from '../save/types.ts';
import { heartOf } from './content.ts';
import fireStone from '../../assets/hearts/stone-fire.webp';
import woodStone from '../../assets/hearts/stone-wood.webp';
import iceStone from '../../assets/hearts/stone-ice.webp';
import windStone from '../../assets/hearts/stone-wind.webp';
import earthStone from '../../assets/hearts/stone-earth.webp';
import fireDoor from '../../assets/hearts/door-fire.webp';
import woodDoor from '../../assets/hearts/door-wood.webp';
import iceDoor from '../../assets/hearts/door-ice.webp';
import windDoor from '../../assets/hearts/door-wind.webp';
import earthDoor from '../../assets/hearts/door-earth.webp';
import { memory } from './knight.ts';

const STONES = { fire: fireStone, wood: woodStone, ice: iceStone, wind: windStone, earth: earthStone } satisfies Record<Breath, string>;
const DOORS = { fire: fireDoor, wood: woodDoor, ice: iceDoor, wind: windDoor, earth: earthDoor } satisfies Record<Breath, string>;

export const Stone = ({ breath, dim = false }: { breath: Breath; dim?: boolean }) =>
  <img className={dim ? 'stone dim' : 'stone'} src={STONES[breath]} alt={heartOf(breath).stone} />;

export const Purse = ({ hearts }: { hearts: Heartstones }) => <ul className="purse">{BREATHS.map((b) => <li key={b}><Stone breath={b} dim={!hearts[b]} /><span>{hearts[b] ?? 0}</span></li>)}</ul>;

const DEPTH = ['第一層', '第二層', '第三層'];
const WAIT: Record<Exclude<Door, 'open' | 'shut'>, string> = { rest: '門今天已經睡著了，明天再來。', full: '行囊裡裝不下更多這種心石了，先用掉幾顆。' };

export function Hearts({ save, today, at, won, onAt, onEnter, onClose }: {
  save: SaveData; today: string; /** 正站在哪一道門前 */ at: Breath | null; /** 剛得到心石 */ won: boolean;
  onAt: (b: Breath | null) => void; onEnter: (b: Breath) => void; onClose: () => void;
}) {
  if (at && won) return <section className="sheet hearts">
    <div className="scroll gem"><Stone breath={at} /><h2>{heartOf(at).stone}</h2><p>它躺在你的掌心，一明一滅，和小龍的呼吸一樣快。小龍伸長脖子聞了聞，嚥了一口口水。</p><p className="soft">手上有 {save.dragon.hearts[at]} 顆。長大或換樣子的時候，牠會把心石吃掉。每道門睡一晚，就會再結出一顆。</p></div>
    <div className="row"><button type="button" data-back className="quiet" onClick={() => onAt(null)}>看看別的門</button><button type="button" className="go" onClick={onClose}>回龍巢</button></div></section>;
  if (at) {
    const h = heartOf(at), t = trialOf(save, at), door = doorOf(save, at, today);
    return <section className="sheet hearts">
      <div className="scroll">
        <div className="threshold"><img src={DOORS[at]} alt="" /><h2>{h.door}</h2></div>
        <ol className="steps">{h.layers.map((l, i) => <li key={l.name} className={i < t.layer ? 'got' : ''} aria-current={i === t.layer ? 'step' : undefined}><b>{DEPTH[i]}</b><span>{i < t.layer ? '過關了' : i === t.layer ? '現在在這裡' : '還看不見'}</span></li>)}</ol>
        <p>{gentleText(t.layer ? h.layers[t.layer - 1]!.passed : h.before)}</p>
        <p className="soft">{t.layer === LAYERS - 1 ? '最底下最難，只有難題，也只剩一步。' : '越往下，問題越難。'}輸了也留在原來那一層，不用從頭走。</p>
        {door !== 'open' && door !== 'shut' && <p className="note">{WAIT[door]}</p>}</div>
      <div className="row"><button type="button" data-back className="quiet" onClick={() => onAt(null)}>{t.layer ? '先休息一下' : '再看看'}</button><button type="button" className="go" disabled={door !== 'open'} onClick={() => onEnter(at)}>{t.layer ? `往下走，到${DEPTH[t.layer]}` : '推開門'}</button></div></section>;
  }
  return <section className="sheet hearts">
    <div className="scroll"><h2>塔底的五道門</h2>
      <p>長明塔底下，龍蛋睡過的地方，有五道門。每道門往下三層，最底下結著一顆心石。{memory.away ? '石壁上寫著' : '希爾薇說'}，以前的龍想長大，都得自己走下去拿。</p>
      <Purse hearts={save.dragon.hearts} />
      <ul className="doors">{BREATHS.map((b) => { const h = heartOf(b), { name, color, wakes } = BREATH[b], door = doorOf(save, b, today), t = trialOf(save, b);
        return <li key={b}><img className="gate" src={DOORS[b]} alt="" /><div><b style={{ color }}>{h.door}</b>
          <span>{door === 'shut' ? `小龍還沒記住${name}。去替${wakes}失名者找回名字，${name}練到 1 級，門就會開` : door === 'open' ? (t.layer ? `停在${DEPTH[t.layer]}` : t.won ? '又結出一顆新的心石' : '門開了一條縫') : WAIT[door]}</span></div>
          <button type="button" className="quiet" disabled={door === 'shut'} onClick={() => onAt(b)}>走近</button></li>; })}</ul>
      <p className="soft">每道門一天最多拿一顆。拿過的門，下次會再難一點。</p></div>
    <button type="button" data-back className="go" onClick={onClose}>回龍巢</button></section>;
}
