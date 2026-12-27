/** 讀 WebP 檔頭，量原圖的 [寬, 高]。只看檔頭，完整解碼仍交給遊戲測試 */
export function dimensions(data: Buffer): [number, number] | undefined {
  if (data.length < 30 || data.toString('ascii', 0, 4) !== 'RIFF' || data.toString('ascii', 8, 12) !== 'WEBP') return;
  switch (data.toString('ascii', 12, 16)) {
    case 'VP8X': return [1 + data.readUIntLE(24, 3), 1 + data.readUIntLE(27, 3)];
    case 'VP8 ': return [data.readUInt16LE(26) & 16383, data.readUInt16LE(28) & 16383];
    case 'VP8L': return [1 + (data.readUInt16LE(21) & 16383), 1 + ((data.readUInt32LE(21) >>> 14) & 16383)];
  }
}
