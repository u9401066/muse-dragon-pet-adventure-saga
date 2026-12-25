/** 對話、旅伴與地圖必須找回同一個人，通用角色代號不能用來猜臉。 */
import { expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import millstone from '../src/content/maps/millstone.json';
import everlight from '../src/content/maps/everlight.json';
import { zoneSchema } from '../src/content/schema.ts';
import { objectsOf } from '../src/engine/map.ts';
import { PEOPLE, faceOf, avatarOf, portraitOf } from '../src/ui/art.ts';
import { Bubble } from '../src/ui/StoryPanel.tsx';
import { bodyOf } from '../src/ui/world/props.ts';

test('石磨鎮閒聊共用小布的立繪，劇本保留表情，皮普不借小布的臉', () => {
  const boy = objectsOf(zoneSchema.parse(millstone)).find(o => o.id === 'bram')!;
  const pip = objectsOf(zoneSchema.parse(everlight)).find(o => o.id === 'pip')!;
  expect(boy.sprite).toBe(pip.sprite);
  expect(bodyOf(boy)).toBe('npc-bram');
  expect(bodyOf(pip)).not.toBe('npc-bram');
  const talk = (who: string, face: string, compact: boolean, expr?: string) =>
    renderToStaticMarkup(createElement(Bubble, { who, face, compact, expr, text: boy.talk![0]!, onNext: () => {} }));
  const chat = talk(boy.name, PEOPLE[boy.name]!, true);
  expect(chat).toContain('class="face"');
  expect(chat).toContain('boy-neutral.webp');
  const story = talk(boy.name, faceOf(boy.sprite), false, 'sad');
  expect(story).toContain('class="portrait boy"');
  expect(story).toContain('boy-sad.webp');
  expect(talk(pip.name, PEOPLE[pip.name]!, true)).not.toContain('boy-neutral.webp');
  expect(talk('還沒畫的孩子', faceOf('boy', { boy: '還沒畫的孩子' }), true)).not.toContain('<img');
});

test('小布、皮普和學徒庭的孩子都有自己的圖，地圖和說話者可取得同一人的立繪或頭像', () => {
  const missing = Object.entries(PEOPLE).filter(([, code]) => !portraitOf(code) && !avatarOf(code));
  expect(missing).toEqual([]);
  const children = ['小布', '皮普', '抱著書的女孩', '坐窗邊的男孩', '綁辮子的女孩'];
  const faces = children.map(name => portraitOf(PEOPLE[name]!) ?? avatarOf(PEOPLE[name]!));
  expect(new Set(faces).size).toBe(children.length);
});
