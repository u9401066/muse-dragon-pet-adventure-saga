/** 給家長的說明，打開才下載（docs/parents.md） */
import { fetched } from './fetched.tsx';

const Page = fetched(() => import('./Parents.tsx').then((m) => m.Parents), '正在翻到這一頁…');
export const ForParents = ({ onTruth }: { onTruth: () => void }) => <div className="parents"><Page onTruth={onTruth} /></div>;
