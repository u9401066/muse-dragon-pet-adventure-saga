#!/usr/bin/env bun
/** 匯出要錄音的英文台詞給 Muse：bun run voice → docs/voice-lines.tsv（docs/english-voice.md） */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { storyChapterSchema } from '../src/content/schema.ts';

const root = resolve(import.meta.dir, '..');
export const voiceLines = (): string => {
  const rows = ['file\tspeaker\tenglish'];
  for (const f of readdirSync(`${root}/src/content/story`).filter((x) => x.endsWith('.json')).sort()) {
    const ch = storyChapterSchema.parse(JSON.parse(readFileSync(`${root}/src/content/story/${f}`, 'utf-8')));
    for (const [id, n] of Object.entries(ch.nodes)) {
      if ((n.type === 'line' || n.type === 'narration') && n.en) rows.push(`${ch.chapterId}/${id}.mp3\t${n.type === 'line' ? n.speaker : 'narrator'}\t${n.en}`);
    }
  }
  return `${rows.join('\n')}\n`;
};
if (import.meta.main) { const t = voiceLines(); writeFileSync(`${root}/docs/voice-lines.tsv`, t); console.log(`docs/voice-lines.tsv：${t.split('\n').length - 2} 句`); }
