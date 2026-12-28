/** 真名空格裡的古字。安心顯示時維持空白；篆書和盧恩的字型沒到以前也空著，不拿別的字代替 */
import { gentle } from '../../../assets/gentle/mode.ts';
import type { Foe } from '../../content/schema.ts';
import { useOldFont } from '../old-font.ts';
import { oldGlyph } from './script.ts';

/** 只有這兩種會露餡：篆書就是那個字本身，盧恩多半的手機沒有 */
const FONT: Readonly<Record<string, string>> = { seal: 'Seal Game', rune: 'Rune Game' };

export function Old({ foe, char, at }: { foe: Pick<Foe, 'id' | 'kind'>; char: string; at: number }) {
  const g = gentle() ? undefined : oldGlyph(foe, char, at);
  const ready = useOldFont(g ? FONT[g.script] ?? null : null, g?.text ?? '');
  return g && ready === 'ok' ? <span className={`old ${g.script}`} aria-hidden="true">{g.text}</span> : null;
}
