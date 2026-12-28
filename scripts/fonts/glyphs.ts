/** 讀縮好的字型檔，看裡面真的有哪些字。清單檔（chars.txt、names.txt……）記的是「想要的字」，原字型沒有的也會列在上面，不能拿來當作有 */
import { readFileSync } from 'node:fs';
import { brotliDecompressSync } from 'node:zlib';

/** woff2 的表頭：表名用編號寫，0 是 cmap，10 和 11 是字形（換過寫法，要多讀一個長度），63 是自己寫名字 */
const CMAP = 0, GLYF = 10, LOCA = 11, CUSTOM = 63;

/** 一個 .woff2 裡有的字。file 從專案根目錄算起 */
export function glyphsIn(file: string): Set<string> {
  const raw = readFileSync(`${import.meta.dir}/../../${file}`);
  if (raw.toString('latin1', 0, 4) !== 'wOF2') throw new Error(`${file} 不是 woff2`);
  let at = 48, start = 0, from = -1;
  const size = (): number => { let n = 0; for (;;) { const b = raw[at++]!; n = n * 128 + (b & 127); if (b < 128) return n; } };
  for (let i = raw.readUInt16BE(12); i > 0; i--) {
    const flags = raw[at++]!, tag = flags & 63, way = flags >> 6;
    if (tag === CUSTOM) at += 4;
    const plain = size(), long = (tag === GLYF || tag === LOCA ? way !== 3 : way !== 0) ? size() : plain;
    if (tag === CMAP) from = start;
    start += long;
  }
  if (from < 0) throw new Error(`${file} 沒有字的對照表`);
  const cmap = brotliDecompressSync(raw.subarray(at, at + raw.readUInt32BE(20))).subarray(from), out = new Set<string>();
  for (let i = 0; i < cmap.readUInt16BE(2); i++) {
    const t = cmap.subarray(cmap.readUInt32BE(8 + i * 8)), format = t.readUInt16BE(0);
    if (format === 12) for (let g = 0; g < t.readUInt32BE(12); g++) {
      for (let c = t.readUInt32BE(16 + g * 12); c <= t.readUInt32BE(20 + g * 12); c++) out.add(String.fromCodePoint(c));
    } else if (format === 4) {
      const two = t.readUInt16BE(6);
      for (let g = 0; g < two; g += 2) {
        const end = t.readUInt16BE(14 + g), first = t.readUInt16BE(16 + two + g), delta = t.readUInt16BE(16 + two * 2 + g), far = 16 + two * 3 + g, off = t.readUInt16BE(far);
        for (let c = first; c <= end && c < 0xffff; c++) {
          const id = off ? t.readUInt16BE(far + off + (c - first) * 2) : c;
          if (off ? id : (id + delta) & 0xffff) out.add(String.fromCodePoint(c));
        }
      }
    }
  }
  return out;
}
