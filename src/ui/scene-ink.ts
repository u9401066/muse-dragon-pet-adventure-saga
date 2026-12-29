import { months } from './early-ink.tsx';
import { clues } from './figure-ink.tsx';
import { evidence } from './evidence.tsx';

/** 圖包、網站、開發機的檔名都以節點為準。先拿掉查詢字串，避免其他圖也被疊上線索。 */
export function sceneInk(src: string, quote?: (script: string, node: string) => string | undefined) {
  const key = /(?:^|\/)([\w-]+--[\w-]+)\.webp(?:[?#]|$)/.exec(src)?.[1];
  if (!key) return;
  const file = key + '.webp';
  if (key === 'ch-g3-eleventh-chime--p03') return months(quote?.('ch-g3-eleventh-chime', 'p03'));
  return clues(file) ?? evidence(file, key === 'm7-wrong-word--a16' ? quote?.('m7-wrong-word', 'c1') : undefined);
}
