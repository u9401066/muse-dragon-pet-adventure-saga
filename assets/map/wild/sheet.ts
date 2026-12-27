import bridge from './bridge-too-big.webp';
import field from './field-ridges.webp';
import steps from './street-of-doorsteps.webp';
import wall from './wall-ring.webp';
import well from './well-alone.webp';
import road from './wide-road.webp';

// 寬、高以公尺計，每公尺 64 像素。落點位於水平中央，foot 從圖頂往下量。
// 平放圖繞中心轉動。直立圖以井底或橋墩落地，橋前溪水延伸至落點下方。
export const wild = [
  { id: 'field-ridges', url: field, width: 14, height: 8, foot: 0.5, flat: true },
  { id: 'wall-ring', url: wall, width: 8, height: 6, foot: 0.5, flat: true },
  { id: 'street-of-doorsteps', url: steps, width: 14, height: 6, foot: 0.5, flat: true },
  { id: 'well-alone', url: well, width: 2.5, height: 2.2, foot: 0.92, flat: false },
  { id: 'wide-road', url: road, width: 12, height: 7, foot: 0.5, flat: true },
  { id: 'bridge-too-big', url: bridge, width: 16, height: 6, foot: 0.64, flat: false },
] as const;
