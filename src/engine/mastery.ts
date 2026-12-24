/**
 * 學科熟練度與雙成長線換算（草稿版，依 SPEC §2.6）
 *
 * 課業線（主線）：答題 → 熟練度 → 幼龍進化/龍息，無每日封頂。
 * 工作線（加成）：主人工作事件 → 希爾薇 knightXp，每日封頂 60，
 * 不可替代答題、不可推幼龍進化/解鎖地圖。
 */
import type { Subject, SubjectProgress } from '../save/types.ts';
import type { Difficulty } from './battle.ts';

/** 熟練度增減（SPEC §2.6）：答對 +難度值、答錯 −0.5、完成單元 +5、Boss +10、錯題重練答對 +1 */
export const MASTERY_DELTA = {
  correct: (difficulty: Difficulty) => difficulty,
  wrong: -0.5,
  unitDone: 5,
  boss: 10,
  wrongBookRetryCorrect: 1,
} as const;

export function applyAnswer(
  progress: SubjectProgress,
  correct: boolean,
  difficulty: Difficulty,
  opts: { wrongBookRetry?: boolean } = {},
): SubjectProgress {
  const delta = correct
    ? opts.wrongBookRetry
      ? MASTERY_DELTA.wrongBookRetryCorrect
      : MASTERY_DELTA.correct(difficulty)
    : MASTERY_DELTA.wrong;
  return {
    ...progress,
    answered: progress.answered + 1,
    correct: progress.correct + (correct ? 1 : 0),
    mastery: Math.max(0, Math.min(100, progress.mastery + delta)),
  };
}

export function applyUnitDone(progress: SubjectProgress, unitId: string): SubjectProgress {
  if (progress.unitsDone.includes(unitId)) return progress;
  return {
    ...progress,
    unitsDone: [...progress.unitsDone, unitId],
    mastery: Math.min(100, progress.mastery + MASTERY_DELTA.unitDone),
  };
}

export function accuracy(progress: SubjectProgress): number {
  return progress.answered === 0 ? 0 : progress.correct / progress.answered;
}

/** 工作事件換算（SPEC §2.6）：email +10、決議 +15、任務 +10–30、急報 +5 */
export const WORK_XP = {
  emailHandled: 10,
  councilDecision: 15,
  taskDone: 20, // 依任務大小 10–30，server 端判定
  urgentReport: 5,
} as const;

export type WorkEvent = keyof typeof WORK_XP;

export const WORK_XP_DAILY_CAP = 60;

/**
 * 計算今日工作 XP 入帳量（Asia/Taipei 日期界、伺服器計數）。
 * 超額不累積；回傳實際入帳與是否已封頂。
 */
export function workXpGain(events: WorkEvent[], alreadyToday: number): { gained: number; capped: boolean } {
  const raw = events.reduce((sum, e) => sum + WORK_XP[e], 0);
  const room = Math.max(0, WORK_XP_DAILY_CAP - alreadyToday);
  const gained = Math.min(raw, room);
  return { gained, capped: gained < raw };
}

/** 訪客友誼火花每日封頂（SPEC §2.5：全訪客合計 50） */
export const SPARK_DAILY_CAP = 50;
export const SPARK_PER_VISITOR_CAP = 20;

/** 家長報告摘要（SPEC §2.6）：八科熟練度，不排名 */
export function masteryReport(
  subjects: Record<Subject, SubjectProgress>,
): { subject: Subject; mastery: number; accuracy: number; answered: number }[] {
  return (Object.entries(subjects) as [Subject, SubjectProgress][]).map(([subject, p]) => ({
    subject,
    mastery: p.mastery,
    accuracy: accuracy(p),
    answered: p.answered,
  }));
}
