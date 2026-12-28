/** 翻開書以後才看得到的畫面（Inside.tsx）的門口：封面用不到，另外一包。翻開書以前一定先等到（cover.ts），所以換場時不會空一塊 */
import type Pages from './Inside.tsx';
import { parcel } from './part.ts';

let Book: typeof Pages | null = null;
export const openInside = parcel('翻開書以後的畫面', async (): Promise<void> => { Book = (await import('./Inside.tsx')).default; });
export const Inside = (props: Parameters<typeof Pages>[0]) => Book && <Book {...props} />;
