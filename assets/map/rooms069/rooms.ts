/** 一格寬 1.5 公尺。第一件先找靠牆工作處，後續陳設交替布置在前後景。
 * 山蘇、蘭花靠窗，地窖不擺活盆栽。室內同名代號的旅店分別布置。 */
export const sizes = {
  'rice-sacks': 84, 'grain-bin': 44, pallet: 79, winnow: 37, 'grain-spill': 42,
  fern: 36, orchid: 29, 'herb-bundle': 27, persimmons: 32, basket: 33,
  quills: 26, tools: 43, boots: 25, books: 32, press: 44, bench: 75, rack: 78,
  dishes: 42, jars: 39, ladles: 33, winch: 42, paper: 41, rope: 32, sewing: 29,
  shelf: 43, mail: 42, shoes: 38, wool: 40, basin: 36, barrel: 31, crate: 39,
  net: 43, anchor: 33, hay: 43, lantern: 22, cloak: 35, bales: 82, quilt: 35,
  yarn: 32, pots: 33, cargo: 72, bedroll: 44, blanket: 44, frame: 51, pear: 13, bookshelf: 41,
};

export type Art = keyof typeof sizes;
export type Floor = 'straw' | 'slate' | 'indigo' | 'wine' | 'reed' | 'ocean' | 'moss' | 'dust';
// 船艙的傾角同時決定甲板板縫、船肋及固定在甲板上的家具。零表示平穩航行。
type Design = {
  floor: Floor; items: Art[]; heel?: number; shuttered?: boolean;
  stable?: boolean; dormitory?: boolean; chimes?: boolean;
};
const scene = (floor: Floor, ...items: Art[]): Design => ({ floor, items });

