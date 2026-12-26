/** 掛載遊戲。兩個入口：main-single.ts（全部在一個檔案）與 main-packs.ts（分包下載） */
import { createRoot } from 'react-dom/client';
import type { Backend } from '../save/book.ts';
import { App } from './App.tsx';
import { Safe } from './Safe.tsx';
import '../../assets/ui/controls.ts';
import './game.css';
import './pack.css';
import './opening.css';
import './battle.css';
import '../../assets/ui/kit.css';
import './walk.css';
import './overheard.css';
import './relive.css';
import './crest.css';
import './report.css';

/** 放在 iframe 裡時，外層網頁可先設定 iframe.gameBackend（Muse space，見 docs/playtest.md） */
function hostBackend(): Backend | undefined {
  try { return (window.frameElement as { gameBackend?: Backend } | null)?.gameBackend; } catch { return undefined; }
}

createRoot(document.getElementById('root')!).render(<Safe><App backend={hostBackend()} /></Safe>);
