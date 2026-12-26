/**
 * 知識卡（data/knowledge/<學科>-g<年級>.json）：給 src/engine/loregen.ts 出題用。
 * - lost：可以從世界上消失的一件知識，和它消失後看得到的怪事。
 * - kinds：同一類別的卡，用同一組屬性；每張卡每個屬性都要填，填不出來寫「不確定」，那一格就不出題。
 * - chains：因果關係；同向是「前面多，後面也多」。
 * note 是 docs/taiwan-notes.md 的題材代號，story 是相關的路邊故事 id。
 */
import { z } from 'zod';
import science3 from '../../data/knowledge/science-g3.json';
import science4 from '../../data/knowledge/science-g4.json';
import science5 from '../../data/knowledge/science-g5.json';
import science6 from '../../data/knowledge/science-g6.json';
import science7 from '../../data/knowledge/science-g7.json';
import social3 from '../../data/knowledge/social-g3.json';
import social4 from '../../data/knowledge/social-g4.json';
import social5 from '../../data/knowledge/social-g5.json';
import social6 from '../../data/knowledge/social-g6.json';
import social7 from '../../data/knowledge/social-g7.json';

export const UNSURE = '不確定';
const text = z.string().min(1), link = { note: z.string().regex(/^[A-K]\d\d$/).optional(), story: z.string().regex(/^w[3-7]-/).optional() };

/** 一件怪事；also 是「消失後也會造成（或可能造成）這件怪事」的其他知識 */
const signSchema = z.object({ text, also: z.array(text) }).strict();
const lostSchema = z.object({
  name: text, group: text, unitId: text, codes: z.array(text).min(1),
  /** 怪事裡不可以出現的字，免得直接說出答案 */
  hide: z.array(text).min(1),
  why: text, back: text,
  /** 這件知識還在的證據；needs 是這件事還要靠哪些別的知識 */
  still: z.object({ text, needs: z.array(text) }).strict().optional(),
  ...link, signs: z.array(signSchema).min(3),
}).strict();

const attrSchema = z.object({
  /** 「依……來分」 */
  by: text,
  /** 每個值寫成一句線索；列出來的就是這個屬性所有的值，彼此不能同時成立 */
  say: z.record(text),
  /** 填空的題幹，至少要有四個值 */
  fill: text.optional(),
  /** 否定的線索 */
  not: text.optional(),
}).strict();
const cardSchema = z.object({ name: text, attrs: z.record(text), tip: text, ...link }).strict();
const kindSchema = z.object({ id: z.string().regex(/^lore[a-z]+$/), name: text, unitId: text, codes: z.array(text).min(1), open: text, ask: text, source: text,
  /** 哪幾級出「三條線索」；答案老是同一兩張卡的類別就不出 */
  triple: z.array(z.union([z.literal(2), z.literal(3)])),
  /** 卡片太少的類別不出進階題 */
  hard: z.boolean(),
  attrs: z.record(attrSchema), cards: z.array(cardSchema).min(8) }).strict();
const chainSchema = z.object({ id: z.string().regex(/^lore[a-z]+$/), name: text, unitId: text, codes: z.array(text).min(1), source: text, nodes: z.record(z.object({ more: text, less: text }).strict()), links: z.array(z.object({ from: text, to: text, same: z.boolean() }).strict()) }).strict();

export const knowledgeSchema = z.object({
  subject: z.enum(['science', 'social']), grade: z.union([z.literal(3), z.literal(4), z.literal(5), z.literal(6), z.literal(7)]),
  lost: z.object({ ask: text, source: text, cards: z.array(lostSchema).min(8) }).strict(),
  kinds: z.array(kindSchema), chains: z.array(chainSchema),
}).strict().superRefine((k, ctx) => {
  const bad = (message: string) => ctx.addIssue({ code: 'custom', message });
  const twice = (list: string[], what: string) => { const seen = new Set<string>(); for (const x of list) { if (seen.has(x)) bad(`${what}重複：${x}`); seen.add(x); } };
  const names = new Set(k.lost.cards.map((c) => c.name));
  twice(k.lost.cards.map((c) => c.name), '知識');
  twice(k.lost.cards.flatMap((c) => c.signs.map((s) => s.text)), '怪事');
  twice([...k.kinds, ...k.chains].map((x) => x.id), '技能');
  for (const c of k.lost.cards) {
    for (const x of [...c.signs.flatMap((s) => s.also), ...(c.still?.needs ?? [])]) if (!names.has(x) || x === c.name) bad(`${c.name} 提到不存在的知識：${x}`);
    for (const s of c.signs) for (const h of [c.name, ...c.hide]) if (s.text.includes(h)) bad(`${c.name} 的怪事說出了答案：${s.text}`);
  }
  for (const d of k.kinds) {
    twice(d.cards.map((c) => c.name), `${d.id} 的卡`);
    twice(Object.values(d.attrs).flatMap((a) => Object.values(a.say)), `${d.id} 的線索`);
    for (const a of Object.values(d.attrs)) for (const s of Object.values(a.say)) if (/[，。]/.test(s)) bad(`線索裡不能有逗號：${s}`);
    for (const c of d.cards) {
      if (Object.keys(c.attrs).join() !== Object.keys(d.attrs).join()) bad(`${c.name} 的屬性要和同類一樣`);
      for (const [a, v] of Object.entries(c.attrs)) if (v !== UNSURE && !(v in (d.attrs[a]?.say ?? {}))) bad(`${c.name} 的「${a}」沒有「${v}」這個值`);
    }
  }
  for (const c of k.chains) for (const l of c.links) if (!(l.from in c.nodes) || !(l.to in c.nodes)) bad(`${c.id} 的連結找不到：${l.from}→${l.to}`);
});

export type Knowledge = z.infer<typeof knowledgeSchema>;
export type LostCard = z.infer<typeof lostSchema>;
export type Kind = z.infer<typeof kindSchema>;
export type Card = z.infer<typeof cardSchema>;
export type Chain = z.infer<typeof chainSchema>;
export const knowledge: readonly Knowledge[] = [science3, science4, science5, science6, science7, social3, social4, social5, social6, social7].map((x) => knowledgeSchema.parse(x));
