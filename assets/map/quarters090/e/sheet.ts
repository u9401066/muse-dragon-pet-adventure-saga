import type { Sheet } from '../../../../src/ui/world/props.ts';

import captain from './captain.webp';
import hella from './hella.webp';
import fisher from './fisher.webp';
import vacant from './vacant.webp';
import nets from './nets.webp';
import lookout from './lookout.webp';
import stand from './stand.webp';
import crane from './crane.webp';
import ship from './ship.webp';
import rock from './rock.webp';
import steps from './steps.webp';
import white from './white.webp';
import tofu from './tofu.webp';
import pool from './pool.webp';

export const houses: Record<string, Record<string,string>> = {
  'lamp-harbor-hill': { lookout: 'qe-lookout', 'watch-stand': 'qe-stand' },
  'lamp-harbor-quay': { crane: 'qe-crane' },
  'old-ferry': { 'empty-house': 'qe-vacant' },
  'three-lamps-harbor': { 'net-house': 'qe-nets' },
  'turnback-reef': { 'captain-house': 'qe-captain', 'hella-house': 'qe-hella', 'fisher-house': 'qe-fisher' },
};

// 高臺與踏輪的底寬均收在三格內。回頭礁只有船長家能進，踏板落在門格正中央。
export const art: Record<string, Sheet> = {
  'qe-lookout': { url: lookout, scale: .466, foot: .984 },
  'qe-stand': { url: stand, scale: .37, foot: .986 },
  'qe-crane': { url: crane, scale: .373, foot: .986 },
  'qe-vacant': { url: vacant, scale: .385, foot: .98 },
  'qe-nets': { url: nets, scale: .4, foot: .967 },
  'qe-captain': { url: captain, scale: .4, foot: .943, windows: [[-42,53]], fire: [42,57,15] },
  'qe-hella': { url: hella, scale: .397, foot: .976 },
  'qe-fisher': { url: fisher, scale: .397, foot: .979, windows: [[-40,70],[40,70]] },
};

export const props: Record<string, Sheet> = {
  'ship-fishing': { url: ship, scale: .46, foot: .965 },
  'stone-steps': { url: steps, scale: 1/3, foot: .95 },
  'white-edge': { url: white, scale: 1/3, foot: .95 },
  'mushroom-rock': { url: rock, scale: .354, foot: .974 },
  'tofu-rock': { url: tofu, scale: 1/3, foot: .96 },
  'tide-pool': { url: pool, scale: 1/3, foot: .96 },
};
