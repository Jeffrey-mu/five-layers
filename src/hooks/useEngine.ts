import { useSyncExternalStore } from "react";
import { engine } from "../audio/engine";

/** 订阅声音引擎的播放状态（playing / bar / step / bpm） */
export function useEngine() {
  return useSyncExternalStore(engine.subscribe, engine.getState, engine.getState);
}
