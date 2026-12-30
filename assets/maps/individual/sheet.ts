import p2 from './grain-mill.webp';
import p3 from './grain-north.webp';
import p4 from './grain-pear.webp';
import p5 from './cart-cape.webp';
import p6 from './cart-pear.webp';
import p7 from './cart-road.webp';
import p8 from './cart-test.webp';
import p9 from './cliff-winter.webp';
import p10 from './lamp-star.webp';
import p11 from './wall-pear.webp';
import p12 from './milestone-east.webp';
import p13 from './milestone-cape.webp';
import p14 from './barrel-grey.webp';
import p15 from './crate-pear.webp';
import p16 from './lamp-signal.webp';
import p18 from './weather.webp';
import p19 from './flower.webp';
import p20 from './sail.webp';
import p41 from './camphor.webp';
import p42 from './camphor-winter.webp';
import p43 from './cliff.webp';
import p44 from './reader.webp';
import p45 from './low-light.webp';
import p46 from './pear.webp';
import p21 from './mist-fern0.webp';
import p22 from './mist-fern1.webp';
import p23 from './mist-fern2.webp';
import p24 from './mist-fern3.webp';
import p25 from './mist-fern4.webp';
import p26 from './pass-fern0.webp';
import p27 from './pass-fern1.webp';
import p28 from './pass-fern2.webp';
import p29 from './pass-fern3.webp';
import p30 from './pass-fern4.webp';
import p31 from './mist-cairn0.webp';
import p32 from './mist-cairn1.webp';
import p33 from './mist-cairn2.webp';
import p34 from './mist-cairn3.webp';
import p35 from './mist-cairn4.webp';
import p36 from './pass-cairn0.webp';
import p37 from './pass-cairn1.webp';
import p38 from './pass-cairn2.webp';
import p39 from './pass-cairn3.webp';
import p40 from './pass-cairn4.webp';
/** 以地名、見聞代號或步道里程辨認物件。與顯示順序、退霧進度及鄰近地標無關。 */
export interface Portrait { name:string; url:string; snow?:string; foot?:number; tall?:number }
export const sites:Readonly<Record<string,Portrait>> = {
  '石磨鎮/grain': { name:'grain-mill', url:p2 },
  '北倉鎮/grain': { name:'grain-north', url:p3 },
  '晚梨村/grain': { name:'grain-pear', url:p4 },
  '路塔/prop-cart': { name:'cart-cape', url:p5 },
  '晚梨村/prop-cart': { name:'cart-pear', url:p6 },
  'tr-r-wheat-carts': { name:'cart-road', url:p7, tall:66 },
  'tr-r-feel-it': { name:'cart-test', url:p8, tall:66 },
  '星塔/prop-lamp-lit': { name:'lamp-star', url:p10 },
  '梨坡關/prop-stone-wall': { name:'wall-pear', url:p11 },
  '東橋遺址/prop-milestone': { name:'milestone-east', url:p12 },
  '路塔/prop-milestone': { name:'milestone-cape', url:p13 },
  '灰渡/rope': { name:'barrel-grey', url:p14 },
  '梨坡關/prop-crate': { name:'crate-pear', url:p15 },
  'tr-r-window-answers': { name:'lamp-signal', url:p16, tall:45 },
  'tr-r-fine-again': { name:'weather', url:p18, tall:45 },
  'tr-r-look-only': { name:'flower', url:p19, tall:24 },
  'tr-r-slow-boats': { name:'sail', url:p20, tall:82 },
  'pass/tree': { name:'camphor', url:p41, snow:p42 },
  '雷痕崖/snow-rock': { name:'cliff', url:p43, snow:p9 },
  'tr-r-true-place': { name:'reader', url:p44, foot:.982 },
  'tr-r-low-lamp': { name:'low-light', url:p45, foot:.98 },
  '晚梨村/stores': { name:'pear', url:p46 },
  'mist/fern0': { name:'mist-fern0', url:p21 },
  'mist/fern1': { name:'mist-fern1', url:p22 },
  'mist/fern2': { name:'mist-fern2', url:p23 },
  'mist/fern3': { name:'mist-fern3', url:p24 },
  'mist/fern4': { name:'mist-fern4', url:p25 },
  'pass/fern0': { name:'pass-fern0', url:p26 },
  'pass/fern1': { name:'pass-fern1', url:p27 },
  'pass/fern2': { name:'pass-fern2', url:p28 },
  'pass/fern3': { name:'pass-fern3', url:p29 },
  'pass/fern4': { name:'pass-fern4', url:p30 },
  'mist/cairn0': { name:'mist-cairn0', url:p31 },
  'mist/cairn1': { name:'mist-cairn1', url:p32 },
  'mist/cairn2': { name:'mist-cairn2', url:p33 },
  'mist/cairn3': { name:'mist-cairn3', url:p34 },
  'mist/cairn4': { name:'mist-cairn4', url:p35 },
  'pass/cairn0': { name:'pass-cairn0', url:p36 },
  'pass/cairn1': { name:'pass-cairn1', url:p37 },
  'pass/cairn2': { name:'pass-cairn2', url:p38 },
  'pass/cairn3': { name:'pass-cairn3', url:p39 },
  'pass/cairn4': { name:'pass-cairn4', url:p40 },
};
export function atSite<T extends {url:string}>(f:T,site:string): T & {portrait?:Portrait} {
  const portrait=sites[site];
  return portrait ? {...f,url:portrait.url,portrait} : f;
}
