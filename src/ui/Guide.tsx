/** 手札的「旅伴」（角色頁）與「怎麼玩」（玩法說明） */
import type { ReactNode } from 'react';
import { BREATH, BREATHS, GIFT } from '../engine/breath.ts';
import { forged, perksOf, perkText } from '../engine/gear.ts';
import { formsIn, SWORDBOOK } from '../engine/swordbook.ts';
import { STAGE_NAME } from '../engine/growth.ts';
import { type Progress, type Stat, statsOf } from '../engine/stats.ts';
import { objectsOf } from '../engine/map.ts';
import type { SaveData } from '../save/types.ts';
import { PEOPLE, portraitOf } from './art.ts';
import { Face } from './Face.tsx';
import { Lineage } from './Lineage.tsx';
import { homeZone, itemById, sets, zones } from './content.ts';

const percent = (n: number) => `+${Math.round(n * 100)}%`;

/** 序章裡還沒遇見幼龍以前，不先洩漏 */
export const aloneIn = ({ progress: { story } }: SaveData): boolean => { const first = story[homeZone.story]; return !!first && !first.ending && Object.keys(story).length === 1; };

/** 一條看得到數字的進度 */
const Gauge = ({ label, have, want }: Omit<Progress, 'level'> & { label: string }) => <div className="gauge" role="meter" aria-label={label} aria-valuenow={have} aria-valuemin={0} aria-valuemax={want}><span>{label}</span><i><b style={{ width: `${Math.min(100, (have / Math.max(1, want)) * 100)}%` }} /></i><small>{have}／{want}</small></div>;
/** 一項數值；裝備讓它變高時，後面寫明多了多少 */
const Row = ({ name, stat }: { name: string; stat: Stat }) => <li><span>{name}</span><b>{stat.now}{stat.now !== stat.base && <small>（裝備和劍譜 {stat.now > stat.base ? '+' : ''}{stat.now - stat.base}）</small>}</b></li>;

/** 劍譜：翻開的頁兩招選一招，隨時換；沒翻開的只寫幾級 */
function Swordbook({ save, onForm }: { save: SaveData; onForm: (id: string) => void }) {
  const { level, skills } = save.sylvie, using = new Set(formsIn(save.sylvie).map((f) => f.id)), next = SWORDBOOK.find((p) => p.level > level);
  return <section className="swordbook"><h3>希爾薇的劍譜</h3>
    <p className="soft">每三級翻開一頁，兩招選一招。隨時可以換，沒有選錯這回事。</p>
    {SWORDBOOK.filter((p) => p.level <= level).map((p) => <div key={p.level} className="page"><small>第 {p.level} 級{!p.forms.some((f) => skills.includes(f.id)) && <b>　還沒選</b>}</small>
      {p.forms.map((f) => <button type="button" key={f.id} aria-pressed={using.has(f.id)} onClick={() => onForm(f.id)}><strong>{f.name}</strong><em>{perkText(f)}</em><span>{f.text}</span></button>)}</div>)}
    {next && <p className="soft">下一頁要 {next.level} 級才翻得開。</p>}</section>;
}

