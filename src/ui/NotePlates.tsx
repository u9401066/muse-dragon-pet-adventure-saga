import { BorderNotes } from './BorderNotes.tsx';
import { Geology } from './Geology.tsx';
import { MountainSlip, TerrainReference } from './MountainSlip.tsx';

/** 讀到小註時再取圖說程式，真正的圖仍等各頁展開才下載。 */
export default function NotePlates({id}:{id:string}) {
  return <>
    {id === 'w5-three-names-one-peak' && <MountainSlip start={1} />}
    {id === 's5-no-stars-no-pay' && <MountainSlip start={2} />}
    <Geology id={id} />
    <BorderNotes id={id} />
    <TerrainReference id={id} />
  </>;
}
