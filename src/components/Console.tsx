import { layerItems, layers } from "../data/layers";
import { LayerDetail } from "./LayerDetail";
import { LoopSheet } from "./LoopSheet";
import { SectionHead } from "./SectionHead";
import { Transport } from "./Transport";
import { LayerStack } from "./ui/layer-stack";

type ConsoleProps = {
  selected: number;
  onSelect: (index: number) => void;
  playing: boolean;
  bar: number;
  bpm: number;
  focusOn: boolean;
  onTogglePlay: () => void;
  onToggleFocus: () => void;
  onBpm: (bpm: number) => void;
  onSolo: (index: number) => void;
};

export function Console({
  selected,
  onSelect,
  playing,
  bar,
  bpm,
  focusOn,
  onTogglePlay,
  onToggleFocus,
  onBpm,
  onSolo,
}: ConsoleProps) {
  const total = layers.length;
  const layer = layers[selected];
  const go = (delta: number) => onSelect((selected + delta + total) % total);

  return (
    <section className="section console" id="console" aria-labelledby="console-title">
      <div className="container">
        <SectionHead
          id="console-title"
          index="01"
          en="The Console"
          title="解剖台"
          lede="点选任意一层，看它从叠层里被抽出来。打开播放以后，你听到的也会跟着变：选中的那一层走到最前面，其余四层退到身后。"
        />

        <div className="console-grid">
          <figure className="plate reveal">
            <figcaption className="plate-cap">
              <span>Fig. 01 — 五层叠放示意</span>
              <span>点选任意一层</span>
            </figcaption>

            <LayerStack
              items={layerItems}
              active={selected}
              interval={2800}
              onActiveChange={(index) => onSelect(index)}
              className="console-stack"
            />

            <div className="plate-foot" aria-hidden="true">
              <span>聚焦列表后可用 ↑ ↓ 切换</span>
              <span>Stack / 05</span>
            </div>
          </figure>

          <LayerDetail
            layer={layer}
            index={selected}
            total={total}
            playing={playing}
            focused={focusOn}
            onPrev={() => go(-1)}
            onNext={() => go(1)}
            onSolo={() => onSolo(selected)}
          />
        </div>

        <Transport
          playing={playing}
          bar={bar}
          bpm={bpm}
          selected={selected}
          focusOn={focusOn}
          onTogglePlay={onTogglePlay}
          onToggleFocus={onToggleFocus}
          onBpm={onBpm}
        />

        <LoopSheet playing={playing} bar={bar} />
      </div>
    </section>
  );
}
