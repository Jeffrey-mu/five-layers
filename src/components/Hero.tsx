import { IconArrowDown, IconPlay } from "./Icons";

const words = ["Kick", "Snare", "Hi-hat", "Bass", "Chords", "Melody", "Voice", "4 Bars", "92 BPM"];

function TickerGroup() {
  return (
    <div className="ticker-group">
      {words.map((word, i) => (
        <span className="ticker-item" key={word}>
          <span className={i % 2 === 1 ? "ticker-out" : undefined}>{word}</span>
          <span className="ticker-star">＊</span>
        </span>
      ))}
    </div>
  );
}

export function Hero({ onPlay }: { onPlay: () => void }) {
  return (
    <section className="hero" id="top">
      <div className="container">
        <div className="hero-meta">
          <span>No. 07 — 声音解剖学</span>
          <span className="hero-meta-mid">一份可以听的交互式手记</span>
          <span>2026 · 冬</span>
        </div>

        <div className="hero-head">
          <h1 className="hero-title">
            <span className="hero-line">一首歌，</span>
            <span className="hero-line hero-line-2">
              <span className="hero-accent">五层</span>声音。
              <span className="hero-latin" lang="en">
                five layers,
                <br />
                one song.
              </span>
            </span>
          </h1>

          <button
            type="button"
            className="hero-disc"
            onClick={onPlay}
            aria-label="戴上耳机，直接开始试听《四小节循环》"
          >
            <svg className="hero-disc-ring" viewBox="0 0 120 120" aria-hidden="true">
              <defs>
                <path id="hero-circle" d="M60,60 m-46,0 a46,46 0 1,1 92,0 a46,46 0 1,1 -92,0" />
              </defs>
              <text>
                <textPath href="#hero-circle">PRESS PLAY · 戴上耳机 · 四小节循环 ·</textPath>
              </text>
            </svg>
            <span className="hero-disc-core">
              <IconPlay />
            </span>
          </button>
        </div>

        <div className="hero-body">
          <p className="hero-lede">
            按下播放键，我们通常只听见“一首歌”。但在混音师的耳朵里，它是一栋五层楼的建筑：
            <strong>节奏</strong>打地基，<strong>低音</strong>托住重量，<strong>和声</strong>铺开房间，
            <strong>旋律</strong>点亮窗户，<strong>人声</strong>让灯有了温度。
          </p>

          <div className="hero-cta">
            <a className="btn btn-primary" href="#console">
              开始解剖 <IconArrowDown />
            </a>
            <button type="button" className="btn btn-ghost" onClick={onPlay}>
              <IconPlay /> 直接听
            </button>
            <p className="hero-note">约 6 分钟 · 建议佩戴耳机 · 曲目由浏览器实时合成</p>
          </div>
        </div>
      </div>

      <div className="ticker" aria-hidden="true">
        <div className="ticker-track">
          <TickerGroup />
          <TickerGroup />
        </div>
      </div>
    </section>
  );
}
