/** 「旅伴」面板的狀態頁，與「系統」面板的說明頁 */
import { useContext, useState, type ReactNode } from 'react';
import { absent } from '../engine/company.ts';
import { BREATH, BREATHS } from '../engine/breath.ts';
import { giftText, skillsOf } from '../engine/skilltree.ts';
import { forged, perksOf } from '../engine/gear.ts';
import { STAGE_NAME } from '../engine/growth.ts';
import { type Progress, type Stat, statsOf } from '../engine/stats.ts';
import { visited } from '../engine/chart.ts';
import { objectsOf } from '../engine/map.ts';
import { crestOf } from '../engine/crest.ts';
import { habitOf } from '../engine/paths.ts';
import { callOf, petName } from '../engine/names.ts';
import type { SaveData } from '../save/types.ts';
import { older } from './aims.ts';
import { actorCode, portraitOf } from './art.ts';
import { NameLine } from './Coda.tsx';
import { DeskContext } from './desk.ts';
import { DragonFigure } from './DragonFigure.tsx';
import { Face } from './Face.tsx';
import { folkName, habits, itemById, sets, zones } from './content.ts';
import { her, memory, veil } from './knight.ts';

const percent = (n: number) => `${n > 0 ? "+" : ""}${Math.round(n * 100)}%`;

/** 一條看得到數字的進度 */
const Gauge = ({ label, have, want }: Omit<Progress, 'level'> & { label: string }) => <div className="gauge" role="meter" aria-label={label} aria-valuenow={have} aria-valuemin={0} aria-valuemax={want}><span>{label}</span><i><b style={{ width: `${Math.min(100, (have / Math.max(1, want)) * 100)}%` }} /></i><small>{have}／{want}</small></div>;
/** 一項數值；裝備讓它變高時，後面寫明多了多少 */
const Row = ({ name, stat }: { name: string; stat: Stat }) => <li><span>{name}</span><b>{stat.now}{stat.now !== stat.base && <small>（裝備和技能 {stat.now > stat.base ? '+' : ''}{stat.now - stat.base}）</small>}</b></li>;

/** 序章先叫小龍，或是後來想換個名字，都在這裡改。只換稱呼，等級和力氣都不變 */
function Rename({ had }: { /** 現在的名字；還沒取是空字串 */ had: string }) {
  const { callDragon } = useContext(DeskContext), [text, setText] = useState<string | null>(null);
  if (text === null) return <button type="button" className="quiet small" onClick={() => setText(had)}>{had ? '換個名字叫牠' : '替牠取名字'}</button>;
  return <div className="write"><NameLine label="龍的名字" text={text} onText={setText} empty="你想怎麼叫牠" /><div className="row"><button type="button" className="quiet" onClick={() => setText(null)}>先不要</button><button type="button" className="go" disabled={!text.trim()} onClick={() => { if (text.trim() !== had) callDragon(text); setText(null); }}>就叫這個</button></div></div>;
}

