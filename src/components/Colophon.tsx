import type { CSSProperties } from "react";

const delay = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;

export function Colophon() {
  return (
    <footer className="footer" id="about">
      <div className="container">
        <div className="footer-top reveal">
          <div className="sec-meta">
            <span className="sec-index">04</span>
            <span className="sec-rule" aria-hidden="true" />
            <span lang="en">Colophon</span>
          </div>
          <h2 className="footer-big">
            下一次按下播放键，
            <br />
            你可能会<em>听见更多。</em>
          </h2>
        </div>

        <div className="footer-grid">
          <div className="reveal">
            <h3>关于这份手记</h3>
            <p>
              《五层》是一份关于流行音乐编曲的交互式小志。曲目《四小节循环》没有音频文件——鼓、贝斯、和声、旋律与人声，全部由浏览器在你按下播放键的那一刻实时合成。
            </p>
          </div>

          <div className="reveal" style={delay(80)}>
            <h3>制作</h3>
            <ul className="footer-list">
              <li>
                界面组件 ·{" "}
                <a href="https://www.affectui.com/illustrations/layer-stack" target="_blank" rel="noreferrer">
                  affectUI Layer Stack ↗
                </a>
              </li>
              <li>声音引擎 · Web Audio API</li>
              <li>框架 · React 19 + Vite</li>
              <li>字体 · Noto Serif SC / Instrument Serif / Inter</li>
            </ul>
          </div>

          <div className="reveal" style={delay(160)}>
            <h3>使用提示</h3>
            <ul className="footer-list">
              <li>点击，或聚焦列表后用 ↑ ↓ 键，切换被抽出的那一层</li>
              <li>右上角可切换深色模式，选择会被记住</li>
              <li>尊重系统的“减少动态效果”设置，音频不会自动播放</li>
              <li>建议佩戴耳机，音量从 40% 左右开始</li>
            </ul>
          </div>
        </div>

        <div className="footer-base">
          <span>© 2026 五层 Five Layers</span>
          <span className="footer-colophon" lang="en">
            Set in serif &amp; cobalt · Printed on the web
          </span>
          <a href="#top" className="footer-top-link">
            回到顶部 ↑
          </a>
        </div>
      </div>
    </footer>
  );
}
