/*
 * 声音引擎 —— 用 Web Audio API 实时合成《四小节循环》。
 * 没有音频文件：每一次播放，都是浏览器现场把五个声部“演奏”出来。
 *
 * 五个声部与 Layer Stack 的五行一一对应：
 *   0 鼓组 · 1 贝斯 · 2 和声 · 3 旋律 · 4 人声
 */

import {
  BASS_LINE,
  BPM_DEFAULT,
  BPM_MAX,
  BPM_MIN,
  CHORDS,
  MELODY,
  STEPS_PER_BAR,
  TOTAL_STEPS,
} from "./score";

export type EngineState = {
  playing: boolean;
  /** 当前听到的小节；停止时为 -1 */
  bar: number;
  /** 当前听到的十六分音符位置；停止时为 -1 */
  step: number;
  bpm: number;
};

type Listener = (state: EngineState) => void;

const LOOKAHEAD = 0.12; // 秒：提前排程的窗口
const TIMER_MS = 25;
const DUCK = 0.16; // 聚焦某一层时，其余四层的音量
const DELAY_SEND = [0, 0, 0, 0.34, 0.3]; // 送入回声总线的量
const STEM_COUNT = 5;

/* 电平表的换算：让五个声部的表针都在差不多的范围里跳动（鼓组看峰值，持续音看 RMS） */
const RMS_TRIM = [3, 3.2, 3.4, 5, 8];
const PEAK_TRIM = [1.45, 2.2, 2, 3.4, 4.5];

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** MIDI 音高 → 频率（Hz） */
const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

class AudioEngine {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private stems: GainNode[] = [];
  private analysers: AnalyserNode[] = [];
  private delay!: DelayNode;
  private noise!: AudioBuffer;
  private active = new Set<AudioScheduledSourceNode>();

  private timer: number | null = null;
  private stopTimer: number | null = null;
  private raf = 0;
  private nextTime = 0;
  private nextStep = 0;
  private queue: { step: number; time: number }[] = [];
  private heardStep = -1;

  private bpm = BPM_DEFAULT;
  private focus: number | null = 0;
  private focusOn = true;

  private listeners = new Set<Listener>();
  private state: EngineState = { playing: false, bar: -1, step: -1, bpm: BPM_DEFAULT };

  subscribe = (cb: Listener) => {
    this.listeners.add(cb);
    return () => {
      this.listeners.delete(cb);
    };
  };

  getState = () => this.state;

  private setState(patch: Partial<EngineState>) {
    this.state = { ...this.state, ...patch };
    this.listeners.forEach((cb) => cb(this.state));
  }

  /* ------------------------------------------------------------------ */
  /*  音频图                                                             */
  /* ------------------------------------------------------------------ */

  private ensure(): AudioContext {
    if (this.ctx) return this.ctx;
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) throw new Error("Web Audio API is not available in this browser.");
    const ctx = new Ctor();
    this.ctx = ctx;

    // 总线：压缩器 → 输出
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.knee.value = 16;
    comp.ratio.value = 2.6;
    comp.attack.value = 0.005;
    comp.release.value = 0.2;
    comp.connect(ctx.destination);

    // 播放 / 暂停时的总音量（兼作淡入淡出）
    this.master = ctx.createGain();
    this.master.gain.value = 0;
    this.master.connect(comp);

    // 共用的回声总线（附点八分），只给旋律与人声
    this.delay = ctx.createDelay(1);
    this.delay.delayTime.value = this.delayTime();
    const feedback = ctx.createGain();
    feedback.gain.value = 0.3;
    const damp = ctx.createBiquadFilter();
    damp.type = "lowpass";
    damp.frequency.value = 2400;
    this.delay.connect(damp);
    damp.connect(feedback);
    feedback.connect(this.delay);
    const wet = ctx.createGain();
    wet.gain.value = 0.55;
    this.delay.connect(wet);
    wet.connect(this.master);

