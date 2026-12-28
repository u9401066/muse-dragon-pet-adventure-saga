#!/usr/bin/env bun
/**
 * 提交時的型別檢查：和 tsc --noEmit --incremental 一樣，上次的結果留在 precommit.tsbuildinfo（不進 git，工作樹各有一份）。
 * 只差一點：載入清單（src/content 各夾的 index.ts、banks.ts、knowledge.ts）只把 JSON 當 unknown，那九百多個 JSON 長什麼樣子不影響任何型別，
 * 這裡就不替它們推型別，時間省一半以上。JSON 的格式由 scripts/validate-content.ts 和內容測試檢查；
 * 別的程式直接引用的 JSON（例如 foes.json、maps/millstone.json）照常推。完整的檢查是 bun run typecheck。
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import ts from 'typescript';
import { LIST } from './scope.ts';

const root = resolve(import.meta.dir, '..'), loose = join(import.meta.dir, 'typecheck-json.d.ts'), info = join(root, 'precommit.tsbuildinfo');
/** 新的工作樹還沒有上次的結果：先抄主資料夾那一份，不必從頭全部查。每個檔有沒有變，型別檢查照內容核對，抄到別的版本也不會漏查 */
if (!existsSync(info)) try {
  const main = join(dirname(resolve(root, execFileSync('git', ['rev-parse', '--git-common-dir'], { cwd: root, encoding: 'utf-8' }).trim())), 'precommit.tsbuildinfo'), text = readFileSync(main, 'utf-8');
  JSON.parse(text); // 主資料夾剛好寫到一半，就當作沒有
  writeFileSync(info, text);
} catch { /* 沒有得抄，從頭查 */ }
const config = ts.getParsedCommandLineOfConfigFile(join(root, 'tsconfig.json'), { noEmit: true, incremental: true, tsBuildInfoFile: info }, { ...ts.sys, getCurrentDirectory: () => root, onUnRecoverableConfigFileDiagnostic: (d) => { throw new Error(ts.flattenDiagnosticMessageText(d.messageText, '\n')); } })!;
const host = ts.createIncrementalCompilerHost(config.options);
const cache = ts.createModuleResolutionCache(root, (f) => f, config.options);
host.resolveModuleNameLiterals = (names, from, redirected, options, source) => names.map((name) =>
  name.text.endsWith('.json') && LIST.test(relative(root, from)) && existsSync(join(dirname(from), name.text))
    ? { resolvedModule: { resolvedFileName: loose, extension: ts.Extension.Dts, isExternalLibraryImport: false } }
    : ts.resolveModuleName(name.text, from, options, host, cache, redirected, ts.getModeForUsageLocation(source, name, options)));

const program = ts.createIncrementalProgram({ rootNames: config.fileNames, options: config.options, host });
const first = [...config.errors, ...program.getConfigFileParsingDiagnostics(), ...program.getOptionsDiagnostics(), ...program.getSyntacticDiagnostics(), ...program.getGlobalDiagnostics()];
const found = [...first, ...program.getSemanticDiagnostics()];
found.push(...program.emit().diagnostics);
if (found.length) { console.error(ts.formatDiagnosticsWithColorAndContext(ts.sortAndDeduplicateDiagnostics(found), { getCanonicalFileName: (f) => f, getCurrentDirectory: () => root, getNewLine: () => '\n' })); process.exit(1); }