export function Companions({ save, onForm }: { save: SaveData; onForm: (id: string) => void }) {
  const { progress, dragon, sylvie } = save, p = perksOf(save.equipment, (id) => forged(itemById(id), progress.tempered), progress.lifted, sets, sylvie), s = statsOf(save, p);
  const powers = ([['劍技', p.slash, percent], ['龍息', p.breath, percent], ['受到的傷害', p.guard, (n: number) => `-${Math.round(n * 100)}%`], ['作答時間', p.time, percent], ['走路速度', p.pace, percent], ['開場星星', p.stars, String], ['每場可劃掉選項', p.hint, (n: number) => `${n} 次`]] as const).filter(([, n]) => n !== 0);
  const met = zones.filter((z) => progress.story[z.story]).map((z) => ({ z, who: [...new Set(objectsOf(z).filter((o) => o.kind === 'npc' && o.name !== '希爾薇').map((o) => o.name))] })).filter((m) => m.who.length > 0);
  const alone = aloneIn(save);
  const card = (code: string, name: string, lines: ReactNode) => { const art = portraitOf(code); return <article className="mate">{art && <img src={art} alt="" />}<div><p><b>{name}</b></p>{lines}</div></article>; };
  return <>
    {card('sylvie', '希爾薇', <><p>騎士　{sylvie.level} 級</p><Gauge label="經驗" have={s.sylvie.have} want={s.sylvie.want} /><p className="soft">找回名字、走完故事，就會升級。</p></>)}
    <ul className="powers">
      <li><span>體力（和{alone ? '你' : '幼龍'}共用）</span><b>{s.hp}</b></li>
      {([[1, '簡單'], [2, '普通'], [3, '困難']] as const).map(([d, name]) => <Row key={d} name={`劍技・答對${name}的題`} stat={s.slash[d]} />)}
    </ul>
    <p className="soft">連續答對，每題再加 5%，最多加到 50%。答得快也會加。</p>
    <Swordbook save={save} onForm={onForm} />
    {!alone && card('dragon', dragon.name || '幼龍', <><p>{STAGE_NAME[dragon.stage]}　{s.dragon.level} 級</p><Gauge label="經驗" have={s.dragon.have} want={s.dragon.want} /><p className="soft">答題、照顧與故事都會讓牠長大。每升一級，龍息就強一點。</p></>)}
    {!alone && <>
      <div className="gauges">{([['飽食', 'hunger'], ['精神', 'energy'], ['心情', 'mood'], ['親密', 'bond']] as const).map(([name, k]) => <Gauge key={k} label={name} have={Math.round(dragon.needs[k])} want={100} />)}</div>
      {dragon.needs.hunger < 50 && <p className="note">牠餓了，龍息只剩一部分力氣。先餵牠吃點東西吧。</p>}
      <ul className="powers">{s.breaths.map((b) => <Row key={b.id} name={`龍息・${b.name}（旺盛 ${b.mastery}）`} stat={b.power} />)}<Row name="合擊・兩人一起" stat={s.combo} /></ul>
      <p className="soft">遇上哪一種失名者，就會用哪一種氣息。答對牠們的題，氣息會越來越旺。</p>
      <ul className="gifts">{BREATHS.map((b) => <li key={b}><b>{BREATH[b].name}</b>{GIFT[b]}</li>)}</ul>
    </>}
    {!alone && <details className="grow"><summary>幼龍的進化圖鑑</summary><Lineage save={save} /></details>}
    <article><p><b>你</b>　補頁人</p><p>讀得到別人看不見的字。你每答對一題，兩位旅伴就更強一點。</p></article>
    <h3>裝備和劍譜帶來的力量</h3>
    {powers.length === 0 ? <p className="soft">還沒有穿戴裝備。打開行囊，就能替希爾薇和幼龍換上。</p> : <ul className="powers">{powers.map(([name, n, show]) => <li key={name}><span>{name}</span><b>{(show as (n: number) => string)(n)}</b></li>)}</ul>}
    {met.length > 0 && <h3>路上認識的人</h3>}
    {met.map(({ z, who }) => <article key={z.id}><p><b>{z.name}</b></p><div className="faces">{who.map(name => <figure key={name}><Face code={PEOPLE[name] ?? ''} name={name} /><figcaption>{name}</figcaption></figure>)}</div></article>)}
  </>;
}

