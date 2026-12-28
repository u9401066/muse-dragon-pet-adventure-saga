/** 給家長的說明：這本書怎麼安排、孩子會讀到多少、練到什麼（docs/parents.md）。數字由 bun run content 產生；不寫地名、人名與結局 */
import planJson from '../content/plan.json';
import type { Plan } from '../content/plan.ts';

const { volumes } = planJson as Plan;
const GRADE: Record<number, string> = { 3: '三年級', 4: '四年級', 5: '五年級', 6: '六年級', 7: '國一' };
const wan = (n: number) => `${(n / 10000).toFixed(1)} 萬字`;
const sum = (f: (v: Plan['volumes'][number]) => number) => volumes.reduce((n, v) => n + f(v), 0);
/** 四種閱讀題，一種一行：名字和題數擺在一起，不用自己數第幾個 */
const LEVELS = [['retrieve', '找出訊息'], ['infer', '推論'], ['interpret', '說明理由'], ['evaluate', '判斷好壞']] as const;
/** 一段故事平均讀多久：每分鐘 250 字 */
const minutes = Math.round(sum((v) => v.told) / sum((v) => v.acts) / 250 / 5) * 5;

export function Parents({ onTruth }: { /** 打開「真的有這種事」 */ onTruth: () => void }) {
  return <>
    <div className="grow"><h3>這是什麼樣的遊戲</h3>
      <p>這是一本可以走進去的長篇小說。孩子跟著故事走，讀信、讀告示、聽人說話，再想辦法幫忙。大部分的時間都在讀。</p>
      <p>五個年級是同一個故事，從三年級讀到國一。愈往後，要讀的愈長，要想的也愈多。每個孩子都從第一章開始，不用先選年級。</p>
      <p>這一頁只說安排，不說劇情，可以放心看。</p></div>
    <div className="grow"><h3>五個年級的份量</h3>
      {volumes.map((v) => <details key={v.grade} className="plan"><summary><b>{GRADE[v.grade]}</b><span>主線 {v.acts} 段・約 {wan(v.told)}</span></summary>
        <ul>
          <li><span>主線大約要玩</span><b>{v.hours[0]} 到 {v.hours[1]} 小時</b></li>
          <li><span>文章裡的閱讀題</span><b>{v.main.questions} 題</b></li>
          {LEVELS.map(([k, name]) => <li key={k} className="part"><span>{name}</span><b>{v.levels[k]} 題</b></li>)}
          <li><span>主線的戰鬥</span><b>{v.main.fights} 場</b></li>
          {v.sides > 0 && <li><span>自己選要不要做的故事</span><b>{v.sides} 篇・約 {wan(v.side.chars)}</b></li>}
          {v.books > 0 && <li><span>書庫裡的短文</span><b>{v.books} 篇</b></li>}
        </ul>
        {v.terms.map((t) => <section key={t.term}><h4>{t.term}　{t.acts} 段</h4>
          {t.skills.map((s) => <p key={s.subject}><b>{s.subject}</b>{s.list.join('、')}</p>)}</section>)}
      </details>)}
      <p className="soft">時數是用字數和題數算的估計，前面是讀得順的孩子，後面是還在練習的孩子，還沒有很多孩子實測過。停下來想、重讀和聽朗讀都沒有算，所以久一點很正常。學期底下列的，是故事裡會用到的本領。整理時參考 108 課綱，不是官方教材。</p></div>
    <div className="grow"><h3>一次玩多久</h3>
      <p>一段主線光是讀，大約 {minutes} 分鐘，再加上走路和戰鬥。隨時可以停，下次會從同一頁接著讀。</p>
      <p>沒有每天簽到，幾天沒玩也不會扣東西。沒有廣告，也沒有要花錢的地方。</p></div>
    <div className="grow"><h3>進度放在哪裡、怎麼保住</h3>
      <p>從網站玩的時候，進度放在這臺裝置的瀏覽器裡，沒有傳到別的地方。換手機或換另一個瀏覽器，不會自己跟過去。</p>
      <p>清除瀏覽器的網站資料以後，進度可能會不見；很久沒有打開、用無痕視窗，或是從聊天 App 裡面打開，也有這個可能。</p>
      <p>想保住它，可以偶爾存成一個檔案：回到首頁，按「選單」裡的「搬存檔與備份」，再按「存成檔案」。那一頁會寫上次是哪一天存的。放長假以前、換手機以前，先存一份比較放心。要拿回來，就在同一頁按「打開存檔檔案」。</p>
      <p className="soft">遊戲會自己留下每一本最近玩過的五天，刪錯了可以在同一頁拿回來。不過它和進度放在同一個瀏覽器，清掉網站資料時會一起不見。檔案裡有孩子取的名字和答題紀錄，請不要公開。</p></div>
    <div className="grow"><h3>題目怎麼出</h3>
      <p>戰鬥會出國語、數學、英語、自然、社會的題目。一開始都從三年級出，孩子答得穩了，才慢慢加深；連續答錯，就退回來一點。五科分開算。</p>
      <p>答錯的題會說明為什麼，隔幾天再混進來考一次。連續三次都對，才算學會。文章裡的題、聽寫和動手題不會自己再考；想再試，可以從手札「練習」那一頁的「寫錯的題」翻回去。</p>
      <p>文章裡的閱讀題有四種：找出寫到的事、推出沒寫的事、說明人物為什麼這樣做、判斷寫得好不好。第一次選錯，會告訴孩子答案在哪一段附近，讓他回去讀；第二次還是不對，就翻開解說往下走。答錯不會扣東西。</p></div>
    <div className="grow"><h3>沙盤在玩什麼</h3>
      <p>手札的「見聞」裡有一盤沙。孩子推高、挖低、下雨，看水改走哪裡。裡面有五個可以自己選的挑戰，不計分，也沒有獎勵。</p>
      <p>水是用估計淹水的簡化方法即時算的，水量前後對得上，適合比較「改了這裡，那裡會怎樣」。它不是真的淹水預報。</p></div>
    <div className="grow"><h3>陪孩子的時候</h3>
      <p>可以問他：「你為什麼這樣選？」「是哪一句話讓你這樣想的？」這比問他對了幾題，更能知道他讀懂了沒有。</p>
      <p>輸了不會扣東西，太難也能先離開。他想停在同一個地方很久，也沒有關係。</p></div>
    <div className="grow"><h3>讀到難過的地方</h3>
      <p>不用急著安慰，也不用趕著翻下一頁。可以先陪他坐一下，問他：「你覺得他現在心裡怎麼樣？」他不想說，也沒有關係。</p>
      <p>可以告訴他，這一段你也覺得難過。想停就停，下次會從同一頁接著讀。</p>
      <p>如果過了好幾天還是放不下，或讓他想起自己身邊的事，就先不讀，陪他聊聊。需要的時候，也可以找學校的老師或輔導老師。</p></div>
    <div className="grow"><h3>哪些是真的</h3>
      <p>故事裡有很多事是照真的事改的。每一件都寫了哪裡是真的、哪裡是編的，還有資料從哪裡來。</p>
      <p>這一頁會提到劇情，打開前會先問一次。</p>
      <button type="button" className="quiet" onClick={onTruth}>真的有這種事</button></div>
    <div className="grow"><h3>先讓你知道</h3>
      <p>故事會談到忘記、想念、離別、大風雪和洪水。沒有血腥的畫面，壞掉的事也會有人一起修。</p>
      <p>孩子如果怕某些畫面，可以在設定裡打開「安心顯示」。</p>
      <p>想看他練得怎麼樣，進到遊戲以後，點右上角的齒輪，打開「學習」那一頁。那裡不排名次。</p></div>
  </>;
}
