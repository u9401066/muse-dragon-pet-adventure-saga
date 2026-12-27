/** 給家長的說明，打開才下載（docs/parents.md） */
import { lazy, Suspense } from 'react';
import { again } from '../../assets/runtime/steady.ts';

const Page = lazy(() => again(() => import('./Parents.tsx')).then((m) => ({ default: m.Parents })));
export const ForParents = () => <div className="parents"><Suspense fallback={<p className="soft">正在翻到這一頁…</p>}><Page /></Suspense></div>;
