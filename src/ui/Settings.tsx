/** 設定：字的大小、聲音、字幕、限時 */
import type { ReactNode } from 'react';
import { STAMP } from './version.ts';
import type { GameAction } from '../save/actions.ts';
import type { SaveData, SeaStep, Subtitle, TalkMode } from '../save/types.ts';
import { PACING, SIZES } from './desk.ts';
import { SoundChoice, TimeChoice } from './Title.tsx';
import { GentleChoice } from '../../assets/gentle/Control.tsx';
import { SkyChoice } from '../../assets/map/daylight/SkyChoice.tsx';
import { voice } from './voice.ts';

const SEA: readonly [SeaStep, string][] = [['off', '不加'], ['few', '慢慢加'], ['more', '多一點']];
const SUBTITLES: readonly [Subtitle, string][] = [['zh', '中文'], ['both', '中英對照'], ['en', '只有英文'], ['listen', '先聽再看']];

const TALKS: readonly [TalkMode, string][] = [['quiet', '安靜'], ['normal', '適中'], ['chatty', '健談'], ['off', '關']];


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

export function Settings({ head, save, act }: { /** 面板的分頁列 */ head: ReactNode; save: SaveData; act: (a: GameAction) => void }) {
  const { settings } = save;
  return (
    <section className="sheet nest">{head}
      <div className="scroll">
        <fieldset><legend>字的大小</legend>{SIZES.map(([v, t]) => (
          <label key={v}><input type="radio" name="text" checked={settings.text === v} onChange={() => act({ type: 'text', size: v })} />{t}</label>))}</fieldset>
        <p className="sample">信和故事的字，會是這個大小。</p>
        <fieldset><legend>讀對話的方式</legend>{PACING.map(([v, t]) => (
          <label key={v}><input type="radio" name="pace" checked={settings.pace === v} onChange={() => act({ type: 'pace', pace: v })} />{t}</label>))}</fieldset>
        <p className="soft">一句一句：按一下，下一句接在同一頁下面。整段：先把這一段全部排出來，讀完再往下走。讀故事的時候也可以換。</p>
        <TimeChoice value={settings.time} onChange={(mode) => act({ type: 'time', mode })} />
        <GentleChoice />
        <SkyChoice />
        <SoundChoice on={settings.sound} onChange={(on) => act({ type: 'sound', on })} />
        <fieldset><legend>英文配音</legend>{([[true, '開啟'], [false, '關閉']] as const).map(([v, t]) => (
          <label key={t}><input type="radio" name="voice" checked={settings.voice === v} onChange={() => act({ type: 'voice', on: v })} />{t}</label>))}</fieldset>
        <fieldset><legend>路上遇見影子</legend>{([[true, '會'], [false, '不會']] as const).map(([v, t]) => (
          <label key={t}><input type="radio" name="encounters" checked={settings.encounters === v} onChange={() => act({ type: 'encounters', on: v })} />{t}</label>))}</fieldset>
        <p className="soft">在大地圖上走遠路，偶爾會遇見失名者的影子。可以練習，也可以繞開，不管輸贏，東西都不會少。</p>
        <fieldset className="wrap"><legend>路上的話</legend>{TALKS.map(([v, t]) => (
          <label key={v}><input type="radio" name="talk" checked={settings.talk === v} onChange={() => act({ type: 'talk', mode: v })} />{t}</label>))}</fieldset>
        <p className="soft">在城鎮裡走路的時候，偶爾會聽見旅伴說一兩句話，不用停下來。聽過的都收在手札的「見聞」裡。</p>
        <fieldset className="wrap"><legend>海語字卡</legend>{SEA.map(([v, t]) => (
          <label key={v}><input type="radio" name="sea" checked={settings.sea === v} onChange={() => act({ type: 'sea', step: v })} />{t}</label>))}</fieldset>
        <p className="soft">讀對話的時候，底下偶爾多一個英文字和它的意思。三、四年級的故事一次一個字，五年級起是一整句。看不懂也不影響故事。</p>
        <fieldset className="wrap"><legend>對話字幕</legend>{SUBTITLES.map(([v, t]) => (
          <label key={v}><input type="radio" name="subtitle" checked={settings.subtitle === v} onChange={() => act({ type: 'subtitle', mode: v })} />{t}</label>))}</fieldset>
        <p className="soft">石磨鎮第一章有錄好的英文配音。其他地方{voice.canSay('') ? '先用這臺裝置的英文語音代替。' : '還沒有配音，這臺裝置也沒有英文語音，所以聽不到聲音。'}長篇的信和故事不配音，讓孩子自己讀；海語的紙頁可以按「念給我聽」。</p>

        <p className="soft">{STAMP}</p>
        <div className="grow credits"><h3>製作群</h3><ul>{CREDITS.map(([who, what]) => <li key={who}><b>{who}</b><span>{what}</span></li>)}</ul><p className="tribute">{TRIBUTE}<small>高子平</small></p></div>
        <div className="grow"><h3>來源與致謝</h3><p className="soft">英文配音由 Muse 的文字轉語音工具產生，是 AI 生成語音，不是真人聲音。圖片由 Codex 與 Muse 以 AI 繪圖工具製作。音樂與音效為本作原創。字型為芫荽等開源字型（SIL Open Font License 1.1）；名字石上的隸書是中華民國教育部的「教育部隸書」（創用 CC 姓名標示－禁止改作 3.0 臺灣版）。</p></div>
      </div>
    </section>
  );
}
