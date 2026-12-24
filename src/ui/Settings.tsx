/** 設定與學習紀錄：給孩子調整，也給家長看（SPEC 家長頁） */
import type { ReadingLevel } from '../content/schema.ts';
import type { GameAction } from '../save/actions.ts';
import type { SaveData, Subject, Subtitle } from '../save/types.ts';
import { readingLevels } from './content.ts';
import { SoundChoice, TimeChoice } from './Title.tsx';
import { voice } from './voice.ts';

const NAME: Partial<Record<Subject, string>> = { chinese: '國語', math: '數學', english: '英語', science: '自然', social: '社會' };
const LEVELS: readonly [ReadingLevel, string, string][] = [['retrieve', '找出訊息', '文章直接寫到的事'], ['infer', '推論', '沒有明說，要自己連起來'], ['interpret', '詮釋', '說明人物為什麼這樣做'], ['evaluate', '評鑑', '判斷哪個說法有根據']];
const SUBTITLES: readonly [Subtitle, string][] = [['zh', '中文'], ['both', '中英對照'], ['en', '只有英文'], ['listen', '先聽再看']];

const Meter = ({ label, value, text }: { label: string; value: number; text: string }) =>
  <div className="need"><span>{label}</span><i role="meter" aria-label={label} aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}><b style={{ width: `${value}%` }} /></i><span>{text}</span></div>;

export function Settings({ save, act, onClose }: { save: SaveData; act: (a: GameAction) => void; onClose: () => void }) {
  const { settings, progress } = save, days = progress.dailyStudy, most = Math.max(1, ...days.map((d) => d.answered));
  const levels = LEVELS.map(([id, name, what]) => {
    const all = readingLevels().filter(([, l]) => l === id).map(([q]) => q), right = all.filter((q) => progress.seen[q]).length, wrong = all.filter((q) => !progress.seen[q] && progress.wrongBook.includes(q)).length;
    return { id, name, what, right, tried: right + wrong };
  });
  const tried = (Object.keys(NAME) as Subject[]).map((s) => ({ s, ...progress.subjects[s] })).filter((x) => x.answered > 0);
  return (
    <section className="sheet nest">
      <h2>設定與學習紀錄</h2>
      <div className="scroll">
        <TimeChoice value={settings.time} onChange={(mode) => act({ type: 'time', mode })} />
        <SoundChoice on={settings.sound} onChange={(on) => act({ type: 'sound', on })} />
        <fieldset><legend>英文配音</legend>{([[true, '開啟'], [false, '關閉']] as const).map(([v, t]) => (
          <label key={t}><input type="radio" name="voice" checked={settings.voice === v} onChange={() => act({ type: 'voice', on: v })} />{t}</label>))}</fieldset>
        <fieldset className="wrap"><legend>對話字幕</legend>{SUBTITLES.map(([v, t]) => (
          <label key={v}><input type="radio" name="subtitle" checked={settings.subtitle === v} onChange={() => act({ type: 'subtitle', mode: v })} />{t}</label>))}</fieldset>
        <p className="soft">{voice.canSay('') ? '目前用這台裝置的英文語音代替，正式配音錄好後會換上。' : '這台裝置沒有英文語音，正式配音錄好之前聽不到聲音。'}長篇的信和故事不配音，讓孩子自己讀。</p>

        <div className="grow"><h3>最近 7 天</h3>
          {days.length === 0 ? <p className="soft">還沒有作答紀錄。</p> : days.map((d) => <Meter key={d.date} label={d.date.slice(5).replace('-', '/')} value={(d.answered / most) * 100} text={`${d.correct}/${d.answered} 題`} />)}</div>
        <div className="grow"><h3>各科答對率</h3>
          {tried.length === 0 ? <p className="soft">遇見失名者、讀信之後，這裡會出現紀錄。</p> : tried.map((x) => <Meter key={x.s} label={NAME[x.s]!} value={(x.correct / x.answered) * 100} text={`${x.correct}/${x.answered} 題`} />)}</div>
        <div className="grow"><h3>閱讀理解的四個層次</h3>
          {levels.map((l) => <div key={l.id}><Meter label={l.name} value={l.tried ? (l.right / l.tried) * 100 : 0} text={l.tried ? `${l.right}/${l.tried} 題` : '還沒讀到'} /><p className="soft">{l.what}</p></div>)}</div>
      </div>
      <button type="button" className="go" onClick={onClose}>回到旅途</button>
    </section>
  );
}
