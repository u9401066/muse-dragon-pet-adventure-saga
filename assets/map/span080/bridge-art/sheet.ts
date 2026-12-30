import lumber from '../../crossings070/lumber.webp';
import masonry from '../../crossings070/masonry.webp';
import wood from './wood.webp';
import stone from './stone.webp';
import causeway from './causeway.webp';
import arch from './arch.webp';
import rope from './rope.webp';
import wall from './wall.webp';
import pier from './pier.webp';
import pile from './pile.webp';
import marker from './marker.webp';
import ford from './ford.webp';
import ferry from './ferry.webp';
import type { Reach } from '../sheet.ts';

export const bridgeFiles: Readonly<Record<string,string>> = {
  'span-lumber':lumber, 'span-masonry':masonry,
  'span-wood':wood, 'span-stone':stone, 'span-causeway':causeway, 'span-arch':arch,
  'span-rope':rope, 'span-wall':wall, 'span-pier':pier, 'span-pile':pile,
  'span-marker':marker, 'span-ford':ford, 'span-ferry':ferry,
};
export function bridgeKeys(b: Reach) {
  switch (b.kind) {
    case 'causeway': return ['span-causeway','span-arch','span-pier','span-wall'];
    case 'stone': return ['span-stone','span-arch','span-wall',...(b.id==='stele'?['span-marker']:[])];
    case 'wood': case 'pile': return ['span-wood','span-rope','span-pile'];
    case 'broken': return ['span-pier','span-ford'];
    case 'ford': return ['span-ford'];
    case 'ferry': return ['span-wood','span-pile','span-ferry'];
    default: return [];
  }
}
