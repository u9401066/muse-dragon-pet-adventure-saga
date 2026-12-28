/** 設定：字的大小、聲音、字幕、限時 */
import { useState, type ReactNode } from 'react';
import { gauge, useGauge } from './gauge.ts';
import { STAMP } from './version.ts';
import type { GameAction } from '../save/actions.ts';
import type { SaveData, SeaStep, Subtitle, TalkMode } from '../save/types.ts';
import { PACING, SIZES } from './desk.ts';
import { SoundChoice, TimeChoice } from './Title.tsx';
import { GentleChoice } from '../../assets/gentle/Control.tsx';
import { SkyChoice } from '../../assets/map/daylight/SkyChoice.tsx';
import { RichChoice } from './world/fx/RichChoice.tsx';
import { StillChoice } from './StillChoice.tsx';
import { voice } from './voice.ts';
import { readAll } from '../engine/novel.ts';
import type { Reader as Who } from './truth/doors.tsx';
import { Credits } from './Credits.tsx';

const SEA: readonly [SeaStep, string][] = [['off', '不加'], ['few', '慢慢加'], ['more', '多一點']];
const SUBTITLES: readonly [Subtitle, string][] = [['zh', '中文'], ['both', '中英對照'], ['en', '只有英文'], ['listen', '先聽再看']];

const TALKS: readonly [TalkMode, string][] = [['quiet', '安靜'], ['normal', '適中'], ['chatty', '健談'], ['off', '關']];

/** 版號。連點五下，地圖上會多顯示每秒畫幾格，給回報問題的人看（gauge.ts） */
function Edition() {
  const on = useGauge(), [touched, setTouched] = useState(false);
  return <p className="soft"><button type="button" className="edition" onClick={(e) => { if (gauge.tap(e.timeStamp)) setTouched(true); }}>{STAMP}</button>
    {touched && <span role="status">{on ? '地圖上會顯示 FPS。再點五下就收起來。' : 'FPS 收起來了。'}</span>}</p>;
}

export function Settings({ head, save, act, onNovel, onTruth }: { /** 面板的分頁列 */ head: ReactNode; save: SaveData; act: (a: GameAction) => void; /** 翻開電子小說 */ onNovel: () => void; onTruth: (who: Who) => void }) {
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
        <StillChoice />
        <SkyChoice />
        <RichChoice />
        <SoundChoice on={settings.sound} onChange={(on) => act({ type: 'sound', on })} />
        <fieldset><legend>英文配音</legend>{([[true, '開啟'], [false, '關閉']] as const).map(([v, t]) => (
          <label key={t}><input type="radio" name="voice" checked={settings.voice === v} onChange={() => act({ type: 'voice', on: v })} />{t}</label>))}</fieldset>
        <fieldset className="wrap"><legend>失名者走過來</legend>{([['rare', '偶爾'], ['normal', '適中'], ['often', '常常'], ['off', '關掉']] as const).map(([v, t]) => (
          <label key={v}><input type="radio" name="encounters" checked={(settings.encounters ? settings.encounterRate ?? 'rare' : 'off') === v}
            onChange={() => act(v === 'off' ? { type: 'encounters', on: false } : { type: 'encounters', on: true, rate: v })} />{t}</label>))}</fieldset>
        <p className="soft">在大地圖上，看得到失名者走來走去。牠看到你會走過來，碰到就開始喚名。不想打就往旁邊走，牠追不快。關掉以後，路上只剩住下來的夥伴。</p>
        <fieldset className="wrap"><legend>路上的話</legend>{TALKS.map(([v, t]) => (
          <label key={v}><input type="radio" name="talk" checked={settings.talk === v} onChange={() => act({ type: 'talk', mode: v })} />{t}</label>))}</fieldset>
        <p className="soft">在野外或城鎮裡走路的時候，偶爾會聽見一兩句話，不用停下來。聽過的都收在手札的「見聞」裡。</p>
        <fieldset className="wrap"><legend>海語字卡</legend>{SEA.map(([v, t]) => (
          <label key={v}><input type="radio" name="sea" checked={settings.sea === v} onChange={() => act({ type: 'sea', step: v })} />{t}</label>))}</fieldset>
        <p className="soft">讀對話的時候，底下偶爾多一個英文字和它的意思。三、四年級的故事一次一個字，五年級起是一整句。看不懂也不影響故事。</p>
        <fieldset className="wrap"><legend>對話字幕</legend>{SUBTITLES.map(([v, t]) => (
          <label key={v}><input type="radio" name="subtitle" checked={settings.subtitle === v} onChange={() => act({ type: 'subtitle', mode: v })} />{t}</label>))}</fieldset>
        <p className="soft">石磨鎮第一章有錄好的英文配音。其他地方{voice.canSay('') ? '先用這臺裝置的英文語音代替。' : '還沒有配音，這臺裝置也沒有英文語音，所以聽不到聲音。'}長篇的信和故事不配音，讓孩子自己讀；海語的紙頁可以按「念給我聽」。</p>

        <Edition />
        <Credits finished={readAll(save.progress)} onNovel={onNovel} onTruth={() => onTruth('child')} />
      </div>
    </section>
  );
}
