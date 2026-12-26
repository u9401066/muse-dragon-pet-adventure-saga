#!/usr/bin/env bun
/** 匯出要錄音的英文台詞給 Muse（主線與支線）：bun run voice → docs/voice-lines.tsv（docs/english-voice.md） */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { questSchema, roadTaleSchema, silent, storyChapterSchema } from '../src/content/schema.ts';

const root = resolve(import.meta.dir, '..');
const read = (dir: string): unknown[] => readdirSync(`${root}/src/content/${dir}`).filter((x) => x.endsWith('.json')).sort().map((f) => JSON.parse(readFileSync(`${root}/src/content/${dir}/${f}`, 'utf-8')));
export const voiceLines = (): string => {
  const rows = ['file\tspeaker\tenglish'];
  const scripts = [...read('story').map((v) => storyChapterSchema.parse(v)).map((s) => ({ id: s.chapterId, nodes: s.nodes, hush: undefined })), ...read('quests').map((v) => questSchema.parse(v)).map((q) => ({ id: q.questId, nodes: q.nodes, hush: q.hush })), ...read('roads').map((v) => roadTaleSchema.parse(v)).map((t) => ({ id: t.taleId, nodes: t.nodes, hush: undefined }))];
  for (const s of scripts) for (const [id, n] of Object.entries(s.nodes)) {
    if ((n.type === 'line' || n.type === 'narration') && n.en && !silent(s.hush, n)) rows.push(`${s.id}/${id}.mp3\t${n.type === 'line' ? n.speaker : 'narrator'}\t${n.en}`);
  }
  return `${rows.join('\n')}\n`;
};
if (import.meta.main) { const t = voiceLines(); writeFileSync(`${root}/docs/voice-lines.tsv`, t); console.log(`docs/voice-lines.tsv：${t.split('\n').length - 2} 句`); }
