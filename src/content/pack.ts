/** 一包內容：一個地區的劇本，或一個年級的題庫與書庫，或一條長路的路邊故事（docs/packs.md） */
export interface Pack { stories: unknown[]; quests: unknown[]; banks: unknown[]; readings: unknown[]; /** 長路上的路邊故事 */ tales: unknown[]; /** 這個地方的痕跡（docs/traces.md） */ traces: unknown[] }
