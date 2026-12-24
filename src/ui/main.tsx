import { createRoot } from 'react-dom/client';
import type { Backend } from '../save/book.ts';
import { App } from './App.tsx';
import './game.css';
import './battle.css';

/** 放在 iframe 裡時，外層網頁可先設定 iframe.gameBackend（Muse space，見 docs/playtest.md） */
function hostBackend(): Backend | undefined {
  try { return (window.frameElement as { gameBackend?: Backend } | null)?.gameBackend; } catch { return undefined; }
}

createRoot(document.getElementById('root')!).render(<App backend={hostBackend()} />);
