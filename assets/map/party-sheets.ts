/** 地圖換圖時可在 props.ts 的 SHEETS 展開此表。沿用原有靜態匯入，供離線打包。 */
import player from './player.webp';
import playerSide from './player-side.webp';
import playerBack from './player-back.webp';
import sylvie from './sylvie.webp';
import sylvieSide from './sylvie-side.webp';
import sylvieBack from './sylvie-back.webp';
import dragon from './dragon.webp';
import dragonSide from './dragon-side.webp';
import dragonBack from './dragon-back.webp';
import juvenile from './juvenile.webp';
import juvenileSide from './juvenile-side.webp';
import juvenileBack from './juvenile-back.webp';
import { partyArt } from './party.ts';

function directions(id: keyof typeof partyArt.actors, front: string, side: string, back: string) {
  const sheet = (url: string) => ({ url, foot: partyArt.foot[1] / 768, scale: partyArt.scale });
  return { [id]: sheet(front), [id + '-side']: sheet(side), [id + '-back']: sheet(back) };
}
export const partySheets = {
  ...directions('player', player, playerSide, playerBack),
  ...directions('sylvie', sylvie, sylvieSide, sylvieBack),
  ...directions('dragon', dragon, dragonSide, dragonBack),
  ...directions('juvenile', juvenile, juvenileSide, juvenileBack),
};
