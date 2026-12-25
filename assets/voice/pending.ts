/** 依現行劇本比對錄音當時的台詞，列出尚缺或已改字的完整句子。 */
import { voiceLines } from '../../scripts/list-voice.ts';

const recorded = await Bun.file(import.meta.dir + '/recorded.tsv').text();
const done = new Set(recorded.trimEnd().split(/\r?\n/).slice(1));
const [header,...lines] = voiceLines().trimEnd().split('\n');
const missing = lines.filter(row => !done.has(row));
const out = import.meta.dir + '/../../dist/voice-pending.tsv';
await Bun.write(out, [header, ...missing, ''].join('\n'));
console.log(`現有 ${lines.length} 句，其中 ${lines.length - missing.length} 句已有同角色、同台詞的紀錄，${missing.length} 句待錄。請見 dist/voice-pending.tsv。`);
