import type { LayerIcon } from "../components/ui/layer-stack";

export type Layer = {
  id: "groove" | "bass" | "chords" | "melody" | "voice";
  /** Layer Stack 列表里的短标签，如 “鼓组 · 节拍” */
  title: string;
  /** 列表右侧的小字提示 */
  hint: string;
  icon: LayerIcon;
  /** 电平表里的两字简称 */
  short: string;
  /** 英文名 */
  en: string;
  /** 一句话角色 */
  tagline: string;
  /** 正文 */
  body: string;
  duties: [string, string, string];
  /** 在频谱上的大致领地（Hz） */
  freq: [number, number];
  freqLabel: string;
  /** 在纸面配色里的颜色变量 */
  colorVar: string;
};

/* 顺序与 Layer Stack 一致：最上面一层排在最前，也与声音引擎的声部编号一致 */
export const layers: Layer[] = [
  {
    id: "groove",
    title: "鼓组 · 节拍",
    hint: "Groove",
    icon: "pulse",
    short: "鼓组",
    en: "Groove",
    tagline: "地基 —— 让身体先于大脑作出反应。",
    body: "底鼓落在每一小节最稳的位置，军鼓在第二、第四拍回答它。你还没听清歌词，脚尖已经先动了：这就是鼓组的工作。",
    duties: [
      "底鼓与军鼓搭起四拍循环的骨架",
      "踩镲用细碎的十六分音符填满缝隙",
      "隔一小节加一次过门，避免机械重复",
    ],
    freq: [45, 16000],
    freqLabel: "45 Hz – 16 kHz",
    colorVar: "--c-groove",
  },
  {
    id: "bass",
    title: "贝斯 · 低音",
    hint: "Low-end",
    icon: "database",
    short: "贝斯",
    en: "Bass",
    tagline: "承重墙 —— 把节奏翻译成音高。",
    body: "贝斯和底鼓锁在同一条时间线上，用根音告诉耳朵：现在是哪一小节。它很少站在聚光灯下，却悄悄决定了整首歌是轻还是重。",
    duties: [
      "跟着底鼓落点，每小节先给出根音",
      "用高八度与五度过门，把低音线推向前",
      "音色以正弦波为底，干净、不抢中频",
    ],
    freq: [40, 250],
    freqLabel: "40 Hz – 250 Hz",
    colorVar: "--c-bass",
  },
  {
    id: "chords",
    title: "和声 · 铺底",
    hint: "Harmony",
    icon: "plug",
    short: "和声",
    en: "Chords",
    tagline: "房间 —— 决定这首歌是什么颜色。",
    body: "四个小节，四个和弦：Fmaj7、Em7、Dm9、Cmaj7。它们像四面墙，把一个抽象的调性围成可以走进去的空间。流行歌里几乎所有“高级感”，都来自和声的排列方式。",
    duties: [
      "每小节开头轻轻放下一个七和弦或九和弦",
      "在中频区铺开，把低频让给贝斯与底鼓",
      "声部靠得很近，像一台旧电钢琴在呼吸",
    ],
    freq: [150, 4000],
    freqLabel: "150 Hz – 4 kHz",
    colorVar: "--c-chords",
  },
  {
    id: "melody",
    title: "旋律 · 亮点",
    hint: "Melody",
    icon: "bolt",
    short: "旋律",
    en: "Melody",
    tagline: "窗户 —— 让耳朵有地方停靠。",
    body: "旋律不抢戏，它只做两件事：重复一个让人记住的动机，然后在第四小节把它轻轻放下。好的旋律像窗边的光，你未必盯着看，但少了它就少了方向。",
    duties: [
      "用五声音阶写成，最高只到 C6，不刺耳",
      "每小节一个短句，句尾留出呼吸",
      "带一点延迟回声，像挂在房间里的风铃",
    ],
    freq: [600, 9000],
    freqLabel: "600 Hz – 9 kHz",
    colorVar: "--c-melody",
  },
  {
    id: "voice",
    title: "人声 · 温度",
    hint: "Voice",
    icon: "spark",
    short: "人声",
    en: "Voice",
    tagline: "灯光 —— 让一栋房子变成家。",
    body: "这里没有歌词，只有一段带共振峰的长音：第一小节 A–E，第二小节 G–D，第三小节回到 A–E，最后一小节停在 G–E。它说话很慢，却让其他四层一下子有了表情。",
    duties: [
      "长音铺在每小节上方，起音柔和",
      "两个共振峰让它听起来像“啊”而不是合成器",
      "加一点颤音与回声，留出人的呼吸感",
    ],
    freq: [250, 5000],
    freqLabel: "250 Hz – 5 kHz",
    colorVar: "--c-voice",
  },
];

/* 频谱图与练习里用到的简短标签，避免每次都 split */
export const layerItems = layers.map(({ title, hint, icon }) => ({ title, hint, icon }));
