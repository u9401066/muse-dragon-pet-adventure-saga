/** 手札小註附的讀圖頁：哪一張小註夾哪一頁。翻開小註才下載（Notes.tsx 的 SlipsOf） */
import { BorderNotes } from './BorderNotes.tsx';
import { Geology } from './Geology.tsx';
import { MountainSlip, TerrainReference } from './MountainSlip.tsx';

export const Slips = ({ id }: { /** 故事代號 */ id: string }) => <>
  {id === 'w5-three-names-one-peak' && <MountainSlip start={1} />}
  {id === 's5-no-stars-no-pay' && <MountainSlip start={2} />}
  <Geology id={id} />
  <BorderNotes id={id} />
  <TerrainReference id={id} />
</>;
