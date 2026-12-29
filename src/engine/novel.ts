/**
 * 電子小說（docs/ebook.md）：把劇本照順序排成一本書。純函式。
 * 劇本是唯一的來源，改了台詞，小說跟著改；這裡只決定岔路走哪一邊，以及哪些節點寫進書裡。
 */
import type { StoryNode, Zone } from '../content/schema.ts';
import type { Told } from './retell.ts';
import { nested } from './typeset.ts';
import { turnOf } from './retell.ts';

export interface Script { id: string; nodes: Readonly<Record<string, StoryNode>>; beats: Zone['beats'] }
/** 書裡這一節走的路：每個岔路口的紀錄，寫法和存檔一樣 */
export interface Route { ending: string; turns: string[] }
/** 一份劇本在書裡的位置與走法 */
export interface Leaf extends Route { id: string; title: string; /** 要先下載的那一包 */ pack: string }
export interface Section { title: string; /** 時間或地方 */ sub: string; leaves: Leaf[] }
export interface Volume { volume: number; title: string; main: Section[]; /** 外傳 */ side: Section[] }

/** 這個選項最後是不是一定會繞回同一題 */
function loops(nodes: Script['nodes'], at: string, from: string, until: string | undefined): boolean {
  const seen = new Set([at]), todo = [from];
  while (todo.length) {
    const id = todo.pop()!, n = nodes[id];
    if (id === until || !n || n.type === 'ending') return false;
    if (seen.has(id)) continue;
    seen.add(id);
    todo.push(...(n.type === 'choice' ? n.options.map((o) => o.next) : n.type === 'branch' ? [n.then, n.else] : [n.next]));
  }
  return true;
}

/**
 * 從頭走到尾。會繞回原題的選項（猜錯、先問問別人）每一個都走一遍，再往下；
 * 其他岔路走第一個，除非 prefer 指定要走的選項。gain：路上得到的旗標
 */
export function route(s: Script, holds: (flag: string) => boolean, gain: (flag: string) => void = () => {}, prefer: Readonly<Record<string, number>> = {}): Route {
  const turns: string[] = [];
  let ending = '';
  for (const { at, until } of s.beats) {
    const used = new Set<string>();
    let id = at;
    for (let step = 0; id !== until; step++) {
      const n = s.nodes[id];
      if (!n || step > 550) throw new Error(`${s.id}：從 ${at} 走到 ${id} 走不下去`);
      if (n.type === 'ending') { ending = n.endingId; break; }
      if (n.type === 'branch') { id = holds(n.if.flag) ? n.then : n.else; turns.push(turnOf(id)); continue; }
      if (n.type !== 'choice') { id = n.next; continue; }
      const round = n.options.map((o) => loops(s.nodes, id, o.next, until));
      let i = n.options.findIndex((_, k) => round[k] && !used.has(`${id}/${k}`));
      if (i < 0) i = prefer[`${s.id}/${id}`] ?? round.findIndex((r, k) => !r && !used.has(`${id}/${k}`));
      if (i < 0) i = round.indexOf(false);
      if (i < 0) throw new Error(`${s.id}/${id}：每個選項都會繞回來`);
      used.add(`${id}/${i}`);
      const o = n.options[i]!;
      for (const e of o.effects ?? []) if (e.kind === 'flag') gain(e.flag);
      turns.push(turnOf(o.next, i)); id = o.next;
    }
  }
  return { ending, turns };
}

/** 書上的一段 */
export type Para = { id: string } & (
  | { kind: 'tells'; text: string }
  | { kind: 'says'; who: string; /** 緊接著同一個人說，不重複寫名字 */ on: boolean; text: string }
  /** 主角說的話，和主角做的決定 */
  | { kind: 'you'; text: string } | { kind: 'did'; text: string }
  | { kind: 'tale'; title: string; text: string }
  /** 故事裡的紙頁：信、告示、帳冊 */
  | { kind: 'paper'; title: string; text: string }
  | { kind: 'lines'; title: string; lines: string[] }
  | { kind: 'word'; text: string }
  /** 找回名字 */
  | { kind: 'name'; foe: string; verse: string | undefined; part: string | undefined }
  | { kind: 'diary'; title: string; text: string }
  | { kind: 'mark'; of: 'tried' | 'record' });

