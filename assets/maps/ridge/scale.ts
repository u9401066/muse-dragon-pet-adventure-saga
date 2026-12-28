import { PER_METER } from '../../map/scale.ts';
import { SCALE, STROLL, paceOf } from '../../../src/engine/realm.ts';
import kingdom from '../../../src/content/maps/kingdom.json';
import { route } from './route.ts';

export const mapKm = (px: number) => px / route.expansion / SCALE * kingdom.geo.kmPerUnit;
export const stageMetres = (px: number) => px / PER_METER;
export const travel = {
  widthKm: kingdom.size[0]! * kingdom.geo.kmPerUnit,
  heightKm: kingdom.size[1]! * kingdom.geo.kmPerUnit,
  widthM: stageMetres(kingdom.size[0]! * SCALE),
  heightM: stageMetres(kingdom.size[1]! * SCALE),
  rate: STROLL * paceOf('='),
  roadKm: mapKm(route.length),
  get roadM() { return stageMetres(route.length); },
};