const PAGES: readonly [string, readonly string[]][] = [
  ['走路', ['推左下角的搖桿走動，用鍵盤的方向鍵也可以。', '不知道往哪裡走，就點上方的「帶路」。點「停下」或推搖桿就能自己走。', '答應了別人的事，「帶路」會先帶你去做。想換一件，打開手札的「任務」。', '靠近人、門、箱子或告示，畫面中央會出現紅色按鈕。', '紅色火漆印是主線，藍灰信紙是可以幫忙的事。', '右上角的小地圖，走到哪裡就畫到哪裡。點開它，再點一個人或一棟房子，就會帶你走過去。']],
  ['王國全圖', ['沿著大道走最快，森林裡走得慢。', '山壁翻不過去，水要找橋過。三燈港可以坐船。', '想先去哪裡都行。上面那一行字會告訴你下一段故事在哪個方向。', '去過的城鎮，打開「地圖」點一下，就能搭驛馬直接到。驛馬只走大道，在森林和野地裡叫不到。', '走遠路時，偶爾會遇見失名者的影子。想練習就迎戰，不想就先繞開。不想再遇到，可以在設定裡關掉。']],
  ['找任務', ['紅底的「主線」是大故事，藍底的「委託」是答應過別人的事。', '一次只追蹤一件：上方寫的、「帶路」帶你去的，都是這一件。', '想換一件，打開手札的「任務」，按「先做這件事」。做完以後，會自動回到主線。', '你做過的事會留下來：桌上多了一個碗，牆上多了一行字。走過去看看吧。']],
  ['大道與小站', ['王國有五個大區。從一區的這頭走到那頭，大約要五分鐘。', '點上方的「沿路走」，就會沿著大道往下一個目的地走。推一下搖桿就停。', '大道旁有小路。走到盡頭，會遇見一個人，或是一件怪事。', '走到小站旁邊，可以休息、存檔，還能在手札蓋一枚木章。', '故事最後的「手札小註」，寫的是臺灣真的有的東西。']],
  ['喚名', ['失名者忘了自己是誰。每答對一題，牠的真名就會亮起幾個字，全部亮起來就贏了。', '答對得到星星，連續答對得更多。2 顆星立盾，3 顆星吐龍息，5 顆星合擊。', '牠頭上會預告下一步。看到牠蓄力，先把盾準備好。', '沙漏漏完，牠會先出手；題目還在，可以慢慢想。', '真名亮了一半以後，可以點名字的空格，自己把剩下的字填滿。全對就贏，填錯了，牠會攻擊你們。', '五種氣息各有本事：火燒得更旺，木會治療，冰讓牠沒力氣，風會還你一顆星，土會立起盾牌。']],
  ['輸了怎麼辦', ['不會失去任何東西，用掉的湯和木籤也會還回來。', '希爾薇會陪你在營火邊看懂一題。之後可以「從戰鬥前重來」，也可以「回鎮上休息」，補給好了再去。', '在大路上輸了，會回到最近的城鎮。', '看懂了會得到餘燼，下一場開場帶 2 顆星。', '牠也記得你：你找回來的真名，會留下三分之一。']],
  ['讀信和故事', ['有虛線的詞，點一下就看得到意思。', '字太小或太大，按右上角的「字」換一種。', '讀到一半先離開也沒關係，下次會從那一段、那一題繼續。', '回答問題時，可以翻回去再讀一次。', '答錯的題會寫進「寫錯的題」，下次答對就劃掉。']],
  ['照顧幼龍', ['打開龍巢，可以餵牠、陪牠玩、讓牠睡覺。', '牠吃飽了，龍息才有力氣。', '答對哪一種失名者的題，哪一種氣息就會變旺。', '龍巢裡的「進化圖鑑」，看得到牠能長成哪些樣子、還缺什麼。']],
  ['裝備與詛咒', ['在行囊裡穿上裝備。商店、寶箱和故事裡都找得到。', '每個城鎮的路邊都有路砧。帶著材料和金幣去，就能把裝備打磨得更好。', '想起名字的對手會留下材料。每天第一次找牠練習，也會再給一份。', '有些東西被詛咒了，穿上就脫不下來。贏過一場只有難題的戰鬥，才能解開。']],
  ['看故事', ['不小心點太快，跳過了對話，按「往回看」就能翻回前面。', '想從頭再讀一次，打開手札的「任務」，按「從頭重讀」。']],
  ['存檔', ['進度會自動存，每次戰鬥開始前也會先存一次。', '想自己存一次，或換另一本書，打開手札的「存檔」。', '左邊的小框是旅伴的狀態。點一下，看得到更多。']],
];
export const Guide = () => <>{PAGES.map(([title, lines]) => <section key={title} className="grow"><h3>{title}</h3><ul>{lines.map((l) => <li key={l}>{l}</li>)}</ul></section>)}</>;
