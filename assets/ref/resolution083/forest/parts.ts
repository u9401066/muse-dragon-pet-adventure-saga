// 離線製圖用。各組圖片存放在 kits 底下同名目錄。圖層與選法都從 0 起算。
export type Foot=[number,number,number];
export type Tree={parts:number[];root:Foot;snow?:number[];winter?:number[];green?:number[];family?:number};
export type Kit={layers:string[][];trees:Tree[]};
export const kits:Readonly<Record<string,Kit>>={
  "banyan": {
    layers: [["t0.webp","t1.webp"],["c0.webp","c1.webp"]],
    trees: [
      {"parts":[0,0],"root":[0.53,0.48,0.912],"family":0},
      {"parts":[1,1],"root":[0.61,0.5,0.916],"family":1},
      {"parts":[0,1],"root":[0.53,0.48,0.912],"family":1},
      {"parts":[1,0],"root":[0.61,0.5,0.916],"family":0},
    ],
  },
  "banyan-more": {
    layers: [["west.webp","split.webp"]],
    trees: [
      {"parts":[0],"root":[0.56,0.68,0.94]},
      {"parts":[1],"root":[0.62,0.48,0.94]},
    ],
  },
  "banyan-plus": {
    layers: [["arch.webp"]],
    trees: [
      {"parts":[0],"root":[0.898,0.466,0.927]},
    ],
  },
  "camphor": {
    layers: [["root-a.webp","root-b.webp"],["top-a.webp","top-b.webp","top-c.webp","top-d.webp"]],
    trees: [
      {"parts":[0,0],"root":[0.54,0.432,0.943],"snow":[0,2]},
      {"parts":[1,1],"root":[0.53,0.425,0.94],"snow":[1,3]},
    ],
  },
  "camphor-more": {
    layers: [["hollow.webp","hollow-snow.webp"]],
    trees: [
      {"parts":[0],"root":[0.622,0.586,0.914],"snow":[1]},
    ],
  },
  "camphor-plus": {
    layers: [["young.webp","fork.webp","young-snow.webp","fork-snow.webp"]],
    trees: [
      {"parts":[0],"root":[0.207,0.482,0.944],"snow":[2]},
      {"parts":[1],"root":[0.409,0.446,0.944],"snow":[3]},
    ],
  },
  "cypress": {
    layers: [["t0.webp","t1.webp"],["c0.webp","c1.webp"]],
    trees: [
      {"parts":[0,0],"root":[0.66,0.49,0.947],"family":0},
      {"parts":[1,1],"root":[0.58,0.495,0.932],"family":1},
      {"parts":[0,1],"root":[0.66,0.49,0.947],"family":1},
      {"parts":[1,0],"root":[0.58,0.495,0.932],"family":0},
    ],
  },
  "cypress-more": {
    layers: [["fork.webp","elbow.webp"]],
    trees: [
      {"parts":[0],"root":[0.52,0.497,0.946]},
      {"parts":[1],"root":[0.58,0.579,0.918]},
    ],
  },
  "fern-tree": {
    layers: [["trunk-upright.webp","trunk-bent.webp"],["crown-scroll.webp","crown-rising.webp"]],
    trees: [
      {"parts":[0,0],"root":[0.23,0.49,0.97],"family":0},
      {"parts":[1,1],"root":[0.27,0.47,0.97],"family":1},
      {"parts":[0,1],"root":[0.23,0.49,0.97],"family":1},
      {"parts":[1,0],"root":[0.27,0.47,0.97],"family":0},
    ],
  },
  "fern-tree-more": {
    layers: [["spent.webp","fiddle.webp"]],
    trees: [
      {"parts":[0],"root":[0.39,0.73,0.94]},
      {"parts":[1],"root":[0.26,0.51,0.93]},
    ],
  },
  "fir": {
    layers: [["top-a.webp","top-b.webp","top-c.webp","top-d.webp"],["root-a.webp","root-b.webp","root-c.webp","root-d.webp"]],
    trees: [
      {"parts":[0,0],"root":[0.33,0.493,0.959],"snow":[2,2],"family":0},
      {"parts":[1,1],"root":[0.34,0.524,0.96],"snow":[3,3],"family":1},
      {"parts":[0,1],"root":[0.34,0.524,0.96],"snow":[2,3],"family":0},
      {"parts":[1,0],"root":[0.33,0.493,0.959],"snow":[3,2],"family":1},
    ],
  },
  "fir-more": {
    layers: [["slender.webp","twin.webp","slender-snow.webp","twin-snow.webp"]],
    trees: [
      {"parts":[0],"root":[0.181,0.5,0.959],"snow":[2]},
      {"parts":[1],"root":[0.422,0.491,0.958],"snow":[3]},
    ],
  },
  "fir-plus": {
    layers: [["snapped.webp","dense.webp","snapped-snow.webp","dense-snow.webp"]],
    trees: [
      {"parts":[0],"root":[0.401,0.454,0.957],"snow":[2]},
      {"parts":[1],"root":[0.309,0.5,0.959],"snow":[3]},
    ],
  },
  "juniper": {
    layers: [["t0.webp","t1.webp"],["c0.webp","c1.webp"]],
    trees: [
      {"parts":[0,0],"root":[0.55,0.67,0.926],"family":0},
      {"parts":[1,1],"root":[0.67,0.58,0.922],"family":1},
      {"parts":[0,1],"root":[0.55,0.67,0.926],"family":1},
      {"parts":[1,0],"root":[0.67,0.58,0.922],"family":0},
    ],
  },
  "juniper-more": {
    layers: [["fan.webp","crest.webp"]],
    trees: [
      {"parts":[0],"root":[0.57,0.684,0.889]},
      {"parts":[1],"root":[0.71,0.603,0.905]},
    ],
  },
  "juniper-plus": {
    layers: [["prostrate.webp","snag.webp"]],
    trees: [
      {"parts":[0],"root":[0.435,0.76,0.92]},
      {"parts":[1],"root":[0.59,0.68,0.916]},
    ],
  },
  "rain-tree": {
    layers: [["trunk1.webp","trunk2.webp","leafless1.webp","leafless2.webp"],["fruit1.webp","fruit2.webp","leaf1.webp","leaf2.webp"]],
    trees: [
      {"parts":[0,0],"green":[0,2],"winter":[2,-1],"root":[0.4,0.5,0.91]},
      {"parts":[1,1],"green":[1,3],"winter":[3,-1],"root":[0.43,0.433,0.91]},
    ],
  },
  "rain-tree-more": {
    layers: [["broad-leaf.webp","broad-fruit.webp","broad-winter.webp","young-leaf.webp","young-fruit.webp","young-winter.webp"]],
    trees: [
      {"parts":[1],"green":[0],"winter":[2],"root":[0.39,0.741,0.915]},
      {"parts":[4],"green":[3],"winter":[5],"root":[0.41,0.495,0.914]},
    ],
  },
  "rain-tree-plus": {
    layers: [["bare.webp"],["leaves.webp"],["fruits.webp"]],
    trees: [
      {"parts":[0,0,0],"green":[0,0,-1],"winter":[0,-1,-1],"root":[0.44,0.49,0.9]},
    ],
  },
  "red-cypress": {
    layers: [["bough-west.webp","bough-east.webp"],["core-fern.webp","core-veteran.webp"]],
    trees: [
      {"parts":[1,0],"root":[0.61,0.47,0.96],"family":0},
      {"parts":[0,1],"root":[0.53,0.47,0.96],"family":1},
      {"parts":[0,0],"root":[0.61,0.47,0.96],"family":0},
      {"parts":[1,1],"root":[0.53,0.47,0.96],"family":1},
    ],
  },
  "taiwania": {
    layers: [["bough-west.webp","bough-east.webp"],["core-ridge.webp","core-wind.webp"]],
    trees: [
      {"parts":[1,0],"root":[0.66,0.5,0.96],"family":0},
      {"parts":[0,1],"root":[0.55,0.52,0.96],"family":1},
      {"parts":[0,0],"root":[0.66,0.5,0.96],"family":0},
      {"parts":[1,1],"root":[0.55,0.52,0.96],"family":1},
    ],
  },
};
