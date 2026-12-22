# 五层 · Five Layers

**🔊 在线体验：[jeffrey-mu.github.io/five-layers](https://jeffrey-mu.github.io/five-layers/)** · [MIT License](LICENSE)

> 一首歌，五层声音。—— 一份**可以听**的交互式音乐小志。

《五层》把一首流行歌拆成五层编曲：**鼓组、贝斯、和声、旋律、人声**。页面核心是
[affectUI](https://www.affectui.com/illustrations/layer-stack) 的 **Layer Stack** 组件：点选任意一层，它就会从叠层里被“抽”出来；与此同时，浏览器用 Web Audio API **实时合成**一首四小节循环，并把选中的那一层推到最前面，其余四层退到身后。曲目没有任何音频文件。

## 运行

```bash
npm install
npm run dev       # 本地开发，默认 http://localhost:5173
npm run build     # 类型检查 + 生产构建到 dist/（根路径）
npm run preview   # 预览生产构建
npm run lint      # oxlint
npm run deploy    # 构建 GitHub Pages 版本并发布到 gh-pages 分支
```

需要 Node 20+ 和支持 Web Audio API 的现代浏览器（Chrome / Edge / Safari / Firefox）。

## 部署（GitHub Pages）

站点是纯静态的，托管在 GitHub Pages 的项目子路径 `https://<user>.github.io/five-layers/` 下：

- `npm run build:pages` 等价于 `vite build --base=/five-layers/`，让 `index.html` 里的资源指向 `/five-layers/assets/…`；
- `npm run deploy` 先执行上面的构建，再由 `scripts/deploy-gh-pages.mjs` 把 `dist/` 推送到 `gh-pages` 分支（带 `.nojekyll`），不改动 `main` 的历史；
- 仓库的 **Settings → Pages** 已设置为 *Deploy from a branch → `gh-pages` / `/ (root)`*。每次 `npm run deploy` 后，Pages 会自动重新发布，通常一两分钟生效。

不需要 GitHub Actions，也不需要额外依赖。

## 页面结构

| 区块 | 内容 |
| --- | --- |
| 首屏 | 刊头、超大标题、旋转的播放徽章（点击直接开听）、跑马灯 |
| 01 · 解剖台 | **Layer Stack** + 当前层详解 + 播放条（播放/暂停、四小节进度、聚焦开关、BPM、五路电平表）+ 四小节和弦表（跟随播放高亮） |
| 02 · 编曲手记 | 引文、频谱地图（五层各自的频率领地）、三条混音规则 |
| 03 · 聆听练习 | 三张练习卡：一键“只听这一层”、勾选完成、进度条（localStorage 记忆） |
| 04 · 尾声 | 制作说明、使用提示、主题切换后仍可回到顶部 |

## 关于 Layer Stack 组件

组件源码来自 affectUI 的 registry（MIT）：

```bash
npx shadcn@latest add https://www.affectui.com/r/layer-stack.json
```

本项目把它**直接内置**在 [`src/components/ui/layer-stack.tsx`](src/components/ui/layer-stack.tsx)，几何、动效、键盘与 ARIA 逻辑保持原样，只做了两处向后兼容的增补（文件内以 `LOCAL ADDITION` 标注）：

- `active?: number` —— 可选的受控索引。这样右侧详解的“上一层 / 下一层”、练习卡片的“只听这一层”都能移动高亮行；
- `onActiveChange?: (index, source) => void` —— 无论自动轮播还是用户点选，只要高亮变化就通知外部，页面据此同步详解、和弦表与声音引擎的聚焦。

原有 `items / defaultIndex / interval / onChange / className` 的用法完全不变。

[`src/styles/layer-stack.css`](src/styles/layer-stack.css) 里有两类主题适配：

1. **配色**：把组件默认的中性灰面板 / 玻璃叠层替换为与暖纸页面一致的浅色、深色两套变量（强调色仍是组件的钴蓝）；
2. **窄屏竖排**：视口 ≤ 640px 时改为“上图下列表”的布局，并把叠层在画布中右移居中——否则 600 宽的画布等比缩到 340px 时，列表文字只有 8px 左右。

## 声音引擎

[`src/audio/engine.ts`](src/audio/engine.ts) 是一个零依赖的 Web Audio 合成器，总谱在 [`src/audio/score.ts`](src/audio/score.ts)：

- **和声进行**：Fmaj7 → Em7 → Dm9 → Cmaj7（低音线 F–E–D–C），92 BPM，16 分音符为一格，共 4 小节 64 格，循环播放；
- **鼓组**：正弦下滑底鼓、带通噪声军鼓、高通噪声踩镲 / 开镲，后半段加入十六分沙锤；
- **贝斯**：正弦 + 三角波经低通，每小节五个落点（根音、高八度、五度过门）；
- **和声**：正弦 + 轻微失谐三角波 + 八度泛音经低通，模拟旧电钢琴；
- **旋律**：正弦 + 三角波拨弦音色，C 大调五声音阶的四小节动机，第四小节逐级落回 C5；
- **人声**：锯齿 / 三角波经三个共振峰滤波器（720 Hz、1180 Hz、520 Hz）+ 颤音 LFO 的“啊”长音；
- **总线**：旋律与人声送入附点八分回声；五个声部各自有增益、分析器（电平表）与发送量；最后经压缩器输出；
- **聚焦模式**：选中层增益 1，其余四层 0.16（`setTargetAtTime` 平滑过渡）；关闭后五层等量齐奏；
- **排程**：25ms 定时器 + 120ms 预排窗口；界面高亮使用“正在听到”的队列换算，并扣除 `outputLatency`。

暂停时会先淡出 100ms，再停掉所有在发声的振荡器并挂起 `AudioContext`，因此反复播放不会叠加残留声音。

## 交互与可访问性

- 列表是标准 `tablist`，`Tab` 聚焦选中项，`↑ / ↓` 切换；右侧箭头按钮与列表共享同一状态；
- 播放条：播放键有 `aria-label`，聚焦开关是 `role="switch"`，滑杆有 `<label>` 与 `<output>`；
- 练习勾选框保留真实 `<input type="checkbox">`，进度用 `role="progressbar"` + `aria-live`；
- 主题首屏由 `index.html` 内联脚本在绘制前确定（localStorage 记忆，缺省跟随系统）；
- 尊重 `prefers-reduced-motion`：不自动轮播、不自动播放、关闭滚动淡入与动画；
- 浅色 / 深色、390px 与 320px 视口下均无横向滚动；axe-core（WCAG 2.2 AA + best-practice）扫描 0 违规。

## 目录

```
src/
  App.tsx                 页面状态：选中层、聚焦模式、主题
  audio/
    score.ts              总谱：和弦、旋律、贝斯线、BPM 范围
    engine.ts             声音引擎（合成、排程、电平、聚焦混音）
  components/
    ui/layer-stack.tsx    affectUI Layer Stack（内置 + 两处增补）
    Nav / Hero / Console / LayerDetail / Transport / LoopSheet
    Essay / SpectrumMap / Practice / Colophon / SectionHead / Icons
  data/
    layers.ts             五层的文案、图标、频率与配色
    content.ts            三条规则、三个聆听练习
  hooks/                  useEngine（订阅引擎状态）、useTheme
  styles/
    base.css              设计变量、重置、导航、按钮、章节标题
    site.css              各区块样式与响应式
    layer-stack.css       Layer Stack 的主题适配与窄屏布局
scripts/
  deploy-gh-pages.mjs     把 dist/ 发布到 gh-pages 分支
```

## 说明

- 字体通过 Google Fonts 加载：Noto Serif SC（标题）、Instrument Serif（拉丁装饰字）、Inter（界面）。加载失败时会回退到系统宋体 / 无衬线字体，版式仍然成立。
- 音频只在用户点击后开始，页面不会自动发声。
- 如果只想换一个子路径部署，把 `package.json` 里 `build:pages` 的 `--base` 改成你的路径即可。

## 许可

本项目以 [MIT License](LICENSE) 开源。

- `src/components/ui/layer-stack.tsx` 来自 [affectUI · Layer Stack](https://www.affectui.com/illustrations/layer-stack)，以 MIT 许可开源；内置时做了两处向后兼容的增补，文件头有说明；其原始版权与许可声明归 affectUI 作者所有；
- 页面中加载的 Noto Serif SC、Instrument Serif、Inter 字体遵循 SIL Open Font License 1.1。

第三方组件与字体的权利归各自作者所有，本项目仅按上述许可使用。
