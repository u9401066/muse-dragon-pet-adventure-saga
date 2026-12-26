import s00 from './sylvie/sylvie-front.webp';
import s01 from './sylvie/sylvie-side.webp';
import s02 from './sylvie/sylvie-back.webp';
import s10 from './road-3-coat/road-3-coat-front.webp';
import s11 from './road-3-coat/road-3-coat-side.webp';
import s12 from './road-3-coat/road-3-coat-back.webp';
import s20 from './road-3-helm/road-3-helm-front.webp';
import s21 from './road-3-helm/road-3-helm-side.webp';
import s22 from './road-3-helm/road-3-helm-back.webp';
import s30 from './road-3/road-3-front.webp';
import s31 from './road-3/road-3-side.webp';
import s32 from './road-3/road-3-back.webp';
import s40 from './dragon/dragon-front.webp';
import s41 from './dragon/dragon-side.webp';
import s42 from './dragon/dragon-back.webp';
import s50 from './juvenile/juvenile-front.webp';
import s51 from './juvenile/juvenile-side.webp';
import s52 from './juvenile/juvenile-back.webp';

export const cycles: Record<string, readonly [string,string,string]> = {
  'sylvie': [s00, s01, s02],
  'road-3-coat': [s10, s11, s12],
  'road-3-helm': [s20, s21, s22],
  'road-3': [s30, s31, s32],
  'dragon': [s40, s41, s42],
  'juvenile': [s50, s51, s52],
};
