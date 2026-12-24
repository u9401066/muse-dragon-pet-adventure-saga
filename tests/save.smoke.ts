/** Smoke：dev-saves fixtures 可載入且欄位完整（ARCHITECTURE「dev 存檔」） */
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { SUBJECTS, type SaveData } from '../src/save/types.ts';

for (const name of ['newbie', 'midgame', 'guest']) {
  describe(`smoke：dev-saves/${name}.json`, () => {
    test('可解析且含八科熟練度與同步欄位', () => {
      const save = JSON.parse(readFileSync(`dev-saves/${name}.json`, 'utf-8')) as SaveData;
      expect(save.version).toBe(1);
      expect(save.dragon.name.length).toBeGreaterThan(0);
      for (const subject of SUBJECTS) {
        expect(save.progress.subjects[subject]).toBeDefined();
      }
      expect(save.sync.rev).toBeGreaterThanOrEqual(0);
    });
  });
}
