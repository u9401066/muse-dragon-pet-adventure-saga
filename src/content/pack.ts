/** 一包內容：一個地區的劇本，或一個年級的題庫與書庫；聽過的海語跟著它的劇本，或一條長路的路邊故事（docs/packs.md） */
export interface Pack { stories: unknown[]; quests: unknown[]; banks: unknown[]; readings: unknown[]; /** 長路上的路邊故事 */ tales: unknown[]; /** 這個地方的痕跡（docs/traces.md） */ traces: unknown[]; /** 認得你的人、順手幫忙、雙語牌子（docs/folk.md） */ folk: unknown[]; /** 聽過的海語：挑過的英文句子，跟著年級走 */ heard: unknown[] }
