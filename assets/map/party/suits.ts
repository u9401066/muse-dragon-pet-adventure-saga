import s00 from './road-3-coat.webp';
import s01 from './road-3-coat-side.webp';
import s02 from './road-3-coat-back.webp';
import s10 from './road-3-helm.webp';
import s11 from './road-3-helm-side.webp';
import s12 from './road-3-helm-back.webp';
import s20 from './road-3.webp';
import s21 from './road-3-side.webp';
import s22 from './road-3-back.webp';

export const suits: Partial<Record<string, readonly string[]>> = {
  'road-3-coat': [s00, s01, s02],
  'road-3-helm': [s10, s11, s12],
  'road-3': [s20, s21, s22],
};
