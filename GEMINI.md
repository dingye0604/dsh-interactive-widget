# dsh-interactive-widget — 项目规范

## 目标

为 DeepSeek Harness（目标版本 `0.2.2-rc.5`，Web / Desktop 客户端）提供接近 ChatGPT 原生体验的聊天内联交互小组件插件：

- **Host 端（自然触发，零显式工具调用，低延迟优先）**：
  - 注入 `systemPrompt` 服务，通过 `ctx.systemPrompt.section(...)` 注册克制的系统引导，让模型在教学解释、公式/信号可视化、数据对比、测验复习、方案权衡等场景下，**无需用户点名工具**即可在正文任意位置自然输出紧凑的 ```` ```widget ```` 声明式 JSON。
  - 明确限制：默认禁止主动输出 `widget-html` 或写入独立 `.html` 文件，仅当用户显式要求自定义 HTML 画布/物理模拟/小游戏时才允许使用 `widget-html`，且禁止输出 `<!DOCTYPE>/<html>/<head>/<body>` 整页骨架，控制在极简短片段内以保证响应速度。
  - 默认不再向新对话暴露 `render_widget` 工具，彻底消除“已调用工具”折叠区与双轮 LLM 往返延迟。
- **Client 端（双轨 Markdown 围栏内联渲染 + 旧历史兼容）**：
  - 接管 `conversation.chat.markdown.fence` 插槽的 `widget`（声明式 JSON）与 `widget-html`（自由沙箱 HTML/SVG/Canvas/JS）两种围栏：
    - `widget` 声明式原生组件引擎（内置无 `eval` 安全数学表达式解析器 + 高分屏 Canvas/SVG + 原生 React 交互），支持 8 类高频组件：`plot`（直角坐标/波形/频谱/对数波特图/参数方程/等比轴散点与星座图）、`polar`（极坐标/天线方向图/相量图）、`chart`（柱状/折线/饼图/散点）、`calculator`（滑块公式计算器与指标卡）、`quiz`（交互测验）、`flashcards`（翻转抽认卡）、`timeline`（交互时间线）、`compare`（可搜索/排序对比矩阵）。
    - `widget-html` 沙箱组件：严格 `sandbox="allow-scripts"` + 离线 CSP + `ResizeObserver` 高度自适应 + 实底主题保护。
  - 保留对旧版 `render_widget` 历史记录的只读兼容（`turnTail` + 紧凑 `tool.call.toolview` 行），确保老对话不报错。
- **CLI / Headless 降级**：Markdown 围栏本身即为可读 JSON/HTML，无前端时自然回退为普通代码块。

## 目录约定

```text
dsh-interactive-widget/
├── GEMINI.md            # 本项目规范（改实践前先改本文件）
├── package.json         # DSH plugin/bundle 清单（dsh.client + dsh.bundle.patch）
├── cordis.patch.yml     # Bundle 注册补丁
├── lib/
│   ├── index.js         # Host 端入口（由 scripts/build.mjs 生成）
│   └── client.js        # Client 端构建产物（window.__ModuleLoader__ 格式，勿手改）
├── src/
│   ├── host/            # Host 端源码：systemPrompt 引导注入与校验常量
│   ├── engine/          # 纯 JS 无 eval 数学表达式解析器与声明式 schema 归一化
│   ├── bridge/          # widget-html 的 iframe CSP 文档构建器
│   └── client/          # Fence/TurnTail 渲染器、8 类声明式 UI 组件、主题实底保护与样式
├── scripts/
│   └── build.mjs        # 零重依赖构建脚本（仅用 Node 24 内置模块）
└── tests/
    └── verify.mjs       # 离线契约、表达式求值与安全边界测试
```

## 工程与安全约束

1. **零外部运行时依赖**：仅使用 Node.js 内置模块与 DSH 宿主提供的 `react` 模块，不引入第三方 npm 包，不安装全局依赖。
2. **声明式求值零 `eval`**：`src/engine/math-expr.js` 采用纯递归下降词法/语法解析器，禁止 `eval`、`new Function` 或访问全局对象，确保声明式组件直接渲染在宿主 React 中 100% 安全。
3. **自由 HTML 严格沙箱**：`widget-html` 的 `iframe` 仅允许 `sandbox="allow-scripts"`，严禁 `allow-same-origin`、`allow-top-navigation`、`allow-popups`，并强制离线 CSP。
4. **实底可读性保护**：对玻璃主题/壁纸插件下的半透明 `--dsw-alias-bg-*` 自动升为实色底，并加 `isolation: isolate`，杜绝透底重影。
5. **可逆生命周期**：Host 的 `systemPrompt.section` 与 Client 的样式表、插槽注册均绑定到 Cordis `ctx` / `ctx.effect`，卸载后无残留。
6. **不私自修改宿主环境**：未经用户明确确认，不写入 `$HOME/.dsh/profiles/*` 或执行全局安装。

## 验证命令

每次修改后在项目根目录运行：

```powershell
node scripts/build.mjs
node tests/verify.mjs
```

两项均须退出码为 `0` 且无失败用例。
