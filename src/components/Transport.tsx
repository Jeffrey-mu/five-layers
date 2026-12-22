import { useEffect, useRef } from "react";
import type { CSSProperties } from "react";
import { engine } from "../audio/engine";
import { BPM_MAX, BPM_MIN } from "../audio/score";
import { layers } from "../data/layers";
import { IconPause, IconPlay } from "./Icons";

type TransportProps = {
  playing: boolean;
  bar: number;
  bpm: number;
  selected: number;
  focusOn: boolean;
  onTogglePlay: () => void;
  onToggleFocus: () => void;
  onBpm: (bpm: number) => void;
};

const BARS = [0, 1, 2, 3];

export function Transport({ playing, bar, bpm, selected, focusOn, onTogglePlay, onToggleFocus, onBpm }: TransportProps) {
  const fills = useRef<(HTMLSpanElement | null)[]>([]);
  const buffer = useRef<Float32Array<ArrayBuffer>>(new Float32Array(128));
  const shown = useRef<number[]>([0, 0, 0, 0, 0]);

  // 用电平表直接改 DOM 的 transform，避免 60fps 触发 React 重渲染。
  // 起音立刻跟上，回落稍慢一点，看起来像真正的 VU 表。
  useEffect(() => {
    const reset = () => {
      shown.current = shown.current.map(() => 0);
      for (const el of fills.current) if (el) el.style.transform = "scaleX(0)";
    };
    if (!playing) {
      reset();
      return;
    }
    let raf = 0;
    const loop = () => {
      const levels = engine.getLevels(buffer.current);
      for (let i = 0; i < levels.length; i++) {
        const next = Math.max(levels[i], shown.current[i] * 0.9);
        shown.current[i] = next < 0.004 ? 0 : next;
        const el = fills.current[i];
        if (el) el.style.transform = `scaleX(${next.toFixed(3)})`;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      reset();
    };
  }, [playing]);

  return (
    <div className="transport reveal" role="group" aria-label="试听播放器">
      <div className="t-top">
        <button
          type="button"
          className={`t-play${playing ? " is-playing" : ""}`}
          onClick={onTogglePlay}
          aria-label={playing ? "暂停《四小节循环》" : "播放《四小节循环》"}
        >
          {playing ? <IconPause /> : <IconPlay />}
        </button>

        <div className="t-now">
          <span className="t-kicker">
            <i className="t-rec" data-on={playing ? "" : undefined} aria-hidden="true" />
            {playing ? "Now playing" : "Ready · 按下播放"}
          </span>
          <span className="t-title">
            四小节循环 <em lang="en">Loop No. 04</em>
          </span>
          <div className="t-progress" aria-hidden="true">
            {BARS.map((i) => (
              <span key={i} data-on={playing && bar === i ? "" : undefined} data-passed={playing && bar > i ? "" : undefined} />
            ))}
          </div>
        </div>

        <div className="t-mix">
          <button type="button" className="t-switch" role="switch" aria-checked={focusOn} onClick={onToggleFocus}>
            <span className="t-track" aria-hidden="true">
              <span className="t-thumb" />
            </span>
            <span className="t-switch-label">聚焦当前层</span>
          </button>
          <span className="t-hint">{focusOn ? "被抽出的那一层在前，其余四层退到 16%" : "五层等量齐奏，像听一首成品混音"}</span>
        </div>

        <div className="t-tempo">
          <label htmlFor="tempo">
            <span>速度</span>
            <output htmlFor="tempo">{bpm} BPM</output>
          </label>
          <input
            id="tempo"
            className="t-range"
            type="range"
            min={BPM_MIN}
            max={BPM_MAX}
            step={1}
            value={bpm}
            onChange={(e) => onBpm(Number(e.target.value))}
          />
        </div>
      </div>

      <div className="t-vu" aria-hidden="true">
        {layers.map((layer, i) => (
          <div
            className="t-meter"
            key={layer.id}
            data-on={selected === i ? "" : undefined}
            data-dim={focusOn && selected !== i ? "" : undefined}
            style={{ "--meter": `var(--m-${layer.id})` } as CSSProperties}
          >
            <span className="t-meter-name">
              {layer.short} <em lang="en">{layer.en}</em>
            </span>
            <span className="t-meter-track">
              <span
                className="t-meter-fill"
                ref={(el) => {
                  fills.current[i] = el;
                }}
              />
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
