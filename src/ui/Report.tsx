/** 學習紀錄：給家長看。只說哪個單元熟、哪個還在練，不排名、不寫輸了幾次（docs/difficulty.md 第 5 節） */
import { useState, type ReactNode } from 'react';
import curriculum from '../../data/curriculum.json';
import type { ReadingLevel } from '../content/schema.ts';
import { levelAt } from '../engine/reach.ts';
import { STANDING, standing } from '../engine/study.ts';
import type { SaveData, Subject } from '../save/types.ts';
import { readingLevels } from './content.ts';
import { ForParents } from './ForParents.tsx';
import { clearOdd, oddOnes } from './odd.ts';

const SUBJECTS: readonly (readonly [Subject, string])[] = [['chinese', '國語'], ['math', '數學'], ['english', '英語'], ['science', '自然'], ['social', '社會']];
const LEVELS: readonly [ReadingLevel, string, string][] = [['retrieve', '找出訊息', '文章直接寫到的事'], ['infer', '推論', '沒有明說，要自己連起來'], ['interpret', '詮釋', '說明人物為什麼這樣做'], ['evaluate', '評鑑', '有根據地說自己的看法']];
const GRADE = ['', '', '二年級', '三年級', '四年級', '五年級', '六年級', '國一'];

const Meter = ({ label, value, text }: { label: string; value: number; text: string }) =>
  <div className="need"><span>{label}</span><i role="meter" aria-label={label} aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}><b style={{ width: `${value}%` }} /></i><span>{text}</span></div>;

/** 這一科要列哪些單元：答過的，加上目前程度那個年級的 */
export function unitsToShow(subject: Subject, progress: Pick<SaveData['progress'], 'subjects' | 'units'>): { id: string; name: string; grades: number[] }[] {
  const near = levelAt(progress.subjects[subject].reach);
  return (curriculum.subjects.find((s) => s.id === subject)?.units ?? []).filter((u) => (progress.units[u.id]?.n || u.grades.includes(near)));
}

function OddList() {
  const [list, setList] = useState(oddOnes), [said, setSaid] = useState('');
  if (list.length === 0) return <p className="soft">答完題目，下面有「這題怪怪的」。按過的題號會列在這裡，只存在這臺裝置。</p>;
  const text = list.map((x) => `${x.at} ${x.id}`).join('\n');
  const copy = () => navigator.clipboard.writeText(text).then(() => setSaid('複製好了，可以貼給做遊戲的人。'), () => setSaid('這臺裝置不能自動複製，請長按下面的字自己選取。'));
  return <><p className="odd-list">{text}</p>
    <div className="row"><button type="button" className="quiet" onClick={() => { if (clearOdd()) { setList([]); setSaid(''); } }}>清掉</button><button type="button" className="quiet" onClick={() => void copy()}>複製題號</button></div>
    {said && <p className="soft" role="status">{said}</p>}</>;
}

export function Report({ head, save, onTruth }: { /** 面板的分頁列 */ head: ReactNode; save: SaveData; /** 打開「真的有這種事」 */ onTruth: () => void }) {
  const [more, setMore] = useState(false), { progress } = save, days = progress.dailyStudy, most = Math.max(1, ...days.map((d) => d.answered)), owed = Object.keys(progress.review).length;
  const levels = LEVELS.map(([id, name, what]) => {
    const all = readingLevels().filter(([, l]) => l === id).map(([q]) => q), right = all.filter((q) => progress.seen[q]).length, wrong = all.filter((q) => !progress.seen[q] && progress.wrongBook.includes(q)).length;
    return { id, name, what, right, tried: right + wrong };
  });
  return (
    <section className="sheet nest report">{head}
      <div className="scroll">
        <p className="soft">這一頁給大人看。「很熟」是最近十題大多答對；「還在練」的單元，之後會多遇到一點。</p>
        <details className="grow" onToggle={(e) => setMore(e.currentTarget.open)}><summary><b>這本書怎麼安排</b><span>份量、題目、一次玩多久</span></summary>{more && <ForParents onTruth={onTruth} />}</details>
        {SUBJECTS.map(([id, name]) => {
          const mine = progress.subjects[id], units = unitsToShow(id, progress);
          return <details key={id} className="grow" open={mine.answered > 0}><summary><b>{name}</b><span>{mine.answered ? `答過 ${mine.answered} 題，對 ${mine.correct} 題・題目大約在${GRADE[levelAt(mine.reach)]}` : '還沒遇到'}</span></summary>
            <ul className="units">{units.map((u) => { const s = standing(progress.units[u.id]); return <li key={u.id} className={s}><span>{u.name}</span><b>{STANDING[s]}</b></li>; })}</ul></details>;
        })}
        {owed > 0 && <p className="soft">有 {owed} 題從前答錯、後來補對了，隔幾天會混在戰鬥裡再遇到，連續三次都對才算學會。</p>}
        <div className="grow"><h3>最近 7 天</h3>
          {days.length === 0 ? <p className="soft">還沒有作答紀錄。</p> : days.map((d) => <Meter key={d.date} label={d.date.slice(5).replace('-', '/')} value={(d.answered / most) * 100} text={`${d.correct}/${d.answered} 題`} />)}</div>
        <div className="grow"><h3>閱讀理解的四個層次</h3>
          {levels.map((l) => <div key={l.id}><Meter label={l.name} value={l.tried ? (l.right / l.tried) * 100 : 0} text={l.tried ? `${l.right}/${l.tried} 題` : '還沒讀到'} /><p className="soft">{l.what}</p></div>)}</div>
        <div className="grow"><h3>覺得怪怪的題目</h3><OddList /></div>
      </div>
    </section>
  );
}
