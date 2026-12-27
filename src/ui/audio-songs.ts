/**
 * 六首原創循環曲的樂譜（docs/audio.md）。純資料，不碰 Web Audio。
 * 寫法：每小節用 | 分開，「音名:拍數」，r 為休止；和弦每小節一個。
 */
export type Voice = 'lute' | 'harp' | 'organ' | 'flute' | 'drum' | 'strings' | 'reed' | 'brass'
  | 'oboe' | 'clarinet' | 'bassoon' | 'horn' | 'trumpet' | 'trombone' | 'tuba'
  | 'violin' | 'viola' | 'cello' | 'bass' | 'pizz'
  | 'timpani' | 'bassdrum' | 'snare' | 'triangle' | 'cymbal' | 'glockenspiel';
export type SongName = 'road' | 'town' | 'quiet' | 'battle' | 'boss' | 'roadFull';
/** at、len 以拍為單位，從曲首算起；pitch 為 MIDI 音高 */
export interface Note { voice: Voice; at: number; pitch: number; len: number; vol: number }

interface Section {
  chords: string;
  /** 旋律：音色、每小節的音、音量 */
  lines: readonly (readonly [Voice, string, number])[];
  /** 和弦分解：每個字元平分一小節。0–5 為根音、五度、八度、十度、十二度、十五度；鼓用 x（重）與 o（輕） */
  figures: readonly (readonly [Voice, string, number])[];
  /** 風琴長音（根音加五度）的音量 */
  drone: number;
}
export interface Score {
  title: string; bpm: number;
  /** 每小節拍數 */
  beats: number;
  /** 主音（MIDI）；帶音高的音效以它為準，和正在播的曲子同調 */
  tonic: number;
  mode: readonly number[];
  /** 整首的音量 */
  level: number;
  form: readonly string[]; sections: Readonly<Record<string, Section>>;
}

const DORIAN = [0, 2, 3, 5, 7, 9, 10], MIXOLYDIAN = [0, 2, 4, 5, 7, 9, 10], LYDIAN = [0, 2, 4, 6, 7, 9, 11], PHRYGIAN = [0, 1, 3, 5, 7, 8, 10];

