/** 一次載入全部內容：單一檔案版、伺服器結算與測試使用 */
import { files as banks } from '../content/banks.ts';
import { files as clues } from '../content/clues/index.ts';
import { files as folk } from '../content/folk/index.ts';
import { files as heard } from '../content/heard/index.ts';
import { files as acts } from '../content/narration/index.ts';
import { files as ponders } from '../content/ponder/index.ts';
import { files as quests } from '../content/quests/index.ts';
import { files as readings } from '../content/readings/index.ts';
import { files as tales } from '../content/roads/index.ts';
import { files as stories } from '../content/story/index.ts';
import { files as traces } from '../content/traces/index.ts';
import * as makers from '../engine/makers-all.ts';
import { plugMakers } from '../engine/makers.ts';
import { addPack } from './content.ts';
import './wild.ts';

plugMakers(makers);
addPack({ stories: [...stories], quests: [...quests], banks: [...banks], readings: [...readings], tales: [...tales], traces: [...traces], folk: [...folk], heard: [...heard], notes: { acts: [...acts], clues: [...clues], ponders: [...ponders] } });
