/** 閱讀用的三樣東西：字的大小、對話一句一句還是整段看、書籤。由 App 提供 */
import { createContext } from 'react';
import type { Pace, SaveData, TextSize } from '../save/types.ts';

export type Mark = SaveData['progress']['marks'][string];
export interface Desk { size: TextSize; resize: (size: TextSize) => void; pace: Pace; repace: (pace: Pace) => void; markOf: (key: string) => Mark | undefined; mark: (key: string, mark: Mark | null) => void }
export const SIZES: readonly [TextSize, string][] = [['small', '小'], ['medium', '中'], ['large', '大']];
export const PACING: readonly [Pace, string][] = [['line', '一句一句'], ['whole', '整段']];
export const DeskContext = createContext<Desk>({ size: 'medium', resize: () => {}, pace: 'line', repace: () => {}, markOf: () => undefined, mark: () => {} });
