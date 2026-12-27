import { lamps, questZones, roadTales } from '../../src/content/catalog.ts';
import { gentle } from './mode.ts';
import { reviewed } from './reviewed.ts';
import { main } from './main.ts';
import { side } from './side.ts';
import mill from '../map/horizon/millstone.webp';
import port from '../map/horizon/three-lamps-harbor.webp';
import snow from '../map/horizon/silent-granary.webp';
import cliff from '../map/horizon/thunder-cliff.webp';
import crown from '../map/horizon/everlight.webp';
import library from '../map/horizon/sealed-library.webp';
import inn from '../map/horizon/crossroads-inn.webp';
import chime from '../map/horizon/chime-watch.webp';
import post from '../map/horizon/east-post.webp';
import bridge from '../map/horizon/east-bridge.webp';
import reef from '../map/horizon/turnback-reef.webp';

// 避免借別頁的人物、道具或結局當插圖，改看故事發生地。直接沿用城鎮遠景，沒有新增圖檔。
const horizon = new Map([
  ['evening-bell',chime], ['chime-watch',chime], ['three-lamps-harbor',port], ['millstone',mill], ['thunder-cliff',cliff],
  ['turnback-reef',reef], ['sealed-library',library], ['silent-granary',snow], ['everlight-tower',crown],
  ['crossroads-inn',inn], ['east-post',post], ['seven-wells',snow], ['east-bridge',bridge], ['old-ferry',bridge], ['greyford',bridge], ['pear-pass',cliff], ['late-pear',cliff],
  ['book-tower',library], ['road-tower',bridge], ['tide-tower',port], ['star-tower',snow], ['scale-tower',crown], ['three-lamps',port], ['windcut',chime], ['whisperwood',inn], ['silver-ridge',cliff],
]);

export function originalAllowed(key: string) {
  return reviewed.has(key) && !main.has(key) && !side.has(key);
}

export function sceneFor(key: string, url: string | undefined) {
  if (!url || !gentle() || originalAllowed(key)) return url;
  // 尚未看過的新插圖維持純文字。先解開共用插圖，才依實際的圖名決定。
  if (!reviewed.has(key)) return undefined;
  const chapter = key.split('--')[0];
  const place = lamps.find(l => l.acts.some(a => a.id === chapter))?.zone
    ?? questZones.find(q => q.id === chapter)?.zone ?? roadTales.find(t => t.id === chapter)?.region;
  return place ? horizon.get(place) : undefined;
}

/** 網站版走原圖網址。每次排到才判斷，地區下載到一半切換設定也有效。 */
export function mayWarm(src: string) {
  if (!gentle()) return true;
  const match = /(?:^|\/)scenes\/([^/?#]+)\.webp(?:[?#]|$)/.exec(src);
  return !match || originalAllowed(match[1]!);
}