export const SCORES: Readonly<Record<SongName, Score>> = {
  /** 書封與大地圖：木笛在豎琴上方緩緩展開 */
  road: {
    title: '王國大道', bpm: 80, beats: 4, tonic: 62, mode: DORIAN, level: 0.62, form: ['A', 'A2', 'B', 'C'],
    sections: {
      A: {
        chords: 'Dm Dm C G Dm F C Dm', drone: 0.3, figures: [['harp', '01234321', 0.42]],
        lines: [['flute', 'A4:3 D5:1 | F5:1.5 E5:.5 D5:2 | E5:2 C5:1 D5:1 | B4:3 r:1 | A4:1 D5:1 F5:1.5 G5:.5 | A5:2 F5:1 C5:1 | E5:1.5 D5:.5 C5:1 E5:1 | D5:3 r:1', 0.6]],
      },
      A2: {
        chords: 'Dm Am C G F C Am Dm', drone: 0.34, figures: [['harp', '02132432', 0.44], ['lute', '0..2..1.', 0.3]],
        lines: [['flute', 'D5:1 F5:1 A5:2 | C6:1.5 B5:.5 A5:1 E5:1 | G5:2 E5:1 C5:1 | D5:3 r:1 | F5:1 A5:1 C6:1.5 A5:.5 | G5:2 E5:1 G5:1 | A5:1 E5:1 C5:1.5 B4:.5 | D5:3 r:1', 0.64]],
      },
      B: {
        chords: 'F C G Dm F G Am Am', drone: 0.26, figures: [['harp', '0.2.3.4.', 0.34]],
        lines: [
          ['lute', 'F4:1 A4:1 C5:2 | G4:1 C5:1 E5:2 | D5:1.5 C5:.5 B4:1 G4:1 | A4:3 r:1 | A4:1 C5:1 F5:1.5 E5:.5 | D5:2 B4:1 D5:1 | E5:1.5 D5:.5 C5:1 A4:1 | E5:3 r:1', 0.62],
          ['flute', 'r:4 | r:4 | r:4 | r:2 D5:1 F5:1 | A5:3 r:1 | B5:3 r:1 | C6:3 r:1 | r:2 A5:1 C6:1', 0.44],
        ],
      },
      C: {
        chords: 'Dm Dm C G F Am C Dm', drone: 0.36, figures: [['harp', '01234342', 0.46], ['lute', '0.1.2.1.', 0.3]],
        lines: [['flute', 'A4:1 D5:1 F5:1 A5:1 | A5:1.5 G5:.5 F5:1 D5:1 | E5:2 G5:1 E5:1 | D5:3 r:1 | C5:1 F5:1 A5:1.5 G5:.5 | E5:2 C5:1 A4:1 | G4:1 C5:1 E5:1.5 C5:.5 | D5:4', 0.62]],
      },
    },
  },
  /** 小鎮：三拍子的魯特琴，像窗邊有人在哼 */
  town: {
    title: '石橋邊的窗', bpm: 98, beats: 3, tonic: 67, mode: MIXOLYDIAN, level: 0.8, form: ['A', 'A2', 'B', 'A', 'C', 'A2'],
    sections: {
      A: {
        chords: 'G G F G C G Dm G', drone: 0, figures: [['harp', '0.2.3.', 0.3]],
        lines: [['lute', 'B4:1 D5:1 G5:1 | D5:1.5 C5:.5 B4:1 | A4:1 C5:1 F5:1 | D5:2 r:1 | E5:1 G5:1 E5:1 | D5:1.5 B4:.5 G4:1 | A4:1 D5:1 F5:1 | G5:2 r:1', 0.62]],
      },
      A2: {
        chords: 'G C F G C G F G', drone: 0.2, figures: [['lute', '023432', 0.36]],
        lines: [['flute', 'D5:1.5 E5:.5 D5:1 | G5:1 E5:1 C5:1 | F5:1.5 E5:.5 C5:1 | D5:2 B4:1 | C5:1 E5:1 G5:1 | G5:1.5 D5:.5 B4:1 | A4:1 C5:1 A4:1 | G4:2 r:1', 0.48]],
      },
      B: {
        chords: 'C C G G Dm F C Dm', drone: 0.24, figures: [['lute', '0.2323', 0.34]],
        lines: [
          ['flute', 'G4:1 C5:1 E5:1 | G5:2 E5:1 | D5:1 G5:1 D5:1 | B4:2 r:1 | A4:1 D5:1 F5:1 | A5:2 F5:1 | E5:1.5 D5:.5 C5:1 | D5:2 r:1', 0.46],
          ['harp', 'r:3 | r:3 | r:3 | r:1 D5:1 G5:1 | r:3 | r:3 | r:3 | r:1 F5:1 A5:1', 0.4],
        ],
      },
      C: {
        chords: 'Em Dm C G F C Dm G', drone: 0.22, figures: [['lute', '012321', 0.36]],
        lines: [['harp', 'E5:1 G5:1 B5:1 | A5:1.5 G5:.5 F5:1 | G5:1 E5:1 C5:1 | D5:2 r:1 | C5:1 F5:1 A5:1 | G5:1.5 F5:.5 E5:1 | F5:1 D5:1 A4:1 | B4:2 r:1', 0.6]],
      },
    },
  },
  /** 閱讀與室內：幾個豎琴單音，大半是留白 */
  quiet: {
    title: '燭下抄本', bpm: 54, beats: 4, tonic: 65, mode: LYDIAN, level: 0.55, form: ['A', 'B', 'A2'],
    sections: {
      A: {
        chords: 'F G Am F F Em G F', drone: 0.3, figures: [],
        lines: [['harp', 'r:1 C5:1 F5:2 | r:2 B4:2 | E5:3 r:1 | r:4 | r:1 A4:1 C5:2 | r:2 G4:2 | D5:3 r:1 | r:2 C5:2', 0.5]],
      },
      B: {
        chords: 'Am Em F G Am C G F', drone: 0.24, figures: [['lute', '0...', 0.26]],
        lines: [['harp', 'A4:1 C5:1 E5:2 | r:2 B4:2 | C5:3 r:1 | r:1 D5:1 G5:2 | E5:3 r:1 | r:2 G4:1 C5:1 | B4:3 r:1 | A4:2 r:2', 0.5]],
      },
      A2: {
        chords: 'F G Em Am G C G F', drone: 0.32, figures: [],
        lines: [['harp', 'r:1 F5:1 C5:2 | r:1 D5:1 B4:2 | G4:3 r:1 | r:2 E5:2 | D5:1 r:1 G5:2 | E5:3 r:1 | r:2 B4:1 D5:1 | C5:3 r:1', 0.46]],
      },
    },
  },
  /** 喚名：三三二的撥弦與手鼓往前推，音量壓低，不蓋過題目 */
  battle: {
    title: '喚名', bpm: 124, beats: 4, tonic: 69, mode: DORIAN, level: 0.62, form: ['A', 'A2', 'B', 'A', 'C', 'A2'],
    sections: {
      A: {
        chords: 'Am Am G Am Am D G Am', drone: 0.2, figures: [['harp', '0.23.23.', 0.36], ['drum', 'x..o..x.', 0.6]],
        lines: [['lute', 'A4:1.5 C5:1.5 E5:1 | E5:1.5 D5:.5 C5:1 A4:1 | B4:1.5 D5:1.5 G5:1 | E5:3 r:1 | A5:1.5 G5:.5 E5:1 C5:1 | D5:1.5 F#5:1.5 A5:1 | G5:1.5 D5:.5 B4:1 D5:1 | A4:3 r:1', 0.62]],
      },
      A2: {
        chords: 'Am C G D Am G Em Am', drone: 0.28, figures: [['lute', '02343234', 0.4], ['drum', 'x..x..xo', 0.6]],
        lines: [['flute', 'E5:2 A5:2 | G5:1.5 E5:.5 C5:1 E5:1 | D5:2 G5:2 | F#5:3 r:1 | A5:1 C6:1 B5:.5 A5:.5 E5:1 | G5:2 D5:1 B4:1 | E5:1.5 G5:1.5 B5:1 | A5:3 r:1', 0.5]],
      },
      B: {
        chords: 'C G D Am C G Em Em', drone: 0.32, figures: [['lute', '0..2..1.', 0.4], ['drum', 'x...o...', 0.5]],
        lines: [['harp', 'C5:1 E5:1 G5:2 | B4:1 D5:1 G5:2 | F#5:1.5 E5:.5 D5:1 A4:1 | C5:2 E5:2 | G5:1 E5:1 C5:1 E5:1 | D5:1 B4:1 G4:1 B4:1 | E5:1.5 G5:1.5 E5:1 | B4:3 r:1', 0.62]],
      },
      C: {
        chords: 'D D Am Am D C G Em', drone: 0.3, figures: [['lute', '02343432', 0.42], ['drum', 'x..x.ox.', 0.62]],
        lines: [
          ['flute', 'F#5:1.5 A5:1.5 F#5:1 | D5:3 r:1 | E5:1.5 A5:1.5 E5:1 | C5:3 r:1 | A5:1 F#5:1 D5:1 F#5:1 | G5:1 E5:1 C5:1 E5:1 | D5:1.5 G5:1.5 D5:1 | E5:2 B4:2', 0.48],
          ['harp', 'D5:1.5 F#5:1.5 D5:1 | A4:1 D5:1 F#5:1 A5:1 | C5:1.5 E5:1.5 C5:1 | A4:1 C5:1 E5:1 A5:1 | F#5:1 D5:1 A4:1 D5:1 | E5:1 C5:1 G4:1 C5:1 | B4:1.5 D5:1.5 B4:1 | G4:2 G4:2', 0.42],
        ],
      },
    },
  },
  /** 霧將軍：弗里吉亞的半音壓迫，手鼓更密，給名字最長的那些對手 */
  boss: {
    title: '霧將軍', bpm: 132, beats: 4, tonic: 64, mode: PHRYGIAN, level: 0.66, form: ['A', 'A2', 'B', 'A', 'C', 'A2'],
    sections: {
      A: {
        chords: 'Em Em F Em Em G F Em', drone: 0.25, figures: [['lute', '0.23.23.', 0.4], ['drum', 'x..o..x.', 0.65]],
        lines: [['lute', 'E5:1.5 G5:1.5 E5:1 | B4:1.5 D5:.5 E5:1 G5:1 | F5:1.5 A5:1.5 F5:1 | E5:3 r:1 | G5:1.5 F5:.5 E5:1 D5:1 | D5:1.5 G5:1.5 B4:1 | A5:1.5 G5:.5 F5:1 D5:1 | E5:3 r:1', 0.62]],
      },
      A2: {
        chords: 'Em C G Am Em F G Em', drone: 0.3, figures: [['lute', '02343234', 0.42], ['drum', 'x..x..xo', 0.65]],
        lines: [['flute', 'E5:2 B5:2 | C6:1.5 B5:.5 G5:1 E5:1 | D5:2 G5:2 | A5:3 r:1 | B5:1 G5:1 F5:.5 E5:.5 D5:1 | A5:2 F5:1 C5:1 | B5:1.5 G5:1.5 D5:1 | E5:3 r:1', 0.5]],
      },
      B: {
        chords: 'C G Am Em F G Am Am', drone: 0.32, figures: [['lute', '0..2..1.', 0.42], ['drum', 'x...o...', 0.55]],
        lines: [['harp', 'C5:1 E5:1 G5:2 | B4:1 D5:1 G5:2 | A5:1.5 G5:.5 E5:1 C5:1 | B4:2 E5:2 | F5:1 A5:1 C6:1 A5:1 | G5:1 D5:1 B4:1 D5:1 | E5:1.5 A5:1.5 E5:1 | A4:3 r:1', 0.62]],
      },
      C: {
        chords: 'F F Em Em G Am F Em', drone: 0.3, figures: [['lute', '02343432', 0.44], ['drum', 'x..x.ox.', 0.68]],
        lines: [
          ['flute', 'A5:1.5 C6:1.5 A5:1 | F5:3 r:1 | G5:1.5 B5:1.5 G5:1 | E5:3 r:1 | D5:1.5 G5:1.5 D5:1 | E5:1.5 A5:1.5 E5:1 | C6:1.5 A5:.5 F5:1 D5:1 | E5:2 B4:2', 0.48],
          ['harp', 'F5:1.5 A5:1.5 F5:1 | C5:1 F5:1 A5:1 C6:1 | E5:1.5 G5:1.5 E5:1 | B4:1 E5:1 G5:1 B5:1 | B4:1.5 D5:1.5 B4:1 | C5:1.5 E5:1.5 C5:1 | A4:1.5 C5:1.5 A4:1 | B4:2 B4:2', 0.42],
        ],
      },
    },
  },
  /**
   * 王國大道・全譜管弦版：旋律骨架與和弦同 road，每聲部獨立寫譜。
   * A 輕配器（木管交接對答＋弦樂撥奏），A2 全奏（弦樂主奏、木管副旋律、銅管高點），
   * B 退回室內、C 再全奏收束。strings 兼小提琴／中提琴／大提琴（以音高分部），
   * reed 兼雙簧管／單簧管，brass 兼圓號／小號，drum 為定音鼓。
   */
  roadFull: {
    title: '王國大道・全譜', bpm: 80, beats: 4, tonic: 62, mode: DORIAN, level: 0.6, form: ['A', 'A2', 'B', 'C'],
    sections: {
      A: {
        chords: 'Dm Dm C G Dm F C Dm', drone: 0.18,
        figures: [['strings', '0.2.3...', 0.3], ['harp', '0.2.3.2.', 0.32]],
        lines: [
          ['flute', 'A4:3 D5:1 | F5:1.5 E5:.5 D5:2 | r:4 | r:3 D5:1 | r:4 | r:4 | E5:1.5 D5:.5 C5:1 E5:1 | D5:3 r:1', 0.58],
          ['reed', 'r:4 | r:4 | E5:2 C5:1 D5:1 | B4:3 r:1 | A4:1 D5:1 F5:1.5 G5:.5 | A5:2 F5:1 C5:1 | C5:1.5 B4:.5 A4:1 C5:1 | F5:3 r:1', 0.5],
          ['strings', 'r:1 F4:1 r:1 A4:1 | r:1 F4:1 r:1 D4:1 | r:1 E4:1 r:1 G4:1 | r:1 B4:1 r:1 D4:1 | r:1 F4:1 r:1 A4:1 | r:1 A4:1 r:1 C5:1 | r:1 E4:1 r:1 G4:1 | r:1 F4:1 r:1 D4:1', 0.34],
          ['strings', 'D3:1 A2:1 D3:1 F3:1 | D3:1 A2:1 D3:1 F3:1 | C3:1 G2:1 C3:1 C3:1 | G2:1 D3:1 G2:1 D3:1 | D3:1 A2:1 D3:1 F3:1 | F3:1 C3:1 F3:1 A2:1 | C3:1 G2:1 C3:1 C3:1 | D3:2 A2:1 D3:1', 0.42],
          ['brass', 'r:4 | r:4 | r:4 | D4:4 | r:4 | r:4 | r:4 | A3:4', 0.3],
          ['drum', 'r:4 | r:4 | r:4 | r:4 | r:4 | r:4 | r:4 | r:3 D3:.5 D3:.5', 0.5],
        ],
      },
      A2: {
        chords: 'Dm Am C G F C Am Dm', drone: 0.2,
        figures: [['strings', '23232323', 0.26], ['harp', '0123432101234321', 0.3], ['drum', 'x..o.x.o', 0.5]],
        lines: [
          ['strings', 'D5:1 F5:1 A5:2 | C6:1.5 B5:.5 A5:1 E5:1 | G5:2 E5:1 C5:1 | D5:3 r:1 | F5:1 A5:1 C6:1.5 A5:.5 | G5:2 E5:1 G5:1 | A5:1 E5:1 C5:1.5 B4:.5 | D5:3 r:1', 0.56],
          ['flute', 'r:4 | r:2 A5:2 | G5:2 r:2 | r:4 | C6:1.5 r:2.5 | r:4 | r:4 | D5:3 r:1', 0.4],
          ['reed', 'r:4 | r:4 | r:4 | D5:1 B4:1 G4:2 | r:4 | r:4 | r:4 | A4:1 F4:1 D4:2', 0.42],
          ['strings', 'D3:2 A2:1 C3:1 | A2:2 C3:1 G2:1 | C3:2 G2:1 D3:1 | G2:2 D3:1 F3:1 | F3:2 C3:1 C3:1 | C3:2 G2:1 D3:1 | A2:2 C3:1 C3:1 | D3:4', 0.44],
          ['brass', 'A3:4 | A3:4 | G3:4 | D4:4 | F3:4 | G3:4 | A3:4 | A3:4', 0.28],
          ['brass', 'r:4 | r:4 | r:4 | r:4 | C6:1.5 r:2.5 | r:4 | r:4 | D5:2 r:2', 0.36],
        ],
      },
      B: {
        chords: 'F C G Dm F G Am Am', drone: 0.16,
        figures: [['strings', '0.2.3...', 0.28], ['harp', '0.2.3.4.', 0.3], ['drum', 'x...o...', 0.4]],
        lines: [
          ['lute', 'F4:1 A4:1 C5:2 | G4:1 C5:1 E5:2 | D5:1.5 C5:.5 B4:1 G4:1 | A4:3 r:1 | A4:1 C5:1 F5:1.5 E5:.5 | D5:2 B4:1 D5:1 | E5:1.5 D5:.5 C5:1 A4:1 | E5:3 r:1', 0.55],
          ['flute', 'r:4 | r:4 | r:4 | r:2 D5:1 F5:1 | A5:3 r:1 | B5:3 r:1 | C6:3 r:1 | r:2 A5:1 C6:1', 0.4],
          ['strings', 'F4:4 | E4:4 | D4:4 | F4:4 | A4:4 | B4:4 | C5:4 | E5:4', 0.3],
          ['reed', 'r:4 | r:4 | r:4 | A4:2 F4:2 | r:4 | r:4 | r:4 | C5:2 E5:2', 0.4],
          ['strings', 'F3:1 C3:1 F3:1 A2:1 | C3:1 G2:1 C3:1 C3:1 | G2:1 D3:1 G2:1 D3:1 | D3:1 A2:1 D3:1 F3:1 | F3:1 C3:1 F3:1 A2:1 | G2:1 D3:1 G2:1 D3:1 | A2:1 C3:1 A2:1 C3:1 | A2:2 C3:1 A2:1', 0.4],
          ['brass', 'C4:4 | G3:4 | D4:4 | A3:4 | C4:4 | D4:4 | A3:4 | A3:4', 0.26],
        ],
      },
      C: {
        chords: 'Dm Dm C G F Am C Dm', drone: 0.22,
        figures: [['strings', '23232323', 0.26], ['harp', '0123432101234321', 0.3], ['drum', 'x..o.x.o', 0.46]],
        lines: [
          ['strings', 'A4:1 D5:1 F5:1 A5:1 | A5:1.5 G5:.5 F5:1 D5:1 | E5:2 G5:1 E5:1 | D5:3 r:1 | C5:1 F5:1 A5:1.5 G5:.5 | E5:2 C5:1 A4:1 | G4:1 C5:1 E5:1.5 C5:.5 | D5:4', 0.56],
          ['reed', 'r:4 | r:4 | r:4 | D4:2 B3:2 | r:4 | r:4 | r:4 | F4:2 A4:2', 0.42],
          ['strings', 'D3:2 A2:1 C3:1 | D3:2 A2:1 C3:1 | C3:2 G2:1 D3:1 | G2:2 D3:1 F3:1 | F3:2 C3:1 C3:1 | A2:2 C3:1 C3:1 | C3:2 G2:1 D3:1 | D3:4', 0.44],
          ['brass', 'A3:4 | A3:4 | G3:4 | D4:4 | F3:4 | A3:4 | G3:4 | A3:4', 0.28],
          ['brass', 'r:4 | r:4 | r:4 | D5:2 r:2 | r:4 | r:4 | r:4 | D5:4', 0.34],
        ],
      },
    },
  },
};