export function Companions({ save, alone }: { save: SaveData; alone: boolean }) {
  const { progress, dragon, sylvie } = save, p = perksOf(save.equipment, (id) => forged(itemById(id), progress.tempered), progress.lifted, sets, sylvie), s = statsOf(save, p);
  const powers = ([['劍技', p.slash, percent], ['龍息', p.breath, percent], ['受到的傷害', p.guard, (n: number) => percent(-n)], ['作答時間', p.time, percent], ['走路速度', p.pace, percent], ['探路範圍', p.sight, percent], ['額外星莓', p.berry, String], ['開場星星', p.stars, String], ['每場可劃掉選項', p.hint, (n: number) => `${n} 次`]] as const).filter(([, n]) => n !== 0);
  const met = zones.filter((z) => (z.ward ? visited(z, progress) : progress.story[z.story])).map((z) => ({ z, who: [...new Map(objectsOf(older(z, progress)).filter((o) => o.kind === 'npc' && o.name !== '希爾薇').map((o) => [o.name, actorCode(o)] as const))] })).filter((m) => m.who.length > 0);
  const crest = crestOf(save), habit = habitOf(habits, progress), arts = skillsOf(save, 'dragon').map((x) => x.id);
  const card = (code: string, name: string, lines: ReactNode, face?: ReactNode) => { const art = portraitOf(code); return <article className="mate">{face || (art && <img src={art} alt="" />)}<div><p><b>{name}</b></p>{lines}</div></article>; };
  return <>
    {!alone && <>{card('sylvie', her(), absent('sylvie', save.progress) ? <p className="soft">{memory.gone ? '門關得好好的。' : '不在身邊。她的劍和裝備都帶走了。'}</p> : <><p>騎士　{sylvie.level} 級</p><Gauge label="經驗" have={s.sylvie.have} want={s.sylvie.want} /><p className="soft">找回名字、走完故事，就會升級。</p></>)}
    <ul className="powers">
      <li><span>體力（和小龍共用）</span><b>{s.hp}</b></li>
      {([[1, '簡單'], [2, '普通'], [3, '困難']] as const).map(([d, name]) => <Row key={d} name={`劍技・答對${name}的題`} stat={s.slash[d]} />)}
    </ul>
    <p className="soft">連續答對，每題再加 5%，最多加到 50%。答得快也會加。劍技列出第一擊，零頭留到下一擊結算。</p></>}
    {!alone && card('dragon', callOf(dragon), <><p>{STAGE_NAME[dragon.stage]}　{s.dragon.level} 級</p><Gauge label="經驗" have={s.dragon.have} want={s.dragon.want} /><p className="soft">在冒險中答對題目、完成任務，牠就會得到經驗。</p>{habit && <p>{habit}</p>}</>, crest !== 'none' && <DragonFigure stage={dragon.stage} look={dragon.look} crest={crest} />)}
    {!alone && <>
      <Rename had={petName(dragon)} />
      <div className="gauges">{([['飽食', 'hunger'], ['精神', 'energy'], ['心情', 'mood'], ['親密', 'bond']] as const).map(([name, k]) => <Gauge key={k} label={name} have={Math.round(dragon.needs[k])} want={100} />)}</div>
      <ul className="powers">{s.breaths.map((b) => <Row key={b.id} name={`龍息・${b.name}（${b.level} 級${b.own ? '，本命' : ''}）`} stat={b.power} />)}<Row name="合擊・普通題配最強龍息（估計）" stat={s.combo} /></ul>
      <p className="soft">打贏哪一種失名者，就練到哪一種氣息。答對牠們的題，龍息也會更有力。</p>
      <ul className="gifts">{BREATHS.map((b) => <li key={b}><b>{BREATH[b].name}</b>{giftText(arts, b)}</li>)}</ul>
    </>}
    <article><p><b>你</b>　補頁人</p><p>讀得到別人看不見的字。{!alone && '你每答對一題，兩位旅伴就更強一點。'}</p></article>
    {!alone && <h3>裝備和技能帶來的力量</h3>}
    {alone ? null : powers.length === 0 ? <p className="soft">還沒有穿戴裝備。打開行囊，就能替{her()}和小龍換上。</p> : <ul className="powers">{powers.map(([name, n, show]) => <li key={name}><span>{name}</span><b>{(show as (n: number) => string)(n)}</b></li>)}</ul>}
    {met.length > 0 && <h3>路上認識的人</h3>}
    {met.map(({ z, who }) => <article key={z.id}><p><b>{z.name}</b></p><div className="faces">{who.map(([name, code]) => <figure key={name}><Face code={code} name={folkName(name)} /><figcaption>{folkName(name)}</figcaption></figure>)}</div></article>)}
  </>;
}

