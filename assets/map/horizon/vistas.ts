/** 每個地區的遠景：用哪一幅長卷、取景中心在哪裡。只有資料，布景登記與遠景畫法都讀這一份。 */
import mill from './millstone.webp';
import port from './three-lamps-harbor.webp';
import snow from './silent-granary.webp';
import cliff from './thunder-cliff.webp';
import crown from './everlight.webp';
import library from './sealed-library.webp';
import inn from './crossroads-inn.webp';
import chime from './chime-watch.webp';
import post from './east-post.webp';
import bridge from './east-bridge.webp';
import reef from './turnback-reef.webp';

// 每張長卷選一處主景，避開右上角的地圖。
export const vistas: Record<string, [string, number]> = {
  millstone: [mill,.28], 'three-lamps-harbor': [port,.39], 'silent-granary': [snow,.29],
  'thunder-cliff': [cliff,.38], everlight: [crown,.36], 'sealed-library': [library,.33],
  'crossroads-inn': [inn,.28], 'chime-watch': [chime,.32], 'east-post': [post,.30],
  'east-bridge': [bridge,.5], 'turnback-reef': [reef,.4],
  // 同一幅畫換取景中心。原圖留在原地區圖包，後續章節讀取同一個網址。
  'book-tower': [library,.17], 'parchment-mill': [library,.78],
  'everlight-tower': [crown,.25], 'tower-square': [crown,.56],
  'everlight-market': [crown,.72], 'everlight-eastgate': [crown,.86], 'everlight-oldwall': [crown,.12],
  'cloud-pasture': [chime,.68], 'late-pear': [inn,.72], 'pear-pass': [post,.64],
  'old-ferry': [bridge,.68], 'road-tower': [inn,.46], 'scale-tower': [mill,.63],
  'seven-wells': [post,.85], 'evening-bell': [port,.69], 'lamp-harbor-quay': [port,.58], 'lamp-harbor-hill': [port,.24], 'tide-tower': [reef,.82],
  greyford: [snow,.72], 'north-store': [snow,.45], 'star-tower': [cliff,.63],
};