    // 五个声部：增益（聚焦 / 让位）→ 分析器（电平表）→ 总音量
    for (let i = 0; i < STEM_COUNT; i++) {
      const g = ctx.createGain();
      g.gain.value = 1;
      const a = ctx.createAnalyser();
      a.fftSize = 256;
      g.connect(a);
      a.connect(this.master);
      if (DELAY_SEND[i] > 0) {
        const send = ctx.createGain();
        send.gain.value = DELAY_SEND[i];
        g.connect(send);
        send.connect(this.delay);
      }
      this.stems.push(g);
      this.analysers.push(a);
    }

    // 白噪声（军鼓与踩镲用）
    const len = Math.floor(ctx.sampleRate * 1.2);
    this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

    this.applyMix(true);
    return ctx;
  }

  private delayTime() {
    return (60 / this.bpm) * 0.75;
  }

  private stepDur() {
    return 60 / this.bpm / 4;
  }

  private track(node: AudioScheduledSourceNode) {
    this.active.add(node);
    node.onended = () => {
      this.active.delete(node);
    };
  }

  /* ------------------------------------------------------------------ */
  /*  播放控制                                                           */
  /* ------------------------------------------------------------------ */

  async play() {
    let ctx: AudioContext;
    try {
      ctx = this.ensure();
    } catch (err) {
      console.warn(err);
      return;
    }
    if (this.stopTimer !== null) {
      window.clearTimeout(this.stopTimer);
      this.stopTimer = null;
    }
    if (ctx.state !== "running") {
      try {
        await ctx.resume();
      } catch {
        return;
      }
    }
    if (this.state.playing) return;

    const t = ctx.currentTime;
    this.master.gain.cancelScheduledValues(t);
    this.master.gain.setValueAtTime(0, t);
    this.master.gain.linearRampToValueAtTime(1, t + 0.1);
    this.applyMix(true);
    this.delay.delayTime.setValueAtTime(this.delayTime(), t);

    this.nextStep = 0;
    this.nextTime = t + 0.08;
    this.queue = [];
    this.heardStep = -1;

    if (this.timer !== null) window.clearInterval(this.timer);
    this.timer = window.setInterval(() => this.tick(), TIMER_MS);
    this.tick();
    cancelAnimationFrame(this.raf);
    this.raf = requestAnimationFrame(this.frame);
    this.setState({ playing: true, bar: -1, step: -1 });
  }

  pause() {
    const ctx = this.ctx;
    if (!ctx || !this.state.playing) return;
    const t = ctx.currentTime;

    // 先淡出，再停掉所有还在发声的振荡器并挂起 AudioContext
    const gain = this.master.gain;
    gain.cancelScheduledValues(t);
    gain.setValueAtTime(gain.value, t);
    gain.linearRampToValueAtTime(0, t + 0.1);

    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
    cancelAnimationFrame(this.raf);

    this.stopTimer = window.setTimeout(() => {
      this.stopTimer = null;
      if (this.state.playing) return;
      for (const node of this.active) {
        try {
          node.stop();
        } catch {
          /* 已经停止 */
        }
      }
      this.active.clear();
      this.queue = [];
      if (ctx.state === "running") void ctx.suspend();
    }, 180);

    this.setState({ playing: false, bar: -1, step: -1 });
  }

  setBpm(value: number) {
    const bpm = clamp(Math.round(value), BPM_MIN, BPM_MAX);
    if (bpm === this.bpm) return;
    this.bpm = bpm;
    if (this.ctx) this.delay.delayTime.setTargetAtTime(this.delayTime(), this.ctx.currentTime, 0.08);
    this.setState({ bpm });
  }

  /** 聚焦某一层（index）或取消聚焦（null / focusOn=false） */
  setFocus(index: number | null, focusOn: boolean) {
    this.focus = index;
    this.focusOn = focusOn;
    this.applyMix(false);
  }

  private applyMix(immediate: boolean) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.stems.forEach((g, i) => {
      const target = !this.focusOn || this.focus === null || this.focus === i ? 1 : DUCK;
      g.gain.cancelScheduledValues(t);
      if (immediate) g.gain.setValueAtTime(target, t);
      else g.gain.setTargetAtTime(target, t, 0.07);
    });
  }

  /** 每个声部当前的电平（0–1），给电平表用：同时看 RMS 与峰值 */
  getLevels(out: Float32Array<ArrayBuffer>): number[] {
    const levels: number[] = [];
    for (let i = 0; i < this.analysers.length; i++) {
      if (!this.state.playing) {
        levels.push(0);
        continue;
      }
      this.analysers[i].getFloatTimeDomainData(out);
      let sum = 0;
      let peak = 0;
      for (let n = 0; n < out.length; n++) {
        const v = out[n];
        sum += v * v;
        const a = Math.abs(v);
        if (a > peak) peak = a;
      }
      const rms = Math.sqrt(sum / out.length);
      const mapped = Math.max(rms * RMS_TRIM[i], peak * PEAK_TRIM[i]);
      levels.push(clamp(Math.pow(mapped, 0.65), 0, 1));
    }
    return levels;
  }

  /* ------------------------------------------------------------------ */
  /*  排程与时钟                                                         */
  /* ------------------------------------------------------------------ */

  private tick() {
    const ctx = this.ctx;
    if (!ctx || !this.state.playing) return;
    while (this.nextTime < ctx.currentTime + LOOKAHEAD) {
      this.scheduleStep(this.nextStep, this.nextTime);
      this.queue.push({ step: this.nextStep, time: this.nextTime });
      this.nextTime += this.stepDur();
      this.nextStep = (this.nextStep + 1) % TOTAL_STEPS;
    }
  }

  /** 把“正在听到”的位置从排程队列里换算出来，供界面高亮小节与进度 */
  private frame = () => {
    const ctx = this.ctx;
    if (!ctx || !this.state.playing) return;
    const latency = clamp(ctx.outputLatency || 0.015, 0, 0.12) + 0.01;
    const heardAt = ctx.currentTime - latency;
    let moved = false;
    while (this.queue.length > 0 && this.queue[0].time <= heardAt) {
      const ev = this.queue.shift()!;
      if (ev.step !== this.heardStep) {
        this.heardStep = ev.step;
        moved = true;
      }
    }
    if (moved) {
      this.setState({ bar: Math.floor(this.heardStep / STEPS_PER_BAR), step: this.heardStep });
    }
    this.raf = requestAnimationFrame(this.frame);
  };

  private scheduleStep(step: number, t: number) {
    const bar = Math.floor(step / STEPS_PER_BAR);
    const s = step % STEPS_PER_BAR;
    const sd = this.stepDur();
    const chord = CHORDS[bar];

    /* 0 —— 鼓组 */
    if (s === 0 || s === 10) this.kick(t, s === 0 ? 1 : 0.8);
    if (s === 7 && bar % 2 === 1) this.kick(t, 0.4);
    if (s === 8 && bar % 2 === 1) this.kick(t, 0.6);
    if (s === 4) this.snare(t, 0.8);
    if (s === 12) this.snare(t, 1);
    if (s % 2 === 0) {
      const open = s === 14 && bar % 2 === 1;
      this.hat(t, open ? 0.72 : s % 4 === 2 ? 0.85 : 0.5, open);
    }
    if (bar >= 2 && s % 2 === 1) this.hat(t, 0.24, false); // 后半段加入十六分“沙锤”

    /* 1 —— 贝斯 */
    for (const [at, offset, len, vel] of BASS_LINE) {
      if (at === s) this.bass(t, hz(chord.bass + offset), len * sd, vel);
    }

    /* 2 —— 和声（电钢琴） */
    if (s === 0) this.chords(t, chord.notes, 13 * sd, 1);
    if (s === 10) this.chords(t, chord.notes, 3 * sd, 0.5);

    /* 3 —— 旋律（音乐盒 / 卡林巴） */
    for (const ev of MELODY[bar]) {
      if (ev.step === s) this.lead(t, hz(ev.midi), ev.steps * sd, ev.vel);
    }

    /* 4 —— 人声（共振峰长音） */
    if (s === 0) this.voice(t, chord.voice.map(hz), STEPS_PER_BAR * sd, 1);
  }

  /* ------------------------------------------------------------------ */
  /*  音色                                                               */
  /* ------------------------------------------------------------------ */

  /** 打击类包络：极短起音 + 指数衰减 */
  private pluck(param: AudioParam, t: number, peak: number, attack: number, decay: number) {
    param.cancelScheduledValues(t);
    param.setValueAtTime(0.0001, t);
    param.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t + attack);
    param.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  }

  /** 持续音包络：起音 → 衰减到延音 → 保持 → 释放；返回完全静音的时间 */
  private hold(
    param: AudioParam,
    t: number,
    peak: number,
    a: number,
    d: number,
    sustain: number,
    dur: number,
    r: number,
  ) {
    const atkEnd = t + a;
    const decEnd = atkEnd + d;
    const holdEnd = Math.max(t + dur, decEnd + 0.02);
    const sus = Math.max(peak * sustain, 0.0002);
    param.cancelScheduledValues(t);
    param.setValueAtTime(0.0001, t);
    param.exponentialRampToValueAtTime(Math.max(peak, 0.0002), atkEnd);
    param.exponentialRampToValueAtTime(sus, decEnd);
    param.setValueAtTime(sus, holdEnd);
    param.exponentialRampToValueAtTime(0.0001, holdEnd + r);
    return holdEnd + r;
  }

  private kick(t: number, vel: number) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(155, t);
    osc.frequency.exponentialRampToValueAtTime(46, t + 0.1);
    this.pluck(g.gain, t, 0.82 * vel, 0.004, 0.3);
    osc.connect(g).connect(this.stems[0]);
    osc.start(t);
    osc.stop(t + 0.36);
    this.track(osc);
  }

  private snare(t: number, vel: number) {
    const ctx = this.ctx!;
    const out = this.stems[0];

    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 1100;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 2100;
    bp.Q.value = 0.7;
    const g = ctx.createGain();
    this.pluck(g.gain, t, 0.32 * vel, 0.003, 0.17);
    src.connect(hp).connect(bp).connect(g).connect(out);
    src.start(t, Math.random() * 0.9);
    src.stop(t + 0.24);
    this.track(src);

    // 一点点鼓腔的“身体”
    const body = ctx.createOscillator();
    body.type = "triangle";
    body.frequency.setValueAtTime(210, t);
    body.frequency.exponentialRampToValueAtTime(150, t + 0.08);
    const bg = ctx.createGain();
    this.pluck(bg.gain, t, 0.14 * vel, 0.003, 0.09);
    body.connect(bg).connect(out);
    body.start(t);
    body.stop(t + 0.14);
    this.track(body);
  }

  private hat(t: number, vel: number, open: boolean) {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 7600;
    hp.Q.value = 0.6;
    const g = ctx.createGain();
    this.pluck(g.gain, t, 0.13 * vel, 0.002, open ? 0.24 : 0.035);
    src.connect(hp).connect(g).connect(this.stems[0]);
    src.start(t, Math.random() * 0.9);
    src.stop(t + (open ? 0.32 : 0.08));
    this.track(src);
  }

  private bass(t: number, freq: number, dur: number, vel: number) {
    const ctx = this.ctx!;
    const sine = ctx.createOscillator();
    sine.type = "sine";
    sine.frequency.value = freq;
    const tri = ctx.createOscillator();
    tri.type = "triangle";
    tri.frequency.value = freq;
    const triGain = ctx.createGain();
    triGain.gain.value = 0.5;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 380;
    lp.Q.value = 0.4;
    const g = ctx.createGain();
    const end = this.hold(g.gain, t, 0.27 * vel, 0.012, 0.16, 0.62, dur, 0.09);
    sine.connect(lp);
    tri.connect(triGain).connect(lp);
    lp.connect(g).connect(this.stems[1]);
    sine.start(t);
    tri.start(t);
    sine.stop(end + 0.03);
    tri.stop(end + 0.03);
    this.track(sine);
    this.track(tri);
  }

  private chords(t: number, notes: number[], dur: number, vel: number) {
    const ctx = this.ctx!;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 1700;
    lp.Q.value = 0.5;
    const g = ctx.createGain();
    const end = this.hold(g.gain, t, 0.1 * vel, 0.014, 0.45, 0.42, dur, 0.42);
    lp.connect(g).connect(this.stems[2]);

    for (const midi of notes) {
      const f = hz(midi);
      const a = ctx.createOscillator(); // 基音
      a.type = "sine";
      a.frequency.value = f;
      const b = ctx.createOscillator(); // 轻微失谐的三角波，加一点“琴键”的木头味
      b.type = "triangle";
      b.frequency.value = f;
      b.detune.value = 6;
      const bg = ctx.createGain();
      bg.gain.value = 0.3;
      const c = ctx.createOscillator(); // 八度泛音，像电钢琴的 tine
      c.type = "sine";
      c.frequency.value = f * 2;
      c.detune.value = -4;
      const cg = ctx.createGain();
      cg.gain.value = 0.09;

      a.connect(lp);
      b.connect(bg).connect(lp);
      c.connect(cg).connect(lp);
      for (const o of [a, b, c]) {
        o.start(t);
        o.stop(end + 0.03);
        this.track(o);
      }
    }
  }

  private lead(t: number, freq: number, dur: number, vel: number) {
    const ctx = this.ctx!;
    const a = ctx.createOscillator();
    a.type = "sine";
    a.frequency.value = freq;
    const b = ctx.createOscillator();
    b.type = "triangle";
    b.frequency.value = freq * 2;
    const bg = ctx.createGain();
    bg.gain.value = 0.18;
    const c = ctx.createOscillator();
    c.type = "sine";
    c.frequency.value = freq;
    c.detune.value = 5;
    const cg = ctx.createGain();
    cg.gain.value = 0.4;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 3400;
    const g = ctx.createGain();
    const decay = 0.42 + Math.min(dur, 0.8) * 0.25;
    this.pluck(g.gain, t, 0.24 * vel, 0.006, decay);

    a.connect(lp);
    b.connect(bg).connect(lp);
    c.connect(cg).connect(lp);
    lp.connect(g).connect(this.stems[3]);
    for (const o of [a, b, c]) {
      o.start(t);
      o.stop(t + 0.03 + decay);
      this.track(o);
    }
  }

  /** 共振峰“人声”：锯齿 / 三角波经过三个带通，再叠一点颤音 */
  private voice(t: number, freqs: number[], dur: number, vel: number) {
    const ctx = this.ctx!;
    for (const f of freqs) {
      const saw = ctx.createOscillator();
      saw.type = "sawtooth";
      saw.frequency.value = f;
      saw.detune.value = -5;
      const tri = ctx.createOscillator();
      tri.type = "triangle";
      tri.frequency.value = f;
      tri.detune.value = 6;

      const lfo = ctx.createOscillator();
      lfo.type = "sine";
      lfo.frequency.value = 5 + Math.random() * 0.4;
      const depth = ctx.createGain();
      depth.gain.value = 6; // ±6 音分
      lfo.connect(depth);
      depth.connect(saw.detune);
      depth.connect(tri.detune);

      const f1 = ctx.createBiquadFilter(); // 第一共振峰
      f1.type = "bandpass";
      f1.frequency.value = 720;
      f1.Q.value = 4.5;
      const f2 = ctx.createBiquadFilter(); // 第二共振峰
      f2.type = "bandpass";
      f2.frequency.value = 1180;
      f2.Q.value = 5.5;
      const f3 = ctx.createBiquadFilter(); // 胸腔的低频“厚度”
      f3.type = "lowpass";
      f3.frequency.value = 520;
      f3.Q.value = 0.3;

      const g1 = ctx.createGain();
      g1.gain.value = 1;
      const g2 = ctx.createGain();
      g2.gain.value = 0.6;
      const g3 = ctx.createGain();
      g3.gain.value = 0.45;
      const g = ctx.createGain();
      const end = this.hold(g.gain, t, 0.2 * vel, 0.38, 0.5, 0.82, dur, 0.55);

      saw.connect(f1).connect(g1).connect(g);
      tri.connect(f2).connect(g2).connect(g);
      tri.connect(f3).connect(g3).connect(g);
      g.connect(this.stems[4]);

      for (const o of [saw, tri, lfo]) {
        o.start(t);
        o.stop(end + 0.04);
        this.track(o);
      }
    }
  }
}

export const engine = new AudioEngine();