const PAGES: readonly [string, readonly string[]][] = [
  ['畫面上的東西', ['最底下，左邊是旅伴，右邊是行囊、手札和地圖。在城鎮裡，還多一個「離開」。', '旅伴頭像下面，金色的條是經驗，綠色的條是小龍有多飽。', '亮起紅點，就是可以學新技能，或小龍可以長大了。寫著「餓」，就去餵牠。點旅伴，會直接翻到那一頁。', '打開以後，最上面一排可以換頁。點叉叉，或再點一次底下同一個圖，就會闔上。', '右上角的齒輪裡，有存檔、設定和說明。']],
  ['走路', ['手指按住地圖拖動，按的地方就會出現搖桿。往哪邊拖，就往哪邊走。放開就停。', '用鍵盤的方向鍵也可以走。', '不知道往哪裡走，就點上方的「帶路」。點「停下」，或按住地圖拖動，就能自己走。', '答應了別人的事，「帶路」會先帶你去做。想換一件，打開手札的「任務」。', '靠近人、門、箱子或告示，畫面下方會出現紅色按鈕。', '紅色火漆印是主線，藍灰信紙是可以幫忙的事。', '右上角的小地圖，走到哪裡就畫到哪裡。點開它，再點一個人或一棟房子，就會帶你走過去。']],
  ['王國全圖', ['沿著大道走最快，森林裡走得慢。', '山壁翻不過去，水要找橋過。三燈港可以坐船。', '想先去哪裡都行。上面那一行字會告訴你下一段故事在哪個方向。', '去過的城鎮，打開「地圖」點一下，就能搭驛馬直接到。驛馬只走大道，在森林和野地裡叫不到。', '野外有失名者走來走去。牠看到你會走過來，碰到就開始喚名。想躲就往旁邊走，牠追不快。不想遇到，點右上角的齒輪，在「設定」裡關掉。', '第一次在野外喚回的那一隻，會在那裡住下來。再去找牠，可以一起練習。']],
  ['找任務', ['紅底的「主線」是大故事，藍底的「委託」是答應過別人的事。', '一次只追蹤一件任務。畫面上方會寫出是哪一件，按「帶路」就會帶你去那裡。', '想換一件，打開手札的「任務」，按「先做這件事」。做完以後，會自動回到主線。', '你做過的事會留下來：桌上多了一個碗，牆上多了一行字。走過去看看吧。']],
  ['鎮上的人和你的地', ['沒有故事的時候，也可以跟鎮上的人打招呼。早上和傍晚，他們說的話不一樣。', '有些人需要幫手。幫他們疊麥袋、數羊或補一張字條，幫得多了，他們就會認得你。', '找一塊鬆好的空地，可以種一種作物。種好就放心去冒險，它會等你回來，不會枯掉。', '井、羊、風鈴都可以碰一碰。多碰幾下，看看小龍會說什麼。', '做完一個地方的事，過一陣子再回去走走，會看到新的東西。']],
  ['海語', ['這個世界的英文叫作海語。招牌和路邊的牌子會把兩種字寫在一起。', '看到海語旁邊的小字卡，點一下就知道意思。看不懂也沒關係，故事一樣走得完。', '聽過的海語會收在手札裡。不想看到小字卡，可以在「設定」裡關掉。']],
  ['大道與小站', ['王國有五個大區。從一區的這頭走到那頭，大約要五分鐘。', '點上方的「沿路走」，就會沿著大道往下一個目的地走。按住地圖拖一下，就會停。', '大道旁有小路。走到盡頭，會遇見一個人，或是一件怪事。', '走到小站旁邊，可以休息、存檔，還能在手札蓋一枚木章。', '讀完故事，看看最後的「手札小註」，就知道故事裡的事和臺灣有什麼關係。']],
  ['喚名', ['失名者忘了自己是誰。每答對一題，牠的真名就會亮起幾個字，全部亮起來就贏了。', '答對一題得 1 顆星；連續答對，從第 3 題起每題得 2 顆，最多存 5 顆。3 顆星吐龍息，5 顆星合擊。用「守護」立盾要 2 顆星，牠頭上掛著紅牌子時只要 1 顆。', '牠頭上會預告下一步。看到紅牌子，就是牠要用力了，先立盾再答題。先答題的話，答錯會少 1 顆星。盾還立著，就不用再立。', '沙漏漏完，牠會照預告先行動一次。原來那一題還可以答，慢慢想沒關係。牠已經出手了，就等答完再立盾。', '真名亮了一半以後，可以點名字的空格，自己把剩下的字填滿。全對就贏，填錯了，牠會攻擊你們。', '希爾薇的劍很穩，小龍的龍息最重。存到 3 顆星，就讓牠吐一口。']],
  ['不想打、輸了怎麼辦', ['打到一半，隨時可以按「離開・重來」，選「先離開」或「從頭再打」。這樣不算輸，東西也不會少。', '想自己出招，按「改成手動」，馬上就能選。', '不會失去任何東西，用掉的湯和木籤也會還回來。', '希爾薇會陪你在營火邊看懂一題。之後可以「從戰鬥前重來」，也可以「回鎮上休息」，補給好了再去。', '在野外輸了，離城鎮近就回城，離得遠就坐在營火邊。想接著走，還是再試一次，都可以。', '看懂了會得到餘燼，下一場開場多 2 顆星，最多 5 顆。', '牠也記得你：你找回來的真名，會留下三分之一。']],
  ['讀信和故事', ['有虛線的詞，點一下就看得到意思。', '字太小或太大，按右上角的「字」換一種。', '不管讀到哪裡、答到哪一題，左上角都有「先離開」。下次找同一個人，就會從那一頁接著讀。', '回答問題時，可以翻回去再讀一次。', '答錯的題會寫進手札的「練習」，下次答對就劃掉。']],
  ['技能樹', ['點左下角的旅伴，再點「技能樹」，就能花技能點學新本事。', '希爾薇每升一級得 1 點，有劍、盾、路三條。小龍每升 4 級得 1 點，可以學五種法術。', '要從最下面那一格開始學，一格一格往上長。', '隨時可以按「重新點過」，點數會全部還給你，不用怕選錯。']],
  ['龍息與法術', ['每種失名者都少了一種氣息。龍天生就能吐出牠缺的那一種，打得最重。', '五種氣息各有本事：火會繼續燒，木會治療，冰讓對手沒力氣，風會還你星星，土會立起盾牌。', '在技能樹學會法術，就能自己選要吐哪一種。想治療就選木，想擋下大招就選土。', '打贏哪一種失名者，就練到哪一種氣息。氣息練得夠深，再配上那種心石，牠就能長大。', '長大的樣子決定本命氣息：多打三成，合擊時一起發動。兩種氣息的龍，合擊就有兩種本事。']],
  ['照顧小龍', ['點左下角的旅伴，再點「龍巢」，可以餵牠、陪牠玩、讓牠睡覺。', '想陪牠就回龍巢看看。就算隔了好幾天才回來，龍息也一樣有力。', '旁邊的「進化圖鑑」，看得到牠能長成哪些樣子、還缺什麼。']],
  ['裝備與詛咒', ['在行囊裡穿上裝備。商店、寶箱和故事裡都找得到。', '每個城鎮的路邊都有路砧。帶著材料和銅幣去，就能把裝備打磨得更好。', '想起名字的對手會留下材料。每天第一次找牠練習，也會再給一份。', '有些東西被詛咒了，穿上就脫不下來。贏過一場只有難題的戰鬥，才能解開。']],
  ['看故事', ['按「繼續」，下一句會接在同一頁下面。往上捲，前面說過的話都還在。', '想一次看完再慢慢讀，按「整段展開」。想換回來，按「一句一句」。', '回答問題以前忘了前面說什麼，按「往回看」就能翻回去找。', '想從頭再讀一次，打開手札的「任務」，按「從頭重讀」。', '委託做完以後，還可以「再走一次」。走完以前，鎮上的事都照舊。以前走過的路，手札會留著。']],
  ['天空和時間', ['小地圖下面有一小片天空。太陽和月亮從東邊升起，走到西邊落下。', '天空下面的數字，是現在真正的時間。點一下，會用一句話告訴你。', '月亮的圓缺和今天真正的月亮一樣。晚上可以跟家人到外面，看看是不是真的。']],
  ['存檔', ['進度會自動存，每次戰鬥開始前也會先存一次。', '想自己存一次，或換另一本書，點右上角的齒輪，打開「存檔」。']],
];
export const Guide = () => <>{PAGES.map(([title, lines]) => <section key={title} className="grow"><h3>{title}</h3><ul>{lines.map((l) => <li key={l}>{veil(l)}</li>)}</ul></section>)}</>;
