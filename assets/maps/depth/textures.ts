import towerBare from './tower-scale-bare.webp';
import archBare from './scale-tower-bare.webp';
import cliffBare from './thunder-cliff-bare.webp';
import cliffSnow from './thunder-cliff-snow.webp';
import arrow from './arrow.webp';
import basalt from './basalt.webp';
import bookTower from './book-tower.webp';
import cairn from './cairn.webp';
import castle from './castle.webp';
import chimeWatch from './chime-watch.webp';
import cloudPasture from './cloud-pasture.webp';
import crossroadsInn from './crossroads-inn.webp';
import cypress from './cypress.webp';
import eastBridge from './east-bridge.webp';
import eastPost from './east-post.webp';
import eveningBell from './evening-bell.webp';
import fir from './fir.webp';
import glassLake from './glass-lake.webp';
import knights from './knights.webp';
import lantern from './lantern.webp';
import lanternStreet from './lantern-street.webp';
import millstone from './millstone.webp';
import oldFerry from './old-ferry.webp';
import parchmentMill from './parchment-mill.webp';
import practice from './practice.webp';
import roadTower from './road-tower.webp';
import scaleTower from './scale-tower.webp';
import sealedLibrary from './sealed-library.webp';
import sevenWells from './seven-wells.webp';
import shelter from './shelter.webp';
import signpost from './signpost.webp';
import silentGranary from './silent-granary.webp';
import starTower from './star-tower.webp';
import threeLampsHarbor from './three-lamps-harbor.webp';
import thunderCliff from './thunder-cliff.webp';
import tideTower from './tide-tower.webp';
import turnbackReef from './turnback-reef.webp';
import waystone from './waystone.webp';

export const textures: Readonly<Record<string, string>> = {
  'arrow': arrow,
  'basalt': basalt,
  'book-tower': bookTower,
  'cairn': cairn,
  'castle': castle,
  'chime-watch': chimeWatch,
  'cloud-pasture': cloudPasture,
  'crossroads-inn': crossroadsInn,
  'cypress': cypress,
  'east-bridge': eastBridge,
  'east-post': eastPost,
  'evening-bell': eveningBell,
  'fir': fir,
  'glass-lake': glassLake,
  'knights': knights,
  'lantern': lantern,
  'lantern-street': lanternStreet,
  'millstone': millstone,
  'old-ferry': oldFerry,
  'parchment-mill': parchmentMill,
  'practice': practice,
  'road-tower': roadTower,
  'scale-tower': scaleTower,
  'sealed-library': sealedLibrary,
  'seven-wells': sevenWells,
  'shelter': shelter,
  'signpost': signpost,
  'silent-granary': silentGranary,
  'star-tower': starTower,
  'three-lamps-harbor': threeLampsHarbor,
  'thunder-cliff': thunderCliff,
  'tide-tower': tideTower,
  'turnback-reef': turnbackReef,
  'waystone': waystone,
};

/** 行走時的圓塔與索引裡的拱塔各沿用自己的腳點。雷痕崖兩季都在內陸。 */
export const landmarks: Readonly<Record<string, { bare: string; snow?: string }>> = {
  'tower-scale': { bare: towerBare },
  'scale-tower': { bare: archBare },
  'thunder-cliff': { bare: cliffBare, snow: cliffSnow },
};
