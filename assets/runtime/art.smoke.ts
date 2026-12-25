import { expect, test } from 'bun:test';
import { mountOf, suitPoses, wardrobe } from '../../src/ui/battle-art.ts';
import { roadFile, landmark } from '../../src/ui/road/art.ts';

test('五境各十座地標具有預期的透明畫布，未借用通用圖', async () => {
  const files = new Set<string>();
  for (let r = 0; r < 5; r++) for (let i = 0; i < 10; i++) {
    const key = landmark(r, i), path = roadFile(key);
    expect(path, key).toEndWith('/' + key + '.webp');
    files.add(path);
    // 透明 WebP 使用 VP8X 擴充表頭。只取頭 30 個位元組，不把全區圖片解碼進記憶體。
    const bytes = Buffer.from(await Bun.file(path).slice(0, 30).arrayBuffer());
    expect(bytes.toString('ascii', 8, 16), key).toBe('WEBPVP8X');
    expect(bytes[20]! & 0x10, key).toBe(0x10);
    expect(bytes.readUIntLE(24, 3) + 1, key).toBe(768);
    expect(bytes.readUIntLE(27, 3) + 1, key).toBe(640);
  }
  expect(files.size).toBe(50);
});

test('換裝後武器、盾、胸針和幼龍頸飾各姿勢的掛點都在戰鬥原畫上', () => {
  const human = ['sylvie', 'road-3', 'road-3-helm', 'road-3-coat'].flatMap(body => suitPoses.map(p => body + '-' + p));
  const pet = ['dragon', 'juvenile'].flatMap(body => ['idle', 'breath', 'hurt'].map(p => body + '-' + p));
  for (const slot of ['weapon', 'shield', 'charm', 'cape', 'bell']) {
    const gear = wardrobe.filter(g => g.slot === slot);
    expect(gear.length, slot).toBeGreaterThan(0);
    for (const g of gear) for (const pose of (slot === 'cape' || slot === 'bell') ? pet : human) {
      const mount = mountOf(pose, g);
      expect(mount, pose + '/' + g.id).toBeDefined();
      const { x, y, width, originX, originY, angle } = mount!;
      expect(x >= 0 && x <= 1200 && y >= 0 && y <= 1024 && width > 0 && Number.isFinite(width + angle), g.id).toBe(true);
      expect(Math.min(originX, originY) >= 0 && Math.max(originX, originY) <= 1, g.id).toBe(true);
    }
  }
});
