import egret from '../../../assets/map/fauna083/egret.webp';
import kingfisher from '../../../assets/map/fauna083/kingfisher.webp';
import dipper from '../../../assets/map/fauna083/dipper.webp';
import heron from '../../../assets/map/millstone/night-heron.webp';
import { pictures } from './pictures.ts';
import type { Animal } from './sightings.ts';
import { entries } from './entries.ts';
import { more } from './more.ts';

// 手札和圖鑑共用同一份自然觀察、圖版與提問。只在打開手札時建索引。
const guide = new Map([...entries,...more].filter(e=>e.kind==='動物').map(e=>[e.id,e]));
function field(key: Animal) {
  const entry = guide.get(key)!;
  return {image:pictures[key]!,fact:entry.fact,ask:entry.observe,reference:entry};
}

type Reference = {source:string; publisher:string};
export const notes: Record<Animal, { image: string; fact: string; ask: string; reference?:Reference }> = {
  'black-bear':field('black-bear'),
  'sika':field('sika'),
  'civet':field('civet'),
  'farmland-frog':field('farmland-frog'),
  'salamander':field('salamander'),
  'fish-owl':field('fish-owl'),
  'grey-faced-buzzard':field('grey-faced-buzzard'),
  'nightjar':field('nightjar'),
  'swallow':field('swallow'),
  'tea-leafhopper':field('tea-leafhopper'),
  'honeybees':field('honeybees'),
  'dwarf-crow':field('dwarf-crow'),
  'aquatic-firefly':field('aquatic-firefly'),
  'black-winged-firefly':field('black-winged-firefly'),
  'spoonbill':field('spoonbill'),
  'fiddler':field('fiddler'),
  'hermit-crabs':field('hermit-crabs'),
  'oyster':field('oyster'),
  'anemones':field('anemones'),
  'milkfish':field('milkfish'),
  'green-turtle':field('green-turtle'),
  'humpback-dolphin':field('humpback-dolphin'),
  muntjac: {
    image: pictures.muntjac!,
    fact: '山羌又叫「吠鹿」，叫聲很像狗吠。牠頭上的小角是辨認公山羌的線索。',
    ask: '只聽見林子裡傳來一聲「汪」，能確定是哪種動物嗎？',
  },
  mikado: {
    image: pictures.mikado!,
    fact: '帝雉是臺灣特有種，住在中、高海拔的山林。雄鳥拖著長長的尾羽，上頭有一道道白色橫紋。',
    ask: '找找千元鈔票背面的一對帝雉。你能指出哪隻是雄鳥嗎？',
  },
  magpie: {
    image: pictures['blue-magpie']!,
    fact: '臺灣藍鵲常成群活動。到了育雛期，有些長大的孩子也會幫忙餵弟弟妹妹。',
    ask: '在遠處看見三隻鳥輪流送食物進巢，牠們可能是什麼關係？',
  },
  egret: {
    image: egret,
    fact: '小白鷺常在淺水裡找魚蝦。牠有黑色的腿和黃色的腳趾，腳趾泡在水裡時很難看清楚。',
    ask: '等牠抬腳或飛起來，還能看見哪些站著時看不見的顏色？',
  },
  dipper: {
    image: dipper,
    fact: '河烏全身深褐色，常停在急流間的石頭上。牠會潛進水裡，尋找水生昆蟲。',
    ask: '從岸上挑一塊大石頭當記號，看看牠從哪裡入水，又在哪裡冒出來？',
  },
  kingfisher: {
    image: kingfisher,
    fact: '翠鳥常停在水邊的枝頭，發現小魚就一頭扎進水裡。牠的背是亮藍色，肚子是橘褐色。',
    ask: '從橋上往下看，和從對岸平看，哪裡比較容易看見牠的藍背？',
  },
  'night-heron': {
    image: heron,
    fact: '黑冠麻鷺常在校園或公園的樹蔭下慢慢走。牠會停下來盯著草地，忽然伸長脖子啄蚯蚓。',
    ask: '下過雨的草地和乾草地，哪裡比較常看見牠？試著在同一時段觀察。',
  },
  'leopard-cat': {
    image: pictures['leopard-cat']!,
    fact: '石虎住在淺山和農田周邊，多在夜間活動。牠的耳背有白斑，額頭上也有白色條紋。',
    ask: '只看有斑點的背影，能分清石虎和家貓嗎？用照片比一比就好。',
  },
};
