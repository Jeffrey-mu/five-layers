import type { CSSProperties } from "react";
import { rules } from "../data/content";
import { SectionHead } from "./SectionHead";
import { SpectrumMap } from "./SpectrumMap";

export function Essay() {
  return (
    <section className="section essay" id="notes" aria-labelledby="notes-title">
      <div className="container">
        <SectionHead id="notes-title" index="02" en="Liner Notes" title="为什么偏偏是五层？" />

        <div className="essay-grid">
          <div className="essay-lead reveal">
            <p>
              把一首三分钟的歌拆开，粗略算下来有两千多个音符在同时或先后发声。耳朵却不会因此过载——它会自动把它们分成几组来听：有东西在推着走，有东西在托着，有东西在铺颜色，有东西在引路，还有东西在说话。
            </p>
            <p>
              混音师管这叫“层次”。编曲课上，它被拆成五个声部。而在这份手记里，我们干脆把它画成五块叠起来的板：抽走任何一块，歌都还成立；但只有五块都在，它才像一首歌。
            </p>
          </div>

          <figure className="essay-figure reveal" style={{ "--d": "120ms" } as CSSProperties}>
            <SpectrumMap />
            <figcaption>
              图 02 — 五层在频谱上的大致领地。线条相互重叠并不可怕，可怕的是五层都挤在同一块地方。数字只是示意，真正做决定的是耳朵。
            </figcaption>
          </figure>
        </div>

        <blockquote className="pull reveal">
          <p>
            好的编曲不是把所有东西都塞进去，
            <br />
            而是让每一层都清楚地知道——
            <br />
            <em>什么时候出现，什么时候退后。</em>
          </p>
        </blockquote>

        <div className="rules">
          {rules.map((rule, i) => (
            <article className="rule reveal" key={rule.title} style={{ "--d": `${i * 90}ms` } as CSSProperties}>
              <span className="rule-no">规则 {String(i + 1).padStart(2, "0")}</span>
              <h3>{rule.title}</h3>
              <p>{rule.body}</p>
              <span className="rule-tag" lang="en">
                {rule.tag}
              </span>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
