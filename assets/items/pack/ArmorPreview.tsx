import { useEffect, useRef } from 'react';
import { armorFor, armors } from '../../battle/worn/armor/atlas.ts';
import { battleArmor } from '../../battle/worn/armor/cut.ts';
import { loadImage } from '../../../src/ui/world/figures.ts';

/** 與戰鬥待機姿勢共用裁片。晚到的圖不能蓋到剛換上的套裝。 */
export function ArmorPreview({id, suit}: {id:string|null; suit:string}) {
  const layer = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const g = layer.current?.getContext('2d');
    if (!g || !id) return;
    let active = true;
    void armorFor(id,loadImage).then(armor => {
      if (active && armor) battleArmor(g,armor,'actor-'+suit+'-idle');
    });
    return () => { active = false; };
  },[id,suit]);
  if (!id || !armors[id] || suit === 'sylvie') return null;
  return <canvas ref={layer} key={id+suit} aria-hidden="true" width={600} height={512} style={{inset:0,width:'100%'}}/>;
}
