/** 帶走一本：存成檔案，或複製成文字。存不進去、畫面壞掉時也用這一顆（docs/save-vault.md） */
import { useState } from 'react';
import { packSave } from '../save/carry.ts';
import { codeOf } from '../save/code.ts';
import type { SaveData } from '../save/types.ts';
import { filed } from './storage.ts';

/** 檔名只寫第幾本和日期，不寫孩子取的名字 */
export function saveFile(kind: '存檔' | '原檔', slot: number, text: string): void {
  const d = new Date(), url = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: `歸名物語${kind}-第${slot + 1}本-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.txt` });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
/** 把一本存成檔案，記下今天的日期 */
export async function saveBook(slot: number, save: SaveData): Promise<void> {
  saveFile('存檔', slot, await packSave(save)); filed.note(codeOf(slot, save));
}

export function Take({ slot, save }: { slot: number; save: SaveData }) {
  const [said, setSaid] = useState(''), [taken, setTaken] = useState(false);
  const file = () => void saveBook(slot, save).then(() => { setTaken(true); setSaid('存成檔案了，在手機的「檔案」或「下載」裡。沒看到的話，改按「複製成文字」。'); }, () => setSaid('這次沒有帶走，再按一次試試。'));
  const copy = () => void packSave(save).then((text) => navigator.clipboard.writeText(text)).then(() => setSaid('複製好了。貼到記事本，收在安全的地方。'), () => setSaid('這臺裝置不能自動複製。請大人幫忙看看。'));
  return <><button type="button" className="go" onClick={file}>帶走這本書</button>
    {taken && <button type="button" className="quiet" onClick={copy}>複製成文字</button>}
    {said && <p className="soft" role="status">{said}</p>}</>;
}
