import { clues } from './figure-ink.tsx';
import { evidence } from './evidence.tsx';

/** 圖包、網站、開發機的檔名都以節點為準。先拿掉查詢字串，避免其他圖也被疊上線索。 */
export function sceneInk(src: string, prompt?: (script: string, node: string) => string | undefined) {
  const key = /(?:^|\/)([\w-]+--[\w-]+)\.webp(?:[?#]|$)/.exec(src)?.[1];
  if (!key) return;
  const file = key + '.webp';
  return clues(file) ?? evidence(file, key === 'm7-wrong-word--a16' ? prompt?.('m7-wrong-word', 'c1') : undefined);
}
