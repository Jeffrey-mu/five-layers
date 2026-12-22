import type { CSSProperties } from "react";
import { layers } from "../data/layers";

/* 频谱图：对数刻度从 30 Hz 到 18 kHz */
const F_MIN = 30;
const F_MAX = 18000;
const TICKS = [50, 100, 500, 1000, 5000, 10000];

const pos = (f: number) => Math.log(f / F_MIN) / Math.log(F_MAX / F_MIN);
const fmt = (f: number) => (f >= 1000 ? `${f / 1000} kHz` : `${f} Hz`);

export function SpectrumMap() {
  return (
    <div className="spec">
      <div className="spec-axis" aria-hidden="true">
        {TICKS.map((t) => (
          <span key={t} style={{ left: `${pos(t) * 100}%` }}>
            {fmt(t)}
          </span>
        ))}
      </div>

      <div className="spec-body" role="img" aria-label="频谱地图：鼓组占据 45 Hz 到 16 kHz 的宽频带；贝斯 40 到 250 Hz；和声 150 Hz 到 4 kHz；旋律 600 Hz 到 9 kHz；人声 250 Hz 到 5 kHz。">
        <div className="spec-lines" aria-hidden="true">
          {TICKS.map((t) => (
            <i key={t} style={{ left: `${pos(t) * 100}%` }} />
          ))}
        </div>

        {layers.map((layer) => {
          const left = pos(layer.freq[0]) * 100;
          const width = (pos(layer.freq[1]) - pos(layer.freq[0])) * 100;
          return (
            <div className="spec-row" key={layer.id} style={{ "--layer": `var(${layer.colorVar})` } as CSSProperties}>
              <span className="spec-name">
                <span>
                  {layer.short} <em lang="en">{layer.en}</em>
                </span>
                <small>{layer.freqLabel}</small>
              </span>
              <span className="spec-track">
                <span className="spec-bar" style={{ left: `${left}%`, width: `${width}%` }} />
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
