/** 塔底的五道門：心石試煉（docs/heart-stones.md）。只寫氣息，不寫學科 */
import { BREATH, BREATHS, type Breath } from '../engine/breath.ts';
import { doorOf, LAYERS, trialOf, type Door } from '../engine/hearts.ts';
import type { Heartstones, SaveData } from '../save/types.ts';
import { heartOf } from './content.ts';

/** 正式圖交件前的墨線心石 */
export const Stone = ({ breath, dim = false }: { breath: Breath; dim?: boolean }) => {
  const [light, pale, mid, deep] = BREATH[breath].glow;
  return <svg className={dim ? 'stone dim' : 'stone'} viewBox="0 0 64 72" role="img" aria-label={heartOf(breath).stone}>
    <path d="M32 4 56 24 48 58 32 68 16 58 8 24Z" fill={mid} stroke="#3a2412" strokeWidth="3" strokeLinejoin="round" />
    <path d="M32 4 24 28 8 24Z" fill={pale} /><path d="M32 4 40 28 56 24Z" fill={mid} /><path d="M24 28h16L32 4Z" fill={light} /><path d="M24 28 16 58 8 24Z" fill={mid} /><path d="M40 28 48 58 56 24Z" fill={deep} /><path d="M24 28h16l-8 40Z" fill={pale} /><path d="M24 28 32 68 16 58Z" fill={mid} /><path d="M40 28 32 68 48 58Z" fill={deep} />
    <path d="M32 4 56 24 48 58 32 68 16 58 8 24ZM8 24l16 4h16l16-4M32 4l-8 24 8 40 8-40Z" fill="none" stroke="#3a2412" strokeWidth="1.6" strokeLinejoin="round" />
  </svg>;
};
export const Purse = ({ hearts }: { hearts: Heartstones }) => <ul className="purse">{BREATHS.map((b) => <li key={b}><Stone breath={b} dim={!hearts[b]} /><span>{hearts[b] ?? 0}</span></li>)}</ul>;

const DEPTH = ['第一層', '第二層', '第三層'];
const WAIT: Record<Exclude<Door, 'open' | 'shut'>, string> = { rest: '門今天已經睡著了，明天再來。', full: '行囊裡裝不下更多這種心石了，先用掉幾顆。' };

export function Hearts({ save, today, at, won, onAt, onEnter, onClose }: {
  save: SaveData; today: string; /** 正站在哪一道門前 */ at: Breath | null; /** 剛得到心石 */ won: boolean;
  onAt: (b: Breath | null) => void; onEnter: (b: Breath) => void; onClose: () => void;
}) {
  if (at && won) return <section className="sheet hearts">
    <div className="scroll gem"><Stone breath={at} /><h2>{heartOf(at).stone}</h2><p>它躺在你的掌心，一明一滅，和幼龍的呼吸一樣快。幼龍伸長脖子聞了聞，嚥了一口口水。</p><p className="soft">手上有 {save.dragon.hearts[at]} 顆。長大或換樣子的時候，牠會把心石吃掉。每道門睡一晚，就會再結出一顆。</p></div>
    <div className="row"><button type="button" className="quiet" onClick={() => onAt(null)}>看看別的門</button><button type="button" className="go" onClick={onClose}>回龍巢</button></div></section>;
  if (at) {
    const h = heartOf(at), t = trialOf(save, at), door = doorOf(save, at, today);
    return <section className="sheet hearts">
      <div className="scroll"><h2>{h.door}</h2>
        <ol className="steps">{h.layers.map((l, i) => <li key={l.name} className={i < t.layer ? 'got' : ''} aria-current={i === t.layer ? 'step' : undefined}><b>{DEPTH[i]}</b><span>{i < t.layer ? '走過了' : i === t.layer ? '現在在這裡' : '還看不見'}</span></li>)}</ol>
        <p>{t.layer ? h.layers[t.layer - 1]!.passed : h.before}</p>
        <p className="soft">{t.layer === LAYERS - 1 ? '最底下最難，只有難題，也只剩一步。' : '越往下，問題越難。'}輸了也留在原來那一層，不用從頭走。</p>
        {door !== 'open' && door !== 'shut' && <p className="note">{WAIT[door]}</p>}</div>
      <div className="row"><button type="button" className="quiet" onClick={() => onAt(null)}>{t.layer ? '先歇一歇' : '再看看'}</button><button type="button" className="go" disabled={door !== 'open'} onClick={() => onEnter(at)}>{t.layer ? `往下走，到${DEPTH[t.layer]}` : '推開門'}</button></div></section>;
  }
  return <section className="sheet hearts">
    <div className="scroll"><h2>塔底的五道門</h2>
      <p>長明塔底下，龍蛋睡過的地方，有五道門。每道門往下三層，最底下結著一顆心石。希爾薇說，從前的龍想長大，都得自己走下去拿。</p>
      <Purse hearts={save.dragon.hearts} />
      <ul className="doors">{BREATHS.map((b) => { const h = heartOf(b), { name, color, wakes } = BREATH[b], door = doorOf(save, b, today), t = trialOf(save, b), p = save.progress.subjects[BREATH[b].subject];
        return <li key={b}><Stone breath={b} dim={door === 'shut'} /><div><b style={{ color }}>{h.door}</b>
          <span>{door === 'shut' ? (p.answered < 30 ? `幼龍還沒記住${name}。再幫${wakes}失名者答 ${30 - p.answered} 題` : `幼龍還沒記住${name}。答對率到六成，門就會開`) : door === 'open' ? (t.layer ? `停在${DEPTH[t.layer]}` : t.won ? '又結出一顆新的心石' : '門開了一條縫') : WAIT[door]}</span></div>
          <button type="button" className="quiet" disabled={door === 'shut'} onClick={() => onAt(b)}>走近</button></li>; })}</ul>
      <p className="soft">每道門一天最多拿一顆。拿過的門，下次會再難一點。</p></div>
    <button type="button" className="go" onClick={onClose}>回龍巢</button></section>;
}
