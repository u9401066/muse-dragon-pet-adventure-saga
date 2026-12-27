/** 檢查面板：網址加上 ?debug=1 才有。放在 Safe 外面，遊戲畫面壞掉時仍然看得到（src/ui/peek.ts） */
import { useEffect, useState, type CSSProperties } from 'react';
import { look, NONE, reportOf, type Line } from './peek.ts';
import type { Play } from './usePlay.ts';

const box: CSSProperties = { position: 'fixed', zIndex: 100, left: 8, right: 8, top: 'calc(8px + env(safe-area-inset-top))', maxWidth: 464, maxHeight: '70dvh', margin: '0 auto', overflowY: 'auto', padding: 12, borderRadius: 8, background: 'rgb(20 24 28 / .94)', color: '#f2f2ec', font: '14px/1.6 system-ui, sans-serif', userSelect: 'text', WebkitUserSelect: 'text' };
const key: CSSProperties = { minHeight: 44, padding: '4px 14px', border: '1px solid #8a949c', borderRadius: 8, background: '#2f3a42', color: '#fff', font: 'inherit' };
const tag: CSSProperties = { ...key, position: 'fixed', zIndex: 100, left: 0, top: '42dvh', borderRadius: '0 8px 8px 0', background: 'rgb(20 24 28 / .8)', font: '14px system-ui, sans-serif' };

export function Peek({ read }: { /** 遊戲目前的狀態 */ read: () => Play | null }) {
  const [open, setOpen] = useState(false), [lines, setLines] = useState<Line[]>([]), [said, setSaid] = useState('');
  useEffect(() => {
    const tick = () => setLines(look(read()));
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [read]);
  const lost = lines.some(([label, text]) => (label === '缺圖' || label === '錯誤') && text !== NONE);
  if (!open) return <button type="button" style={tag} onClick={() => { setOpen(true); setSaid(''); }}>{lost ? '檢查！' : '檢查'}</button>;
  const copy = async () => {
    try { await navigator.clipboard.writeText(reportOf(lines)); setSaid('複製好了，貼給 Claude，再加一句哪裡怪。'); }
    catch { setSaid('這臺裝置不能自動複製，請直接截圖。'); }
  };
  return <section style={box} aria-label="檢查面板">
    <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}><button type="button" style={key} onClick={() => void copy()}>複製回報</button><button type="button" style={key} onClick={() => setOpen(false)}>收起來</button></div>
    {said && <p role="status" style={{ margin: '0 0 8px' }}>{said}</p>}
    <dl style={{ margin: 0 }}>{lines.map(([label, text]) => <div key={label} style={{ display: 'flex', gap: 8 }}><dt style={{ flex: 'none', width: '4.5em', color: '#b8c4cc' }}>{label}</dt><dd style={{ margin: 0, whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>{text}</dd></div>)}</dl>
  </section>;
}