export const rooms: Readonly<Record<string, ReturnType<typeof scene>>> = {
  'everlight/throne-hall': scene('wine', 'lantern', 'lantern'),
  'everlight/classroom': scene('indigo', 'mail', 'books', 'quills', 'orchid', 'paper'),
  'everlight/my-kitchen': scene('reed', 'ladles', 'basket', 'persimmons', 'jars', 'herb-bundle'),
  // 四家人共用的樓下：洗的、煮的、曬的都擠在一起。長棚裡是攤子：布、陶罐、蘿蔔乾、秤旁邊的麻繩
  'everlight-eastgate/stair-room': scene('reed', 'dishes', 'shoes', 'pots', 'basin', 'herb-bundle'),
  'everlight-market/long-hall': scene('straw', 'crate', 'pots', 'yarn', 'rice-sacks', 'jars', 'rope', 'lantern'),
  // 主人收得乾乾淨淨才離開，只留下帶不走的兩樣
  'everlight-oldwall/quiet-room': { ...scene('reed', 'cloak', 'crate'), shuttered:true },

  'millstone/granary-hall': scene('straw', 'rice-sacks', 'grain-bin', 'pallet', 'basket', 'winnow', 'grain-spill', 'lantern', 'tools', 'crate'),
  'millstone/rose-home': scene('moss', 'herb-bundle', 'sewing', 'yarn', 'orchid'),
  'millstone/mill-hall': scene('straw', 'grain-bin', 'basket', 'winnow', 'rice-sacks', 'grain-spill', 'tools'),
  'millstone/schoolroom': scene('indigo', 'quills', 'paper', 'books', 'fern'),
  'millstone/empty-house': scene('dust', 'cloak', 'boots'),

  'three-lamps-harbor/inn-hall': scene('ocean', 'net', 'basin', 'fern', 'dishes', 'lantern'),
  'three-lamps-harbor/shed-hall': scene('dust', 'tools', 'rope', 'anchor', 'crate', 'winch'),
  'lamp-harbor-quay/trade-hall': scene('ocean', 'crate', 'jars', 'cloak', 'fern', 'lantern'),
  'lamp-harbor-hill/pickle-hall': scene('reed', 'basket', 'pots', 'net', 'herb-bundle'),
  'crossroads-inn/inn-hall': scene('wine', 'cloak', 'boots', 'quilt', 'dishes', 'lantern'),
  'crossroads-inn/stable-hall': { ...scene('straw', 'hay', 'basket', 'rope', 'herb-bundle'), stable:true },
  'crossroads-inn/relay-post': scene('dust', 'mail', 'bench', 'boots', 'rope', 'lantern'),
  'chime-watch/watch-hall': scene('moss', 'cloak', 'shoes', 'bench', 'quilt', 'quills', 'herb-bundle'),
  'chime-watch/tower-top': { ...scene('slate', 'winch', 'rope', 'lantern'), chimes:true },
  'east-post/mess-room': scene('reed', 'ladles', 'pots', 'persimmons', 'bench', 'herb-bundle', 'basket'),
  'east-post/guard-room': scene('indigo', 'mail', 'boots', 'quilt', 'basin', 'cloak', 'bench'),
  'east-post/laundry-room': scene('ocean', 'rack', 'basin', 'yarn', 'basket', 'herb-bundle'),

  'seven-wells/kitchen-room': scene('reed', 'dishes', 'pots', 'basket', 'ladles', 'persimmons', 'bench'),
  'seven-wells/dirk-room': scene('wine', 'herb-bundle', 'quilt', 'yarn', 'wool', 'sewing'),
  'seven-wells/mira-room': scene('moss', 'orchid', 'basket', 'boots', 'pots', 'herb-bundle'),
  'seven-wells/hemm-room': scene('dust', 'tools', 'shoes', 'crate', 'bench', 'lantern'),
  'seven-wells/mine-room': scene('slate', 'winch', 'rope', 'barrel', 'pallet', 'tools', 'crate'),
  'evening-bell/galley': { ...scene('dust', 'ladles', 'crate', 'pots', 'rope', 'net', 'lantern'), heel:0 },
  'evening-bell/store': scene('straw', 'net', 'cargo', 'basket', 'rope', 'anchor', 'lantern'),
  'parchment-mill/mill-hall': scene('dust', 'rack', 'paper', 'basin', 'press', 'basket', 'quills', 'fern'),
  'parchment-mill/cellar-room': scene('slate', 'press', 'books', 'barrel', 'paper', 'lantern'),
  'parchment-mill/store-room': scene('dust', 'rack', 'paper', 'books', 'pallet', 'press', 'lantern'),
  'cloud-pasture/barn-room': scene('straw', 'bales', 'basket', 'basin', 'hay', 'rope', 'herb-bundle'),
  'cloud-pasture/barken-room': scene('moss', 'wool', 'yarn', 'sewing', 'quilt', 'herb-bundle'),
  'old-ferry/ferry-room': scene('ocean', 'net', 'rope', 'bench', 'fern', 'lantern'),
  'old-ferry/soldier-room': scene('reed', 'cloak', 'quilt', 'tools', 'basin', 'lantern'),

  'north-store/tower-hall': scene('wine', 'mail', 'paper', 'bench', 'shelf', 'quills', 'lantern'),
  'north-store/north-bin': scene('straw', 'rice-sacks', 'grain-bin', 'basket', 'pallet', 'winnow', 'grain-spill', 'lantern'),
  'silent-granary/cellar': scene('slate', 'grain-bin', 'basket', 'winnow', 'grain-spill', 'lantern'),
  'silent-granary/bunk-hall': scene('reed', 'cloak', 'quilt', 'shoes', 'basin', 'bench', 'dishes'),
  'silent-granary/counting-room': scene('indigo', 'mail', 'quills', 'paper', 'grain-bin', 'lantern'),
  'silent-granary/lower-cellar': scene('slate', 'winch', 'pallet', 'rope', 'crate', 'grain-bin', 'grain-spill', 'lantern'),
  'thunder-cliff/stone-home': scene('reed', 'herb-bundle', 'pots', 'sewing', 'quilt'),
  'thunder-cliff/star-room': scene('indigo', 'quills', 'books', 'shoes', 'cloak'),
  'thunder-cliff/fire-house': scene('slate', 'lantern', 'boots', 'pots', 'bench', 'herb-bundle'),
  'sealed-library/library-hall': scene('wine', 'bookshelf', 'books', 'paper', 'bench', 'quills', 'orchid', 'lantern'),
  'sealed-library/scriptorium': scene('indigo', 'mail', 'books', 'quills', 'paper', 'fern'),
  'sealed-library/bindery-room': scene('dust', 'press', 'basket', 'paper', 'tools'),
  'sealed-library/notice-room': scene('moss', 'mail', 'paper', 'bench', 'books', 'quills'),
  'turnback-reef/cabin': { ...scene('dust', 'lantern', 'rope', 'crate', 'net', 'pots'), heel:.115 },
  'turnback-reef/captain-room': scene('indigo', 'anchor', 'boots', 'quills', 'fern', 'cloak'),
  'turnback-reef/lamp-room': scene('slate', 'winch', 'rope', 'boots', 'bench', 'tools', 'lantern'),
  'east-bridge/inn-hall': scene('wine', 'dishes', 'shoes', 'persimmons', 'bench', 'fern', 'cloak'),

  'scale-tower/tower-floor': scene('straw', 'rice-sacks', 'winnow', 'pallet', 'grain-bin', 'grain-spill', 'basket', 'tools'),
  'scale-tower/account-room': scene('wine', 'mail', 'books', 'paper', 'quills', 'lantern'),
  'star-tower/star-room': scene('indigo', 'shelf', 'paper', 'books', 'bench', 'quills', 'orchid', 'lantern'),
  'star-tower/barrel-room': scene('dust', 'tools', 'barrel', 'rope', 'pallet', 'basin'),
  'book-tower/copy-hall': scene('indigo', 'press', 'books', 'paper', 'mail', 'quills', 'bench', 'orchid', 'lantern'),
  'book-tower/window-room': scene('moss', 'orchid', 'quilt', 'books', 'quills', 'sewing'),
  'book-tower/back-room': scene('dust', 'mail', 'basket', 'paper', 'press', 'lantern'),
  'book-tower/guest-room': scene('reed', 'ladles', 'shoes', 'pots', 'quilt', 'persimmons', 'basket', 'herb-bundle'),
  'tide-tower/dock-hall': scene('dust', 'winch', 'anchor', 'net', 'tools', 'pallet', 'rope', 'crate', 'lantern'),
  'tide-tower/lamp-room': scene('ocean', 'winch', 'books', 'rope', 'barrel', 'quills', 'lantern'),
  'road-tower/map-room': scene('indigo', 'shelf', 'books', 'bench', 'mail', 'paper', 'quills', 'fern', 'lantern'),
  'road-tower/boot-room': scene('reed', 'tools', 'shoes', 'bench', 'boots', 'sewing'),

  'pear-pass/gate-room': scene('slate', 'cloak', 'shoes', 'crate', 'mail', 'lantern'),
  'pear-pass/rest-room': scene('moss', 'herb-bundle', 'quilt', 'boots', 'persimmons', 'basket'),
  'late-pear/conrad-room': scene('reed', 'herb-bundle', 'basket', 'quilt', 'persimmons'),
  'late-pear/inn-hall': scene('wine', 'cloak', 'shoes', 'persimmons', 'pots', 'bench'),
  'greyford/bakery-room': scene('straw', 'winnow', 'basket', 'grain-bin', 'grain-spill', 'ladles'),
  'greyford/roll-room': scene('indigo', 'mail', 'paper', 'quills', 'books', 'orchid'),
  'greyford/blue-room': scene('ocean', 'wool', 'yarn', 'sewing', 'fern'),
  'greyford/lamp-room7': scene('slate', 'winch', 'crate', 'rope', 'lantern'),
  'everlight-tower/round-room': scene('wine', 'shelf', 'paper', 'quills', 'bench', 'orchid', 'lantern'),
  'everlight-tower/copy-room': scene('indigo', 'press', 'paper', 'books', 'quills', 'lantern'),
  'everlight-tower/class-room7': scene('moss', 'shelf', 'books', 'paper', 'bench', 'quills'),
  'tower-square/page-room': scene('wine', 'mail', 'quills', 'bench', 'shelf', 'paper', 'orchid', 'lantern'),
  'tower-square/sleep-room': { ...scene('reed', 'cloak', 'quilt', 'shoes', 'basin', 'bench', 'basket'), dormitory:true },
};
