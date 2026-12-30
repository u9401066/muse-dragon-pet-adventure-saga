// 發行流程與工具檢查也要能找到真正在遊戲裡消費資料的程式。
export const engineering = [
  {
    id: 'layers', name: '模組邊界與遊戲入口',
    role: '分包版、單檔版和 Muse 各有入口。引用圖分辨靜態、動態及純型別，分層檢查追到繪圖共用檔。',
    entries: ['src/ui/main-packs.ts', 'src/ui/main-single.ts', 'src/host/server.ts'],
    checks: ['tests/architecture.smoke.ts', 'tests/precommit.smoke.ts'],
    tools: ['scripts/modules.ts', 'scripts/precommit-test.ts'],
    next: '按場景逐批收斂素材對畫面的引用，先從城鎮繪製和地表取樣交接處著手，保留既有圖檔路徑。',
  },
  {
    id: 'loading', name: '封面、分包與轉場',
    role: '封面、換場與行走共用地景原圖快取，翻開後再接場景，下載中斷由轉場流程處理。',
    entries: ['src/ui/cover.ts', 'src/ui/world/land-images.ts', 'src/ui/packs.ts', 'src/ui/useTravel.ts'],
    checks: ['tests/packs.smoke.ts', 'tests/crossing.smoke.ts', 'tests/play.smoke.ts'],
    tools: ['scripts/weight.ts', 'scripts/play/jank.cjs'],
    next: '實機量測冷開、重入城鎮、斷線重試與翻書取消，保留操作到第一幀可走動的耗時。',
  },
  {
    id: 'release', name: '版本、相容性與出版',
    role: '打包後查首載、內容索引及改動到的測試，出版前對照先前提交的節點順序與存檔相容性。',
    entries: ['src/ui/edition.ts', 'src/save/schema.ts'],
    checks: ['tests/release.smoke.ts', 'tests/doctor.smoke.ts'],
    tools: ['scripts/build-demo.ts', 'scripts/doctor.ts', 'scripts/release-check.ts'],
    next: '出版紀錄要能追到實機、視覺複驗與存檔回退的結果，缺證據時標出尚待驗證的項目。',
  },
] as const;
