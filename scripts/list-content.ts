#!/usr/bin/env bun
/** 重新產生各類內容的載入清單：bun run content。新增或刪除 JSON 後執行一次 */
import { existsSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dir, '..');
export const LISTS = ['readings', 'story', 'quests', 'maps', 'goods'] as const;
export const indexOf = (dir: (typeof LISTS)[number]): string => {
  const files = readdirSync(`${root}/src/content/${dir}`).filter((f) => f.endsWith('.json') && !f.startsWith('kingdom')).sort();
  const name = (f: string) => f.replace('.json', '').replace(/-(\w)/g, (_, c: string) => c.toUpperCase());
  return `/** 自動產生，請勿手改：bun run content */\n${files.map((f) => `import ${name(f)} from './${f}';\n`).join('')}export const files: readonly unknown[] = [\n${files.map((f) => `  ${name(f)},\n`).join('')}];\n`;
};
/** 題庫：data/questions 底下每一個檔案都會載入 */
export const bankIndex = (): string => {
  const files = readdirSync(`${root}/data/questions`).filter((f) => f.endsWith('.json')).sort();
  return `/** 自動產生，請勿手改：bun run content */\n${files.map((f, i) => `import bank${i} from '../../data/questions/${f}';\n`).join('')}export const files: readonly unknown[] = [${files.map((_, i) => `bank${i}`).join(', ')}];\n`;
};
/** 圖放進資料夾就會自動登記：物品 item-<id>、立繪 <人物>-<表情>、戰鬥背景 battle/<地圖編號>、劇情插圖 scenes/<章節編號>--<節點>、龍的外觀 battle/looks/<外觀>-<姿勢> */
const ART = [['ITEM', 'items', /^item-([a-z0-9-]+)\.webp$/], ['PORTRAIT', 'portraits', /^([a-z0-9-]+-[a-z0-9]+)\.webp$/], ['BACKDROP', 'battle', /^([a-z0-9-]+)\.webp$/], ['SCENE', 'scenes', /^((?:ch|q)[a-z0-9-]+--[a-z0-9]+)\.webp$/], ['LOOK', 'battle/looks', /^([a-z]+-(?:idle|breath|hurt))\.webp$/]] as const;
export const artIndex = (): string => {
  const lists = ART.map(([name, dir, re]) => ({ name, dir, files: (existsSync(`${root}/assets/${dir}`) ? readdirSync(`${root}/assets/${dir}`) : []).flatMap((f) => { const key = re.exec(f)?.[1]; return key ? [{ f, key }] : []; }).sort((a, b) => (a.f < b.f ? -1 : 1)) }));
  const imports = lists.flatMap((l) => l.files.map(({ f }, i) => `import ${l.name.toLowerCase()}${i} from '../../assets/${l.dir}/${f}';\n`)).join('');
  return `/** 自動產生，請勿手改：bun run content */\n${imports}${lists.map((l) => `export const ${l.name}: Readonly<Record<string, string>> = {\n${l.files.map(({ key }, i) => `  '${key}': ${l.name.toLowerCase()}${i},\n`).join('')}};\n`).join('')}`;
};
if (import.meta.main) {
  for (const d of LISTS) writeFileSync(`${root}/src/content/${d}/index.ts`, indexOf(d));
  writeFileSync(`${root}/src/content/banks.ts`, bankIndex());
  writeFileSync(`${root}/src/ui/art-list.ts`, artIndex());
}
