/** 製作群、來源與致謝，還有整本電子小說的入口。設定與首頁的選單共用 */
import { useState } from 'react';
import { GAME } from './game.ts';
import { Studies } from './Studies.tsx';

/** 名字與致敬的話由作者親自指定（2026-12-27），要改先問作者（AGENTS.md） */
export const CREDITS: readonly (readonly [string, string])[] = [
  ['高子平', '作者。企劃、監製與世界觀定案'],
  ['Yui', '五年級。出點子、試玩'],
  ['yuki', '三年級。出點子、試玩'],
  ['Claude', '程式、劇本、題庫與系統設計'],
  ['Codex', '美術、戰鬥演出與商品'],
  ['Muse', '英文配音、實機測試、戰鬥平衡與插圖'],
];

const TRIBUTE = '不務正業的醫師工程師，透過 AI，終於有機會致敬劍灣的三位醫師前輩。';

export function Credits({ finished, onNovel, onTruth }: { /** 讀完全書了 */ finished: boolean; onNovel: () => void; /** 打開「真的有這種事」 */ onTruth: () => void }) {
  const [ask, setAsk] = useState(false);
  return <>
    <div className="grow credits"><h3>製作群</h3><ul>{CREDITS.map(([who, what]) => <li key={who}><b>{who}</b><span>{what}</span></li>)}</ul><p className="tribute">{TRIBUTE}<small>高子平</small></p></div>
    <Studies />
    <div className="grow"><h3>《{GAME.name}》電子小說</h3>
      <p className="soft">{finished ? '你走過的整個故事，從頭排成一本書。支線和路上的事收在外傳裡。' : '整個故事排成一本書，支線和路上的事收在外傳裡。讀完全部的故事以後，首頁也會出現這一本。'}</p>
      {ask ? <><p className="note">書裡會從頭寫到結局。還沒走到的地方，也會先知道。要現在翻開嗎？</p>
        <div className="row"><button type="button" data-back className="quiet" onClick={() => setAsk(false)}>先不看</button><button type="button" className="go" onClick={onNovel}>翻開小說</button></div></>
        : <button type="button" className="quiet" onClick={() => (finished ? onNovel() : setAsk(true))}>讀整本小說</button>}</div>
    <div className="grow"><h3>真的有這種事</h3>
      <p className="soft">故事裡有些事，在真的世界也找得到。你讀過的，這裡都有寫：哪裡是真的，哪裡是編的，還有是從哪裡查來的。</p>
      <button type="button" className="quiet" data-truth onClick={onTruth}>看看哪些是真的</button></div>
    <div className="grow"><h3>來源與致謝</h3><p className="soft">英文配音由 Muse 的文字轉語音工具產生，是 AI 生成語音，不是真人聲音。圖片由 Codex 與 Muse 以 AI 繪圖工具製作。音樂與音效為本作原創。題目大部分自編，一部分取自網路上公開的題庫，其中有兩份的原作者沒有標示授權，若有意見會撤下。字型為芫荽等開源字型（SIL Open Font License 1.1）；名字石上的隸書是中華民國教育部的「教育部隸書」（創用 CC 姓名標示－禁止改作 3.0 臺灣版）。</p></div>
  </>;
}
