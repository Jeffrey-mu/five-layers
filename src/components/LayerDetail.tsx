import type { CSSProperties } from "react";
import type { Layer } from "../data/layers";
import { IconArrowLeft, IconArrowRight } from "./Icons";

type LayerDetailProps = {
  layer: Layer;
  index: number;
  total: number;
  playing: boolean;
  focused: boolean;
  onPrev: () => void;
  onNext: () => void;
  onSolo: () => void;
};

export function LayerDetail({ layer, index, total, playing, focused, onPrev, onNext, onSolo }: LayerDetailProps) {
  const listening = playing && focused;

  return (
    <article className="detail reveal" style={{ "--layer": `var(${layer.colorVar})` } as CSSProperties}>
      <div className="detail-top">
        <span className="detail-num" aria-hidden="true">
          {String(index + 1).padStart(2, "0")}
          <span className="detail-of">/ {String(total).padStart(2, "0")}</span>
        </span>
        <span className="detail-en" lang="en">
          {layer.en}
        </span>
      </div>

      {/* key 让每次切换层时，正文重新播放一次淡入动画 */}
      <div className="detail-body" key={layer.id}>
        <h3 className="detail-title">{layer.title}</h3>
        <p className="detail-tag">{layer.tagline}</p>
        <p className="detail-text">{layer.body}</p>

        <div className="detail-duties">
          <h4>
            <span>这一层在做什么</span>
            <span className="detail-freq">{layer.freqLabel}</span>
          </h4>
          <ul>
            {layer.duties.map((duty, i) => (
              <li key={duty}>
                <span className="detail-bullet" aria-hidden="true">
                  {String(i + 1).padStart(2, "0")}
                </span>
                {duty}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="detail-foot">
        <div className="detail-nav">
          <button type="button" onClick={onPrev} aria-label="上一层">
            <IconArrowLeft />
          </button>
          <span aria-hidden="true">上一层 / 下一层</span>
          <button type="button" onClick={onNext} aria-label="下一层">
            <IconArrowRight />
          </button>
        </div>

        <button type="button" className={`btn btn-listen${listening ? " is-on" : ""}`} onClick={onSolo} aria-pressed={listening}>
          <span className="eq" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          {listening ? "正在听这一层" : "只听这一层"}
        </button>
      </div>
    </article>
  );
}
