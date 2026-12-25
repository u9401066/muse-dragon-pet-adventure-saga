/** 依小站主景裁邊後的圖幅標定。x、y 是由左上量的百分比，範圍以圖寬為準。 */
type Flow = 'steam' | 'mist' | 'leaves' | 'bees' | 'drip' | 'ripple' | 'surf' | 'current' | 'sand' | 'snow';
type Glow = 'window' | 'wick' | 'brazier' | 'ember';
export type Emitter = readonly [kind: Flow, x: number, y: number, span: number];
export type LightSource = readonly [kind: Glow, x: number, y: number, reach: number];
export type Site = {
  motion: readonly Emitter[];
  lights: readonly LightSource[];
};

export const locations: Readonly<Record<string, Site>> = {
  'free-tea': {
    motion: [['steam', 40, 68, 14]], lights: [],
  },
  'lantern-market': {
    motion: [['steam', 15, 65, 9], ['steam', 84, 61, 10]],
    lights: [
      ['wick', 16.5, 17, 13], ['wick', 27, 20, 13], ['wick', 39, 22.5, 13],
      ['wick', 51.5, 23.5, 14], ['wick', 64.5, 22.3, 13], ['wick', 76.5, 20, 13], ['wick', 89, 15, 14],
      ['wick', 10, 48, 16], ['wick', 92.5, 45, 16],
      ['wick', 26, 51, 9], ['wick', 74, 51, 9], ['wick', 29.6, 32.1, 7], ['wick', 34.6, 34.8, 6], ['wick', 41, 36.3, 7], ['wick', 47.2, 38, 6], ['wick', 54.5, 38, 7], ['wick', 62.1, 36.6, 6], ['wick', 69.1, 33.2, 7],
    ],
  },
  'thousand-steps': {
    motion: [['ripple', 71, 49, 17], ['ripple', 72, 64, 26], ['ripple', 56, 84, 49], ['steam', 17, 24, 15]],
    lights: [['window', 39, 54, 14]],
  },
  switchback: {
    motion: [['leaves', 26, 37, 39]], lights: [['wick', 67, 51, 14], ['wick', 22, 16, 11]],
  },
  'smoking-vale': {
    motion: [['steam', 26, 46, 46], ['steam', 37, 76, 49], ['steam', 70, 72, 12]],
    lights: [['ember', 70, 81, 14]],
  },
  'swaying-bridge': {
    motion: [['steam', 13, 4, 19], ['leaves', 44, 40, 47]],
    lights: [['wick', 4, 44, 12], ['window', 27, 27, 10]],
  },
  'seashell-pass': {
    motion: [['sand', 24, 76, 34]], lights: [['window', 83, 80, 13]],
  },
  'cloud-sea-hut': {
    motion: [['steam', 72, 4, 25], ['mist', 13, 52, 37], ['mist', 90, 54, 34], ['snow', 49, 12, 86]],
    lights: [['window', 47, 37, 17], ['window', 29, 70, 13], ['window', 68, 70, 13]],
  },
  'flower-carts': {
    motion: [['bees', 36, 68, 25], ['bees', 73, 73, 24]], lights: [],
  },
  'jelly-well': {
    motion: [['drip', 54, 66, 10], ['drip', 59.6, 66, 10], ['steam', 81, 63, 11], ['leaves', 21, 33, 44]],
    lights: [],
  },
  'green-bamboo': {
    motion: [['leaves', 22, 20, 64], ['leaves', 87, 25, 46]], lights: [['window', 43, 37, 12], ['window', 77, 68, 15]],
  },
  'oldest-tree': {
    motion: [['leaves', 31, 24, 55], ['leaves', 79, 26, 40]], lights: [['window', 89, 81, 13], ['wick', 70, 79, 8]],
  },
  'covered-walk': {
    motion: [['drip', 8, 66, 22], ['drip', 91, 65, 23]],
    lights: [['window', 18, 41, 15], ['window', 49, 40, 16], ['window', 81, 33, 9],
      ['window', 24, 75, 13], ['window', 48, 76, 14], ['window', 75, 77, 13]],
  },
  'persimmon-racks': { motion: [['leaves', 45, 6, 51]], lights: [] },
  'walled-garden': { motion: [['leaves', 28, 19, 37], ['bees', 69, 49, 18]], lights: [] },
  'gold-lily-slope': { motion: [['bees', 35, 65, 27], ['leaves', 77, 45, 31]], lights: [] },
  'marble-gorge': {
    motion: [['mist', 52, 55, 31], ['current', 50, 83, 17], ['ripple', 50, 95, 17]], lights: [],
  },
  'lights-out-hill': { motion: [['leaves', 27, 62, 34]], lights: [] },
  'banyan-market': {
    motion: [['leaves', 20, 34, 38], ['leaves', 81, 30, 48]],
    lights: [['window', 31, 86, 15], ['window', 51, 86, 15], ['window', 71, 86, 15]],
  },
  'hundred-ponds': {
    motion: [['ripple', 30, 54, 23], ['ripple', 31, 80, 31], ['ripple', 77, 74, 27], ['current', 42, 69, 6]],
    lights: [],
  },
  'melon-sandbar': { motion: [['leaves', 30, 64, 39], ['bees', 60, 75, 25]], lights: [] },
  'ox-sugar-mill': {
    motion: [['steam', 72, 73, 12], ['steam', 81, 74, 18], ['steam', 87, 73, 14]],
    lights: [['ember', 71, 89, 8], ['ember', 78, 89, 8], ['ember', 84, 89, 8]],
  },
  'moon-gullies': { motion: [['sand', 44, 85, 56]], lights: [['window', 74, 74, 7]] },
  'long-net-beach': { motion: [['sand', 46, 89, 54]], lights: [] },
  'oyster-racks': {
    motion: [['ripple', 24, 79, 40], ['ripple', 20, 91, 21]], lights: [],
  },
  'hanging-pencils': { motion: [['leaves', 20, 28, 30], ['ripple', 68, 90, 18]], lights: [] },
  // 暗空與育幼棲地不點燈。水波只反射環境光。
  'dark-beach': { motion: [['sand', 44, 84, 43]], lights: [] },
  'spoonbill-marsh': {
    motion: [['ripple', 26, 80, 11], ['ripple', 51, 87, 16], ['ripple', 72, 81, 14]], lights: [],
  },
  'turtle-back-isle': {
    motion: [['surf', 25, 89, 36], ['surf', 71, 94, 42], ['mist', 52, 22, 39]], lights: [],
  },
  'seven-storey-light': {
    motion: [['surf', 21, 89, 28], ['surf', 81, 92, 31]], lights: [['brazier', 50, 13, 26]],
  },
};
