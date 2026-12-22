import { useCallback, useEffect, useRef, useState } from "react";
import { engine } from "./audio/engine";
import { Colophon } from "./components/Colophon";
import { Console } from "./components/Console";
import { Essay } from "./components/Essay";
import { Hero } from "./components/Hero";
import { Nav } from "./components/Nav";
import { Practice } from "./components/Practice";
import { useEngine } from "./hooks/useEngine";
import { useTheme } from "./hooks/useTheme";

const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function scrollToConsole() {
  document.getElementById("console")?.scrollIntoView({
    behavior: prefersReducedMotion() ? "auto" : "smooth",
    block: "start",
  });
}

export default function App() {
  const { theme, toggleTheme } = useTheme();
  const { playing, bar, bpm } = useEngine();

  /** 当前被抽出的那一层：Layer Stack、右侧详解、电平表与声音引擎共享同一个值 */
  const [selected, setSelected] = useState(0);
  /** 聚焦模式：开 = 只让选中的一层站到前面；关 = 五层等量齐奏 */
  const [focusOn, setFocusOn] = useState(true);

  // 供只注册一次的回调读取最新值（在 effect 里同步，不在渲染期间写 ref）
  const selectedRef = useRef(selected);
  const focusRef = useRef(focusOn);
  useEffect(() => {
    selectedRef.current = selected;
    focusRef.current = focusOn;
  }, [selected, focusOn]);

  // 选中层或聚焦开关变化 → 通知声音引擎（未开始播放时只记录，等播放时生效）
  useEffect(() => {
    engine.setFocus(selected, focusOn);
  }, [selected, focusOn]);

  // 滚动进入视口时播放的淡入动画
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>(".reveal"));
    if (prefersReducedMotion() || typeof IntersectionObserver === "undefined") {
      els.forEach((el) => el.classList.add("is-in"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            io.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.1, rootMargin: "0px 0px -6% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  /** 聚焦并播放某一层；reveal = true 时顺带把页面滚回解剖台 */
  const listen = useCallback((index: number, reveal = false) => {
    setSelected(index);
    setFocusOn(true);
    engine.setFocus(index, true);
    void engine.play();
    if (reveal) scrollToConsole();
  }, []);

  /** 首屏的“直接听”：保持当前的层与聚焦设置，滚到解剖台并开始播放 */
  const quickPlay = useCallback(() => {
    engine.setFocus(focusRef.current ? selectedRef.current : null, focusRef.current);
    void engine.play();
    scrollToConsole();
  }, []);

  const togglePlay = useCallback(() => {
    if (engine.getState().playing) engine.pause();
    else void engine.play();
  }, []);

  const toggleFocus = useCallback(() => setFocusOn((v) => !v), []);
  const changeBpm = useCallback((value: number) => engine.setBpm(value), []);
  const soloSelected = useCallback((index: number) => listen(index, false), [listen]);
  const tryDrill = useCallback((index: number) => listen(index, true), [listen]);

  return (
    <>
      <Nav theme={theme} onToggleTheme={toggleTheme} />
      <main>
        <Hero onPlay={quickPlay} />
        <Console
          selected={selected}
          onSelect={setSelected}
          playing={playing}
          bar={bar}
          bpm={bpm}
          focusOn={focusOn}
          onTogglePlay={togglePlay}
          onToggleFocus={toggleFocus}
          onBpm={changeBpm}
          onSolo={soloSelected}
        />
        <Essay />
        <Practice onTry={tryDrill} />
      </main>
      <Colophon />
    </>
  );
}
