/** 設定與學習紀錄：給孩子調整，也給家長看（SPEC 家長頁） */
import type { ReactNode } from 'react';
import { STAMP } from './version.ts';
import type { ReadingLevel } from '../content/schema.ts';
import type { GameAction } from '../save/actions.ts';
import type { SaveData, Subject, Subtitle, TalkMode } from '../save/types.ts';
import { readingLevels } from './content.ts';
import { PACING, SIZES } from './desk.ts';
import { SoundChoice, TimeChoice } from './Title.tsx';
import { SkyChoice } from '../../assets/map/daylight/SkyChoice.tsx';
import { voice } from './voice.ts';

const NAME: Partial<Record<Subject, string>> = { chinese: '國語', math: '數學', english: '英語', science: '自然', social: '社會' };
const LEVELS: readonly [ReadingLevel, string, string][] = [['retrieve', '找出訊息', '文章直接寫到的事'], ['infer', '推論', '沒有明說，要自己連起來'], ['interpret', '詮釋', '說明人物為什麼這樣做'], ['evaluate', '評鑑', '判斷哪個說法有根據']];
const SUBTITLES: readonly [Subtitle, string][] = [['zh', '中文'], ['both', '中英對照'], ['en', '只有英文'], ['listen', '先聽再看']];

const TALKS: readonly [TalkMode, string][] = [['quiet', '安靜'], ['normal', '適中'], ['chatty', '健談'], ['off', '關']];

const Meter = ({ label, value, text }: { label: string; value: number; text: string }) =>
  <div className="need"><span>{label}</span><i role="meter" aria-label={label} aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}><b style={{ width: `${value}%` }} /></i><span>{text}</span></div>;

/** 掛名只寫角色與產品名，不寫作者的姓名（AGENTS.md） */
export const CREDITS: readonly (readonly [string, string])[] = [
  ['作者', '企劃、監製與世界觀定案'],
  ['Claude', '程式、劇本、題庫與系統設計'],
  ['Codex', '美術、戰鬥演出與商品'],
  ['Muse', '英文配音、實機測試、戰鬥平衡與插圖'],
];

export function Settings({ head, save, act }: { /** 面板的分頁列 */ head: ReactNode; save: SaveData; act: (a: GameAction) => void }) {
  const { settings, progress } = save, days = progress.dailyStudy, most = Math.max(1, ...days.map((d) => d.answered));
  const levels = LEVELS.map(([id, name, what]) => {
    const all = readingLevels().filter(([, l]) => l === id).map(([q]) => q), right = all.filter((q) => progress.seen[q]).length, wrong = all.filter((q) => !progress.seen[q] && progress.wrongBook.includes(q)).length;
    return { id, name, what, right, tried: right + wrong };
  });
  const tried = (Object.keys(NAME) as Subject[]).map((s) => ({ s, ...progress.subjects[s] })).filter((x) => x.answered > 0);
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
        <fieldset className="wrap"><legend>對話字幕</legend>{SUBTITLES.map(([v, t]) => (
          <label key={v}><input type="radio" name="subtitle" checked={settings.subtitle === v} onChange={() => act({ type: 'subtitle', mode: v })} />{t}</label>))}</fieldset>
        <p className="soft">石磨鎮第一章有錄好的英文配音。其他地方{voice.canSay('') ? '先用這臺裝置的英文語音代替。' : '還沒有配音，這臺裝置也沒有英文語音，所以聽不到聲音。'}長篇的信和故事不配音，讓孩子自己讀；海語的紙頁可以按「念給我聽」。</p>

        <p className="soft">{STAMP}</p>
        <div className="grow credits"><h3>製作群</h3><ul>{CREDITS.map(([who, what]) => <li key={who}><b>{who}</b><span>{what}</span></li>)}</ul></div>
        <div className="grow"><h3>來源與致謝</h3><p className="soft">英文配音由 Muse 的文字轉語音工具產生，是 AI 生成語音，不是真人聲音。圖片由 Codex 與 Muse 以 AI 繪圖工具製作。音樂與音效為本作原創。字型為芫荽（SIL Open Font License 1.1）。</p></div>

        <div className="grow"><h3>最近 7 天</h3>
          {days.length === 0 ? <p className="soft">還沒有作答紀錄。</p> : days.map((d) => <Meter key={d.date} label={d.date.slice(5).replace('-', '/')} value={(d.answered / most) * 100} text={`${d.correct}/${d.answered} 題`} />)}</div>
        <div className="grow"><h3>各科答對率</h3>
          {tried.length === 0 ? <p className="soft">遇見失名者、讀信之後，這裡會出現紀錄。</p> : tried.map((x) => <Meter key={x.s} label={NAME[x.s]!} value={(x.correct / x.answered) * 100} text={`${x.correct}/${x.answered} 題`} />)}</div>
        <div className="grow"><h3>閱讀理解的四個層次</h3>
          {levels.map((l) => <div key={l.id}><Meter label={l.name} value={l.tried ? (l.right / l.tried) * 100 : 0} text={l.tried ? `${l.right}/${l.tried} 題` : '還沒讀到'} /><p className="soft">{l.what}</p></div>)}</div>
      </div>
    </section>
  );
}
