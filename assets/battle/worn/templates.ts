/** 裝備改版接點。只記美術樣板，商品、能力和存檔仍以本件的代號為準。 */
export const formatVersion = 1;
export type EquipmentTemplate = {
  /** 同一部位的既有裝備，限一層。 */
  from?: string;
  /** 以 512 × 512 為準的劍鍔中心與劍尖，原圖劍尖朝右上。 */
  blade?: readonly [number, number, number, number];
};
export const templates: Readonly<Record<string, EquipmentTemplate>> = {
  'ice-tapping-blade': { blade: [185, 333, 472, 18] },
  'crook-staff': { blade: [131, 400, 453, 55] },
  'left-aboard-blade': { blade: [194, 306, 472, 17] },
  'quiet-watch-blade': { blade: [124, 392, 493, 16] },
  'ship-nail-sword': { blade: [143, 356, 486, 17] },
  'only-forward-sword': { blade: [142, 355, 486, 17] },
};

export function inherits(id:string) {
  return templates[id]?.from;
}

/** 本件有微調時只取代那個姿勢，別的姿勢繼續跟著樣板。 */
export function fitting<T>(data:Record<string,Partial<Record<string,T>>>,id:string,key:string) {
  const parent=inherits(id);
  return data[id]?.[key] ?? (parent ? data[parent]?.[key] : undefined);
}