/** 最後一句從哪裡開始。引號還沒關就不算說完，關引號算在前一句 */
const lastFrom = (text: string): number => {
  let deep = 0, from = 0;
  for (const m of text.matchAll(/[「『]|[。！？…]*[」』]|[。！？…]+/g)) {
    if (/^[「『]/.test(m[0])) { deep++; continue; }
    if (/[」』]$/.test(m[0])) deep--;
    const end = m.index + m[0].length;
    if (deep <= 0 && end < text.length && /[。！？…][」』]*$/.test(text.slice(0, end))) from = end;
  }
  return from;
};
/** 選擇題的提示裡，留下敘事的部分，拿掉問孩子要怎麼選的那一句。引號裡的問句是角色說的話，留著 */
export const lead = (prompt: string): string => {
  const text = prompt.trim(), rest = text.endsWith('？') ? text.slice(0, lastFrom(text)).trim() : text;
  if (/^(把|照|依|請|選|找出|將)/.test(rest)) return '';
  return /[。！？…」』]$/.test(rest) ? rest : '';
};
/** 台詞放進引號，裡面原有的引號換成雙引號 */
export const quoted = (text: string): string => /^[（“]/.test(text) && !/[\p{Script=Han}]/u.test(text.replace(/“[^”]*”/g, '')) ? text : nested(`「${text}」`);
const spoken = (text: string): boolean => /^[「“]/.test(text) && /[」”]$/.test(text);

/** 把走過的節點排成書上的段落。閱讀題與操作說明不進書裡 */
export function lay(told: readonly Told[]): Para[] {
  const out: Para[] = [], asked = new Set<string>();
  let mark: string | undefined;
  for (const { id, node: n, chosen } of told) {
    const m = 'mark' in n ? n.mark : undefined, last = out.at(-1);
    if (m && m !== mark) out.push({ id, kind: 'mark', of: m });
    mark = m;
    // 動手做的那幾種：提示裡有故事，就先寫故事
    if (n.type === 'order' || n.type === 'mend' || n.type === 'recall' || n.type === 'testify') { const text = lead(n.prompt); if (text) out.push({ id, kind: 'tells', text }); }
    switch (n.type) {
      case 'narration': out.push({ id, kind: 'tells', text: n.text }); break;
      case 'line': out.push({ id, kind: 'says', who: n.speaker, on: last?.kind === 'says' && last.who === n.speaker, text: n.text }); break;
      case 'tale': out.push({ id, kind: 'tale', title: n.title, text: n.text }); break;
      case 'passage': out.push({ id, kind: 'paper', title: n.title, text: n.text }); break;
      case 'choice': {
        const first = !asked.has(id), text = lead(n.prompt);
        asked.add(id);
        if (first && text) out.push({ id, kind: 'tells', text });
        if (chosen) out.push({ id, kind: spoken(chosen) ? 'you' : 'did', text: chosen });
        break;
      }
      case 'testify':
        for (const c of n.claims) {
          out.push({ id, kind: 'says', who: n.speaker, on: out.at(-1)?.kind === 'says', text: c.text });
          const e = n.evidence.find((x) => x.id === c.evidence);
          if (e) out.push({ id, kind: 'paper', title: e.title, text: e.quote });
          if (c.reply) out.push({ id, kind: 'says', who: n.speaker, on: !e, text: c.reply });
        }
        break;
      case 'order': out.push({ id, kind: 'lines', title: '', lines: n.items }); break;
      case 'mend': out.push({ id, kind: 'paper', title: n.title, text: joined(n.pieces, n.cols) }); break;
      case 'recall': out.push({ id, kind: 'word', text: n.answer }); break;
      case 'battle': out.push({ id, kind: 'name', foe: n.foe, verse: n.tune?.verse, part: n.tune?.part }); break;
      case 'ending': out.push({ id, kind: 'diary', title: n.title, text: n.entry }); break;
      default: break;
    }
  }
  return out;
}
/** 拼好的紙：左右兩半接成一行；一條一條撕開的，句子寫完才換行 */
const joined = (pieces: readonly string[], cols: number): string => cols === 2
  ? pieces.reduce((t, p, i) => t + p + (i % 2 && i < pieces.length - 1 ? '\n' : ''), '')
  : pieces.reduce((t, p, i) => t + p + (/[。！？」』]$/.test(p) && i < pieces.length - 1 ? '\n' : ''), '');

/** 中文字數，給目錄用 */
export const words = (paras: readonly Para[]): number => paras.reduce((n, p) => n + ('text' in p ? p.text.match(/\p{Script=Han}/gu)?.length ?? 0 : p.kind === 'lines' ? p.lines.join('').match(/\p{Script=Han}/gu)?.length ?? 0 : 0), 0);

/** 整個故事的最後一幕。走完就有這本書 */
export const LAST = 'm7-pick-up-the-pen';
export const readAll = (p: { story: Readonly<Record<string, { ending: string | null }>> }): boolean => !!p.story[LAST]?.ending;
