import { useEffect, useState } from "react";
import type { CSSProperties } from "react";
import { drills } from "../data/content";
import { layers } from "../data/layers";
import { IconCheck, IconPlay } from "./Icons";
import { SectionHead } from "./SectionHead";

const STORAGE_KEY = "five-layers:practice";

function readDone(): boolean[] {
  const empty = drills.map(() => false);
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return empty;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return empty;
    return drills.map((_, i) => parsed[i] === true);
  } catch {
    return empty;
  }
}

export function Practice({ onTry }: { onTry: (layer: number) => void }) {
  const [done, setDone] = useState<boolean[]>(readDone);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(done));
    } catch {
      /* 隐私模式下无法写入，忽略即可 */
    }
  }, [done]);

  const toggle = (i: number) => setDone((prev) => prev.map((v, n) => (n === i ? !v : v)));
  const count = done.filter(Boolean).length;

  return (
    <section className="section practice" id="practice" aria-labelledby="practice-title">
      <div className="container">
        <SectionHead
          id="practice-title"
          index="03"
          en="Listening Drills"
          title="把耳朵借出去六分钟"
          lede="不用懂乐理。戴上耳机，按顺序做三次练习，每次只把注意力放在一件事上。每张卡片都能一键把对应的那一层单独请出来。"
        />

        <div className="drills">
          {drills.map((drill, i) => {
            const layer = layers[drill.layer];
            return (
              <article
                className={`drill reveal${done[i] ? " is-done" : ""}`}
                key={drill.title}
                style={{ "--d": `${i * 90}ms`, "--layer": `var(${layer.colorVar})` } as CSSProperties}
              >
                <div className="drill-head">
                  <span className="drill-no" aria-hidden="true">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="drill-layer">{layer.title}</span>
                </div>

                <h3 className="drill-title">{drill.title}</h3>
                <p className="drill-body">{drill.body}</p>

                <div className="drill-actions">
                  <button type="button" className="btn btn-line" onClick={() => onTry(drill.layer)}>
                    <IconPlay /> 只听这一层
                  </button>

                  <label className="drill-check">
                    <input type="checkbox" checked={done[i]} onChange={() => toggle(i)} />
                    <span className="check-box" aria-hidden="true">
                      <IconCheck />
                    </span>
                    <span>{done[i] ? "练过了" : "标记为练过"}</span>
                  </label>
                </div>
              </article>
            );
          })}
        </div>

        <div className="drill-progress reveal">
          <span>练习进度</span>
          <div
            className="drill-track"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={drills.length}
            aria-valuenow={count}
            aria-label="聆听练习完成进度"
          >
            <span style={{ width: `${(count / drills.length) * 100}%` }} />
          </div>
          <span className="drill-count" aria-live="polite">
            {count} / {drills.length}
            {count === drills.length ? " — 耳朵毕业了。" : ""}
          </span>
        </div>
      </div>
    </section>
  );
}
