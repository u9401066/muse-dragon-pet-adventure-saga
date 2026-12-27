/** 短文是誰寫的、寫在什麼上面：依頁名判斷，看不出來的才在劇本裡寫 hand。只換樣子，不影響內容（docs/fonts.md） */
import seals from './fonts/seal.txt' with { type: 'text' };

export type Hand = 'letter' | 'notice' | 'stone' | 'slate' | 'page';
/** 孩子讀不到以前，那些字是什麼樣子：lost 是別人看成空白或淡得快沒了，east 是東方來的字 */
export type Ink = 'lost' | 'east';

const LETTER = /信$|的信|來信|回信|封信|家書|留言|字條|紙條|便條|條子|小抄/;
const NOTICE = /告示|公告|布告|招牌|木牌|名牌|牌子|價錢牌|海報|牌$/;
export const handOf = (title: string, hand?: Hand): Hand => hand ?? (NOTICE.test(title) ? 'notice' : LETTER.test(title) ? 'letter' : 'page');

/** 五年級起，書頁、帳冊、告示和石碑排成印刷體；信和條子是人寫的，維持手寫的樣子 */
export const printed = (hand: Hand, grade: number): boolean => grade >= 5 && hand !== 'letter' && hand !== 'slate';

const NAME = /^[\u4e00-\u9fff\u3000 ]{1,14}$/, DATE = /[年月日天春夏秋冬]|以前|以後|寫於/;
const SEA_NAME = /^[A-Z][A-Za-z]*(?:[ ,]+(?:and )?[A-Za-z]+){0,4}$/, DEAR = /^Dear [A-Z][A-Za-z ]*,$/;
export type Flourish = 'sign' | 'script';
export interface Line { text: string; style?: Flourish }

/** 信的署名寫得比內文隨意；五年級起，海語的稱呼和署名用連寫。前面還沒學連寫 */
export function flourish(text: string, grade: number): Line[][] {
  const paras = text.split('\n\n').map((p) => p.split('\n').map((line): Line => ({ text: line })));
  if (grade >= 5) for (const line of paras.flat()) if (DEAR.test(line.text.trim())) line.style = 'script';
  // 署名後面常常還有一行日期，或一段「又：」
  const said = (l: Line) => l.text.trim(), last = [...paras].reverse().find((p) => !/^[\s\u3000]*(?:又|附|P\.S\.)/.test(p[0]!.text) && p.some((l) => said(l) && !DATE.test(said(l))));
  const end = last && [...last].reverse().find((l) => said(l) && !DATE.test(said(l)));
  if (end && NAME.test(said(end))) { end.style = 'sign'; end.text = said(end); }
  else if (end && grade >= 5 && SEA_NAME.test(said(end))) { end.style = 'script'; end.text = said(end); }
  return paras;
}

const SEALS = new Set(seals.trim());
/** 東方的字還沒讀懂的樣子：有篆書的寫篆書，沒有的先糊著 */
export const oldInk = (text: string): { seal: boolean; text: string }[] => {
  const runs: { seal: boolean; text: string }[] = [];
  for (const c of text) { const seal = SEALS.has(c), last = runs.at(-1); if (last?.seal === seal) last.text += c; else runs.push({ seal, text: c }); }
  return runs;
};
