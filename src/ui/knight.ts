/**
 * 國一暑假，希爾薇從外面把門關上以後，全王國都想不起她是誰，連選單也是。
 * 從那一幕到把名字填回去為止，畫面上她的名字是三個空格（docs/ending-program.md 第 1 項）。
 */
import type { SaveData } from '../save/types.ts';

export const SHUT = 'm7-close-from-outside', BACK = 'm7-pick-up-the-pen';
export const BLANK = '＿＿＿';
export const forgottenIn = (p: Pick<SaveData['progress'], 'story'>): boolean => !!p.story[SHUT]?.ending && !p.story[BACK]?.ending;
/** App 每次重畫前設定 */
export const memory = { gone: false, /** 不在身邊，原因不拘 */ away: false, /** 孩子替龍取的名字；還沒打開書就是空的 */ dragon: '' };
export const her = (): string => (memory.gone ? BLANK : '希爾薇');
export const veil = (text: string): string => (memory.gone ? text.replaceAll('希爾薇', BLANK) : text);
