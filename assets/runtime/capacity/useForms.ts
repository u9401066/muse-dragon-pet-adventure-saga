/** 圖鑑開啟才讀取整頁縮圖。下載完成只重繪一次，缺圖時仍可閱讀條件、換外觀。 */
import { useEffect, useState } from 'react';
import { FORM } from '../../../src/ui/art-list.ts';
import { urlNow, urlOf } from '../../../src/ui/bundle.ts';

const entries = Object.entries(FORM);
const current = () => Object.fromEntries(entries.map(([id, file]) => [id, urlNow(file)]));

export function useForms() {
  const [images, setImages] = useState(current);
  useEffect(() => {
    let live = true;
    const missing = entries.filter(([, file]) => !urlNow(file));
    if (missing.length) void Promise.allSettled(missing.map(([, file]) => urlOf(file))).then(() => {
      if (live) setImages(current());
    });
    return () => { live = false; };
  }, []);
  return images;
}
