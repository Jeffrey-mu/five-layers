import { CHORDS } from "../audio/score";

type LoopSheetProps = {
  playing: boolean;
  bar: number;
};

/** 四小节和弦表：播放时高亮此刻听到的那一格 */
export function LoopSheet({ playing, bar }: LoopSheetProps) {
  return (
    <section className="loop-sheet reveal" aria-labelledby="loop-title">
      <div className="loop-head">
        <h3 id="loop-title">这四小节里，发生了什么</h3>
        <p>播放时，高亮的格子就是此刻听到的小节。</p>
      </div>

      <ol className="loop-grid">
        {CHORDS.map((chord, i) => (
          <li
            key={chord.name}
            className="loop-bar"
            data-current={playing && bar === i ? "" : undefined}
            data-passed={playing && bar > i ? "" : undefined}
          >
            <span className="loop-no">Bar {String(i + 1).padStart(2, "0")}</span>
            <span className="loop-chord" lang="en">
              {chord.name}
            </span>
            <span className="loop-tones" lang="en" aria-label={`组成音：${chord.tones.join("、")}`}>
              {chord.tones.join(" · ")}
            </span>
            <span className="loop-bass">
              贝斯根音 <b lang="en">{chord.bassName}</b>
            </span>
          </li>
        ))}
      </ol>

      <p className="loop-note">
        <strong>四个和弦一路下行：F → E → D → C。</strong>
        低音每小节往下走一步，像慢慢落地，这是流行与爵士里最顺耳的进行之一。每一格上方，旋律说一句短话；每一格下方，贝斯在第五个落点上用五度音把音乐轻轻推回下一小节。
      </p>
    </section>
  );
}
