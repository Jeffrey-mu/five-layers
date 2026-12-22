/*
 * 《四小节循环》的总谱 —— 声音引擎与界面共用同一份数据。
 * 所有音高使用 MIDI 编号（60 = 中央 C，C4）。
 */

export const BPM_MIN = 76;
export const BPM_MAX = 116;
export const BPM_DEFAULT = 92;

export const STEPS_PER_BAR = 16; // 十六分音符为一格
export const BARS = 4;
export const TOTAL_STEPS = STEPS_PER_BAR * BARS;

export type Chord = {
  /** 和弦标记 */
  name: string;
  /** 组成音的音名，给界面展示用 */
  tones: string[];
  /** 电钢琴声部的 MIDI 音高（从低到高） */
  notes: number[];
  /** 贝斯根音的 MIDI 音高 */
  bass: number;
  /** 贝斯根音的音名 */
  bassName: string;
  /** 人声长音的两个音（低、高） */
  voice: [number, number];
};

/* 下行进行：Fmaj7 → Em7 → Dm9 → Cmaj7，低音线 F–E–D–C */
export const CHORDS: Chord[] = [
  { name: "Fmaj7", tones: ["F", "A", "C", "E"], notes: [53, 57, 60, 64], bass: 41, bassName: "F", voice: [69, 76] },
  { name: "Em7", tones: ["E", "G", "B", "D"], notes: [52, 55, 59, 62], bass: 40, bassName: "E", voice: [67, 74] },
  { name: "Dm9", tones: ["D", "F", "A", "C", "E"], notes: [50, 53, 57, 60, 64], bass: 38, bassName: "D", voice: [69, 76] },
  { name: "Cmaj7", tones: ["C", "E", "G", "B"], notes: [48, 52, 55, 59], bass: 36, bassName: "C", voice: [67, 76] },
];

export type NoteEvent = {
  /** 小节内的十六分音符位置，0–15 */
  step: number;
  midi: number;
  /** 时值，单位是十六分音符 */
  steps: number;
  /** 力度 0–1 */
  vel: number;
};

/* 主旋律：C 大调五声音阶写成的一个四小节动机，第四小节逐级落回 C5 */
export const MELODY: NoteEvent[][] = [
  [
    { step: 0, midi: 76, steps: 3, vel: 0.85 }, // E5
    { step: 3, midi: 79, steps: 3, vel: 0.7 }, // G5
    { step: 6, midi: 81, steps: 4, vel: 0.9 }, // A5
    { step: 10, midi: 79, steps: 2, vel: 0.6 }, // G5
    { step: 12, midi: 76, steps: 4, vel: 0.8 }, // E5
  ],
  [
    { step: 0, midi: 74, steps: 3, vel: 0.8 }, // D5
    { step: 3, midi: 76, steps: 3, vel: 0.7 }, // E5
    { step: 6, midi: 79, steps: 4, vel: 0.9 }, // G5
    { step: 10, midi: 83, steps: 2, vel: 0.68 }, // B5
    { step: 12, midi: 81, steps: 3, vel: 0.75 }, // A5
    { step: 15, midi: 79, steps: 1, vel: 0.5 }, // G5
  ],
  [
    { step: 0, midi: 77, steps: 3, vel: 0.85 }, // F5
    { step: 3, midi: 81, steps: 3, vel: 0.75 }, // A5
    { step: 6, midi: 84, steps: 4, vel: 0.95 }, // C6
    { step: 10, midi: 81, steps: 2, vel: 0.65 }, // A5
    { step: 12, midi: 79, steps: 2, vel: 0.7 }, // G5
    { step: 14, midi: 76, steps: 2, vel: 0.6 }, // E5
  ],
  [
    { step: 0, midi: 76, steps: 4, vel: 0.85 }, // E5
    { step: 4, midi: 79, steps: 2, vel: 0.6 }, // G5
    { step: 6, midi: 81, steps: 2, vel: 0.8 }, // A5
    { step: 8, midi: 79, steps: 2, vel: 0.65 }, // G5
    { step: 10, midi: 76, steps: 2, vel: 0.6 }, // E5
    { step: 12, midi: 74, steps: 2, vel: 0.7 }, // D5
    { step: 14, midi: 72, steps: 2, vel: 0.62 }, // C5
  ],
];

/* 贝斯：每小节五个落点 —— 根音、短促的根音、正拍根音、高八度、五度过门 */
export const BASS_LINE: [step: number, semitoneOffset: number, lengthSteps: number, vel: number][] = [
  [0, 0, 5, 1],
  [6, 0, 2, 0.66],
  [8, 0, 3, 0.88],
  [12, 12, 2, 0.58],
  [14, 7, 2, 0.7],
];
