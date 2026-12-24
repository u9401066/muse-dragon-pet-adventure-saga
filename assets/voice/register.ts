/** 執行 bun assets/voice/register.ts。只收經 Muse 確認的錄音台詞，避免劇本換字後誤播舊檔。 */
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { voiceLines } from '../../scripts/list-voice.ts';

const root = import.meta.dir;
const script = new Set(voiceLines().trimEnd().split('\n').slice(1));
const recorded = readFileSync(join(root, 'recorded.tsv'), 'utf8').trimEnd().split(/\r?\n/).slice(1);
const files = new Set(readdirSync(root, { recursive: true, encoding: 'utf8' })
  .filter(f => f.endsWith('.mp3')).map(f => f.replaceAll('\\', '/')));
const imports = ['/** 由 bun assets/voice/register.ts 產生。請勿手動編輯。 */', '/// <reference path="./mp3.d.ts" />'];
const entries: string[] = [];
for (const [i, row] of recorded.entries()) {
  const [file, speaker, en] = row.split('\t');
  if (!file || !/^[a-z0-9-]+\/[a-z0-9_-]+\.mp3$/.test(file) || !files.delete(file)) throw Error('缺檔、檔名有誤或重複登記：' + file);
  if (!script.has(row)) throw Error('台詞或角色已變更，請與 Muse 核對：' + file);
  const path = join(root, file);
  const { streams, format } = JSON.parse(execFileSync('ffprobe', ['-v','error','-show_entries',
    'stream=codec_name,channels,bit_rate:format=duration,size','-of','json',path], { encoding:'utf8' }));
  const audio = streams[0];
  if (streams.length !== 1 || audio.codec_name !== 'mp3' || audio.channels !== 1 || !(+audio.bit_rate <= 48000)
    || !(+format.duration > 0) || !(+format.size <= 80000)) throw Error('格式或大小超出規格：' + file);
  imports.push(`import clip${i} from './${file}' with { type: 'dataurl' };`);
  entries.push(`  '${file.slice(0,-4)}': { src: clip${i}, speaker: ${JSON.stringify(speaker)}, en: ${JSON.stringify(en)} },`);
}
if (files.size) throw Error('尚未登記：' + [...files].join('、'));
const index = [...imports, '', 'export const clips: Readonly<Record<string, { src: string; speaker: string; en: string }>> = {', ...entries, '};', ''].join('\n');
const path = join(root, 'clips.ts');
if (process.argv.includes('--check')) {
  if (readFileSync(path, 'utf8') !== index) throw Error('錄音清單已過期，請重新產生。');
} else writeFileSync(path, index);
console.log('已核對 ' + entries.length + ' 句英文配音。');
