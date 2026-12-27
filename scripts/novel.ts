#!/usr/bin/env bun
/**
 * 電子小說的目錄與走法：bun run novel（bun run content 也會一起做）。說明見 docs/ebook.md
 * 主線照順序走一遍，支線與路邊故事一開放就走完，所以岔路看到的旗標和孩子把事情都做完時一樣。
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { apart } from '../src/engine/company.ts';
import { route, type Leaf, type Section, type Volume } from '../src/engine/novel.ts';
import { has, stateOf } from '../src/engine/quest.ts';
import { defaultSave } from '../src/save/types.ts';
import type { Quest, RoadTale, StoryChapter, Zone } from '../src/content/schema.ts';

const root = resolve(import.meta.dir, '../src/content');
const read = <T>(f: string): T => JSON.parse(readFileSync(`${root}/${f}`, 'utf-8')) as T;
const all = <T>(dir: string): T[] => readdirSync(`${root}/${dir}`).filter((f) => f.endsWith('.json')).sort().map((f) => read<T>(`${dir}/${f}`));
const TERMS = ['first', 'winter', 'second', 'summer'] as const;
const TERM_NAME = { first: '上學期', winter: '寒假', second: '下學期', summer: '暑假' } as const;
/** 書裡走哪一邊：沒寫的走第一個選項 */
const PREFER: Record<string, number> = { 'm7-nine-oclock/z01': 2 };

/** 走到的每一篇，照孩子真正走的先後（scripts/pace.ts 用同一條路量測）。chapter 0 是序章 */
export interface Stop { kind: 'main' | 'side' | 'tale'; volume: number; chapter: number; title: string; leaf: Leaf }

export function novel(tell: (s: Stop) => void = () => {}): Volume[] {
  const live = <T extends { status?: string }>(x: T) => x.status === 'published';
  const zones = all<Zone>('maps').filter((z) => !!z.story), stories = all<StoryChapter>('story').filter(live), quests = all<Quest>('quests').filter(live), tales = all<RoadTale>('roads').filter(live);
  const regions = read<{ regions: { id: string; name: string }[] }>('maps/kingdom.json').regions;
  const parts = read<{ volumes: { volume: number; terms: Record<string, string> }[] }>('novel-parts.json').volumes;
  const p = { ...defaultSave().progress }, now = { volume: 0, chapter: -1, title: '' };
  const holds = (f: string) => has(p, f);
  const run = (kind: Stop['kind'], id: string, title: string, pack: string, nodes: Quest['nodes'], beats: Zone['beats']): Leaf => {
    const r = route({ id, nodes, beats }, holds, (f) => { if (!p.flags.includes(f)) p.flags.push(f); }, PREFER);
    p.story[id] = { beat: beats.length, at: null, ...r };
    const leaf = { id, title, pack, ...r };
    tell({ kind, ...now, leaf });
    return leaf;
  };
  const sides: { volume: number; key: string; title: string; order: number; leaf: Leaf }[] = [], zoneAt = (id: string) => zones.findIndex((z) => z.id === id);
  /** 現在接得到的支線都走一遍；走完可能又開放別的 */
  const errands = (volume: number) => {
    for (let grew = true; grew;) {
      grew = false;
      for (const q of quests) if (q.thread !== 'main' && stateOf(q, p) === 'open') {
        const at = zoneAt(q.zone), z = zones[at]!;
        sides.push({ volume: z.home ? volume : z.ward ? q.grade : z.grade, key: z.id, title: z.name, order: z.home ? -1 : TERMS.indexOf(z.term) * 10 + (z.seq ?? 0), leaf: run('side', q.questId, q.title, q.zone, q.nodes, q.beats) }); grew = true;
      }
      if (!apart(p)) for (const t of tales) if (!p.story[t.taleId] && t.grade <= volume && (t.needs ?? []).every(holds)) {
        const g = regions.findIndex((r) => r.id === t.region);
        sides.push({ volume: t.grade, key: `road-${t.region}`, title: `路上　${regions[g]?.name ?? '長明城外'}`, order: 100 + (g < 0 ? 9 : g), leaf: run('tale', t.taleId, t.title, `road-${t.region}`, t.nodes, [{ at: t.startNode } as Zone['beats'][number]]) }); grew = true;
      }
    }
  };
  const book = parts.map(({ volume, terms }): Volume => {
    if (!p.flags.includes(`volume-${volume}`)) p.flags.push(`volume-${volume}`);
    const file = read<{ title?: string; acts: Record<string, unknown> }>(`narration/g${volume}.json`), acts = Object.keys(file.acts);
    const where = (id: string) => zones.find((z) => (z.story === id && !z.ward) || z.id === quests.find((q) => q.questId === id)?.zone)!;
    /** 每一幕算哪一段：序章自己一段；別的幕回到長明城，就跟著前一幕走，一卷的開頭算上學期 */
    const termOf = new Map<string, string>();
    for (const [i, id] of acts.entries()) { const z = where(id); termOf.set(id, !z.home ? z.term : z.story === id ? 'home' : i > 0 && termOf.get(acts[i - 1]!) !== 'home' ? termOf.get(acts[i - 1]!)! : 'first'); }
    const main = Object.entries(terms).map(([term, title]): Section => {
      const mine = acts.filter((id) => termOf.get(id) === term);
      Object.assign(now, { volume, chapter: now.chapter + 1, title });
      const places = [...new Set(mine.map((id) => where(id).name))];
      return { title, sub: term === 'home' ? places.join('、') : `${TERM_NAME[term as keyof typeof TERM_NAME]}　${places.join('、')}`, leaves: mine.map((id) => {
        const s = stories.find((c) => c.chapterId === id), q = quests.find((c) => c.questId === id), z = where(id);
        const leaf = run('main', id, (s ?? q)!.title, z.id, (s ?? q)!.nodes, s ? z.beats : q!.beats);
        errands(volume);
        return leaf;
      }) };
    });
    return { volume, title: '', main, side: [] };
  });
  for (const v of book) {
    const mine = sides.filter((s) => s.volume === v.volume).sort((a, b) => a.order - b.order);
    for (const s of mine) { const at = v.side.find((x) => x.sub === s.key); if (at) at.leaves.push(s.leaf); else v.side.push({ title: s.title, sub: s.key, leaves: [s.leaf] }); }
  }
  const got = new Set(book.flatMap((v) => [...v.main, ...v.side]).flatMap((s) => s.leaves.map((l) => l.id)));
  const lost = [...stories.map((s) => s.chapterId), ...quests.map((q) => q.questId), ...tales.map((t) => t.taleId)].filter((id) => !got.has(id));
  if (lost.length) throw new Error(`這些故事排不進小說，前置條件從頭到尾沒有成立過：${lost.join('、')}`);
  return book;
}
/** 一節一行，合併衝突時好處理 */
export const novelIndex = (): string => `[\n${novel().map((v) => `{"volume":${v.volume},"title":${JSON.stringify(v.title)},\n${(['main', 'side'] as const).map((k) => `"${k}":[\n${v[k].map((s) => `{"title":${JSON.stringify(s.title)},"sub":${JSON.stringify(s.sub)},"leaves":[\n${s.leaves.map((l) => JSON.stringify(l)).join(',\n')}\n]}`).join(',\n')}\n]`).join(',\n')}}`).join(',\n')}\n]\n`;
if (import.meta.main) { const s = novelIndex(); writeFileSync(`${root}/novel.json`, s); console.log(`novel.json ${(s.length / 1024).toFixed(0)} KB`); }
