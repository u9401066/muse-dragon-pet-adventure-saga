#!/usr/bin/env bun
/**
 * 幼龍 daemon CLI（草稿版，TS 移植自 pet-bot/pet.py，SPEC §8）
 *
 * 用法：bun run daemon/pet.ts [status|tick [hours]|feed|play|name <名字>|daemon [秒]]
 * 狀態存 daemon/state.json（本地原型；正式版走 host DB + 排程 tickDragon）。
 * 注意：Muse 環境無長駐 server，daemon 模式僅供本地開發，
 * 線上以每 30 分鐘排程 action 結算（AGENTS.md 執行環境限制）。
 */
import { existsSync, readFileSync, writeFileSync, appendFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { applyInteraction, clampNeeds, tickDragon } from '../src/engine/dragon.ts';
import type { DragonNeeds } from '../src/save/types.ts';

const BASE = dirname(fileURLToPath(import.meta.url));
const STATE = join(BASE, 'state.json');
const LOG = join(BASE, 'pet.log');

interface PetState extends DragonNeeds {
  name: string;
  born: string | null;
  lastTick: string | null;
  lastAction: string;
  actionCount: number;
}

const DEFAULT: PetState = {
  name: '小傢伙',
  born: null,
  hunger: 80,
  energy: 80,
  mood: 70,
  bond: 10,
  lastTick: null,
  lastAction: '剛醒來，眨了眨眼',
  actionCount: 0,
};

function load(): PetState {
  if (existsSync(STATE)) {
    return { ...DEFAULT, ...(JSON.parse(readFileSync(STATE, 'utf-8')) as Partial<PetState>) };
  }
  return { ...DEFAULT, born: new Date().toISOString() };
}

function save(s: PetState): void {
  writeFileSync(STATE, JSON.stringify(s, null, 2) + '\n', 'utf-8');
}

function status(s: PetState): string {
  return `${s.name} 飽食 ${s.hunger}｜精力 ${s.energy}｜心情 ${s.mood}｜親密度 ${s.bond}｜剛才：${s.lastAction}`;
}

function tick(s: PetState, hours = 1): PetState {
  const result = tickDragon(s, hours);
  const next: PetState = {
    ...s,
    ...result.needs,
    lastAction: result.line,
    actionCount: s.actionCount + 1,
    lastTick: new Date().toISOString(),
  };
  save(next);
  appendFileSync(
    LOG,
    `${next.lastTick} [${result.behavior}] ${result.line} | 飽食${next.hunger} 精力${next.energy} 心情${next.mood} 親密${next.bond}\n`,
    'utf-8',
  );
  console.log(`[${result.behavior}] ${result.line}\n${status(next)}`);
  return next;
}

const cmd = process.argv[2] ?? 'status';
let state = load();

switch (cmd) {
  case 'daemon': {
    const interval = Number(process.argv[3] ?? 1800);
    console.log(`幼龍 daemon 啟動，每 ${interval} 秒一次反射（本地原型）`);
    state = tick(state, interval / 3600);
    setInterval(() => {
      state = tick(state, interval / 3600);
    }, interval * 1000);
    break;
  }
  case 'tick':
    tick(state, Number(process.argv[3] ?? 1));
    break;
  case 'feed':
  case 'play': {
    const needs = clampNeeds(applyInteraction(state, cmd));
    state = {
      ...state,
      ...needs,
      lastAction: cmd === 'feed' ? '開心地吃完了，還舔了舔碗' : '玩得滿地打滾，翅膀拍個不停',
    };
    save(state);
    console.log(status(state));
    break;
  }
  case 'name': {
    const name = process.argv[3];
    if (!name) {
      console.error('用法：bun run daemon/pet.ts name <名字>');
      process.exit(1);
    }
    state = { ...state, name };
    save(state);
    console.log(status(state));
    break;
  }
  case 'status':
    console.log(status(state));
    break;
  default:
    console.error(`未知指令 ${cmd}，可用：status|tick|feed|play|name|daemon`);
    process.exit(1);
}