const STEP: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** 「F#5」→ 78 */
export const pitchOf = (name: string): number => STEP[name[0]!]! + (name[1] === '#' ? 1 : 0) + 12 * (Number(name.at(-1)) + 1);
/** 一行旋律 → 每小節的 [音名, 拍數] */
export const barsOf = (line: string): [string, number][][] =>
  line.split('|').map((bar) => bar.trim().split(/\s+/).map((n) => { const [p, l] = n.split(':'); return [p!, Number(l)]; }));
/** 和弦 → 開離排列：根音、五度、八度、十度、十二度、十五度。根音落在 G2–F#3 */
export function spread(chord: string): number[] {
  const minor = chord.endsWith('m'), low = pitchOf(`${minor ? chord.slice(0, -1) : chord}2`), root = low < 43 ? low + 12 : low;
  return [0, 7, 12, minor ? 15 : 16, 19, 24].map((i) => root + i);
}

export const songBeats = (s: Score): number => s.form.reduce((n, f) => n + s.sections[f]!.chords.split(' ').length, 0) * s.beats;

/** 樂譜 → 依時間排好的音符 */
export function compile(s: Score): Note[] {
  const notes: Note[] = [];
  let start = 0;
  for (const key of s.form) {
    const { chords, lines, figures, drone } = s.sections[key]!, list = chords.split(' ');
    for (const [voice, line, vol] of lines) barsOf(line).forEach((bar, b) => {
      let at = start + b * s.beats;
      for (const [name, len] of bar) { if (name !== 'r') notes.push({ voice, at, pitch: pitchOf(name), len, vol }); at += len; }
    });
    list.forEach((chord, b) => {
      const at = start + b * s.beats, tones = spread(chord);
      for (const [voice, figure, vol] of figures) [...figure].forEach((c, i) => {
        if (c === '.') return;
        const step = s.beats / figure.length, loud = i === 0 ? 1 : 0.8;
        notes.push(voice === 'drum' ? { voice, at: at + i * step, pitch: 0, len: step, vol: vol * (c === 'x' ? 1 : 0.5) }
          : { voice, at: at + i * step, pitch: tones[Number(c)]!, len: Math.min(2, figure.length - i) * step, vol: vol * loud }); // 不跨到下一個和弦
      });
      if (drone) for (const i of [0, 1]) notes.push({ voice: 'organ', at, pitch: tones[i]!, len: s.beats, vol: drone * (i ? 0.7 : 1) });
    });
    start += list.length * s.beats;
  }
  return notes.sort((a, b) => a.at - b.at);
}
