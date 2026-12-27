import { gentleText } from '../../assets/gentle/display.ts';
/** 走完故事以後的手札日記：一小段話，有起有轉，不貼標籤（docs/first-principles.md） */
/** 長標題只在逗號、頓號後面換行，不會把一個詞拆成兩半 */
export const Phrases = ({ text }: { text: string }) => <>{(text.match(/[^，、：]*[，、：]|[^，、：]+/g) ?? [text]).map((p, i) => <span key={i} className="phrase">{p}</span>)}</>;
export const Entry = ({ text }: { text: string }) => <p className="entry">{gentleText(text)}</p>;
