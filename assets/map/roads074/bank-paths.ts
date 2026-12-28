import {windBank} from '../../../src/engine/landform/wind-bank.ts';
import type { Pt } from '../../../src/engine/realm.ts';

// 從大道步行至觀察點。最後一點在原有障礙物內，只用來檢查斷路，不能走入。
export const bankPaths:Record<string,Pt[]>={
    'bank-ink-scar':[[458,510],[456,438],[453,439],[448,450],[442,451],[440.2,451]],
    'bank-saddle-break':[[648,450],[653,539],[655.2,539.3]],
    'bank-wind-cart':[...windBank,[674.4,698.3]],
  };
