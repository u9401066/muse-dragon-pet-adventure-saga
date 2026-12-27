/** 書庫：手札裡同時夾著幾張沒讀過的文字，讀完一張才翻出下一張（docs/reading.md） */
export const FRESH = 3;

interface Shelved { readingId: string; grade: number; questions: readonly { id: string }[] }
interface Read { seen: Readonly<Record<string, number>>; wrongBook: readonly string[] }

/** 每一題都作答過就算讀完，答錯的會留在錯題裡 */
export const finished = (r: Shelved, p: Read): boolean => r.questions.every((q) => p.seen[q.id] !== undefined || p.wrongBook.includes(q.id));

/** 先給自己程度的，讀完了再給最接近的；同樣接近時先給比較簡單的 */
export function shelf<T extends Shelved>(all: readonly T[], grade: number, p: Read): { fresh: T[]; read: T[] } {
  const order = [...all].sort((a, b) => Math.abs(a.grade - grade) - Math.abs(b.grade - grade) || a.grade - b.grade || a.readingId.localeCompare(b.readingId));
  return { fresh: order.filter((r) => !finished(r, p)).slice(0, FRESH), read: order.filter((r) => finished(r, p)) };
}

/** 到過海民會來的地方，才撿得到寫著海語的紙頁。三年級冬天去三燈港，五年級冬天去雷痕崖 */
const SEA_PLACES = ['three-lamps-harbor', 'lamp-harbor-quay', 'lamp-harbor-hill', 'thunder-cliff', 'turnback-reef'] as const;
export const seaOpen = (p: { explored: Readonly<Record<string, unknown>> }): boolean => SEA_PLACES.some((z) => p.explored[z] !== undefined);
