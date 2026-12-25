/** 想法的腳印：走完故事以後，把「看見、猜想、可是、所以」照順序擺出來（docs/first-principles.md） */
import type { Thought as Steps } from '../content/schema.ts';

const STEPS = [['saw', '看見'], ['guessed', '先猜'], ['but', '可是'], ['so', '原來']] as const;
export const Thought = ({ of }: { of: Steps }) => <dl className="thought" aria-label="這件事是怎麼想出來的">{STEPS.map(([k, name]) => <div key={k}><dt>{name}</dt><dd>{of[k]}</dd></div>)}</dl>;
