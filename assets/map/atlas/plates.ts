import sheet0 from './everlight.webp';
import sheet1 from './millstone.webp';
import sheet2 from './three-lamps-harbor.webp';
import sheet3 from './silent-granary.webp';
import sheet4 from './thunder-cliff.webp';
import sheet5 from './crossroads-inn.webp';
import sheet6 from './sealed-library.webp';

/** 每個地區共用一張直排圖版。offset 從零算起。 */
export const plates: Record<string, {src:string; offset:number; count:number}> = {
  a02: { src: sheet0, offset: 0, count: 2 },
  a01: { src: sheet0, offset: 1, count: 2 },
  a06: { src: sheet1, offset: 0, count: 5 },
  a15: { src: sheet1, offset: 1, count: 5 },
  c08: { src: sheet1, offset: 2, count: 5 },
  b01: { src: sheet1, offset: 3, count: 5 },
  d02: { src: sheet1, offset: 4, count: 5 },
  d01: { src: sheet2, offset: 0, count: 6 },
  k02: { src: sheet2, offset: 1, count: 6 },
  g02: { src: sheet2, offset: 2, count: 6 },
  j02: { src: sheet2, offset: 3, count: 6 },
  a07: { src: sheet2, offset: 4, count: 6 },
  k04: { src: sheet2, offset: 5, count: 6 },
  f05: { src: sheet3, offset: 0, count: 3 },
  d05: { src: sheet3, offset: 1, count: 3 },
  e07: { src: sheet3, offset: 2, count: 3 },
  b06: { src: sheet4, offset: 0, count: 5 },
  a03: { src: sheet4, offset: 1, count: 5 },
  a04: { src: sheet4, offset: 2, count: 5 },
  e06: { src: sheet4, offset: 3, count: 5 },
  h06: { src: sheet4, offset: 4, count: 5 },
  a11: { src: sheet5, offset: 0, count: 2 },
  a05: { src: sheet5, offset: 1, count: 2 },
  a14: { src: sheet6, offset: 0, count: 1 },
};
