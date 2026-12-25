/** 閱讀用的兩樣東西：字的大小與書籤。由 App 提供，長文與書庫共用 */
import { createContext } from 'react';
import type { SaveData, TextSize } from '../save/types.ts';

export type Mark = SaveData['progress']['marks'][string];
export interface Desk { size: TextSize; resize: (size: TextSize) => void; markOf: (key: string) => Mark | undefined; mark: (key: string, mark: Mark | null) => void }
export const SIZES: readonly [TextSize, string][] = [['small', '小'], ['medium', '中'], ['large', '大']];
export const DeskContext = createContext<Desk>({ size: 'medium', resize: () => {}, markOf: () => undefined, mark: () => {} });
