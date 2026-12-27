import type { Book } from '../save/book.ts';
/** 現在翻開的那一本。畫面壞掉時，出錯頁要拿它再存一次（Safe.tsx）；由 useShelf.ts 放進來 */
export const held: { book: Book | null } = { book: null };
