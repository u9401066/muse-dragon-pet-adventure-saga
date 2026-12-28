/** 掛載遊戲。兩個入口：main-single.ts（全部在一個檔案）與 main-packs.ts（分包下載） */
import { createRoot } from 'react-dom/client';
import type { Backend } from '../save/book.ts';
import { App } from './App.tsx';
import { watchMishaps } from './mishaps.ts';
import { Safe } from './Safe.tsx';
import { watchFonts } from './typeface.ts';
import { lane, openWorld } from './world-door.ts';
import type { Play } from './usePlay.ts';
import { trial } from './world/link.ts';
import '../../assets/ui/controls.ts';
import './game.css';
import './fonts/cover.css';
import './pack.css';
import './opening.css';
import './battle.css';
import '../../assets/ui/kit.css';
import './walk.css';
import './overheard.css';
import './relive.css';
import './crest.css';
import './report.css';
import './stones.css';
import '../../assets/ui/fit063.css';
import { sun } from '../../assets/map/daylight/sun.ts';
import { isForced } from '../../assets/map/daylight/weather.ts';
import { trackViewport } from '../../assets/ui/usable.ts';

/** 放在 iframe 裡時，外層網頁可先設定 iframe.gameBackend（Muse space，見 docs/playtest.md） */
function hostBackend(): Backend | undefined {
  try { return (window.frameElement as { gameBackend?: Backend } | null)?.gameBackend; } catch { return undefined; }
}

trackViewport(window);
watchMishaps();
// 封面一畫出來就抓遊戲世界，小字型排在它後面；抓不到由 useWalk.ts 說
void openWorld().catch(() => undefined);
watchFonts(lane());
const root = createRoot(document.getElementById('root')!);
const start = () => root.render(<Safe><App backend={hostBackend()} /></Safe>);
// 檢查面板另外一包，網址加上 ?debug=1 才下載；平常的網址完全沒有它
if (new URLSearchParams(location.search).has('debug')) {
  const sky = new URLSearchParams(location.search).get('weather');
  if (isForced(sky)) sun.weather = sky;
  if (new URLSearchParams(location.search).get('roam') === 'soon') { trial.soon = true; trial.watch = (wilds) => { Object.assign(window, { wilds }); }; }
  let now: Play | null = null;
  const read = () => now;
  void Promise.all([import('./Peek.tsx'), import('./peek.ts')]).then(([{ Peek }, { record }]) => {
    record();
    root.render(<><Safe><App backend={hostBackend()} onPlay={(p) => { now = p; }} /></Safe><Peek read={read} /></>);
  }, start);
} else start();
