# dsh-interactive-widget — 项目规范

## 目标

为 DeepSeek Harness（目标版本 `0.3.0-rc.4`，Web / Desktop 客户端）提供**「聊天模式（`agentPreset === 'chat'`）」专属**的内联交互小组件插件：

- **Host 端（严格绑定聊天模式 · 非聊天模式 0 Token 零存在感）**：
  - 通过 `ctx.agentPresets.composedPreset(agent.ctx) ?? ctx.agentPresets.presetForSession(session)` 精准识别聊天模式（`chat`）：
    - **非聊天模式（标准模式 / PTC / Minimal 等）**：完全静默，返回空串，0 Token 注入、0 消息。
    - **聊天模式（`chat`）**：默认自动开启交互小组件。由于官方 `chat` preset 的 `persona` 配置了 `complete: true` 与 `includeRuntimeContext: false`，Host 端通过带 `required: true` 的 `ctx.systemPrompt.context(...)` 合法穿透注入紧凑的小组件指引（仅聚焦按需自然配交互小组件与极速声明式 JSON，不干涉聊天模式原有对话人格）。
  - 通过 `ctx.sessionProjections.register` 注册 `chatWidgets` 会话投影（默认 `{ enabled: true }`，折叠 `plugin:dsh-interactive-widget/toggle` 插件记录）并注册 `/widget` 斜杠命令（支持 `/widget`、`/widget on`、`/widget off`、`/widget toggle`），允许用户在聊天模式下按会话临时关闭或重新开启小组件。所有自定义持久化事件必须通过 DSH 官方 `appendPluginRecord`（带 `ignorable: true` 与 `plugin:` 命名空间）写入，严禁调用 `session.append()` 写入非内置事件类型。
- **Client 端（仅聊天模式展示轻巧开关 · 围栏渲染器常驻后台）**：
  - **聊天模式专属开关**：仅在 `agentPreset === 'chat'` 的会话中，于输入框左下角（`conversation.input.left`）显示轻巧的「小组件」胶囊开关（默认高亮开启，点击一键在当前聊天会话切换开/关）；在非聊天模式下完全隐藏，不占侧边栏位置。
  - **常驻渲染器**（无论切到哪个历史会话或关闭开关，历史小组件始终可交互）：
    - `conversation.chat.markdown.fence` 接管 `widget`（9 类跨学科原生声明式组件：`plot` 含对数波特图/频谱/参数方程/等比轴散点、`polar` 含 dB 方向图/相量、`chart` 含离散频谱图 `stem`/柱状/折线/环形/散点及自动整洁刻度、`calculator`、`quiz`、`flashcards`、`timeline`、`compare`、`diagram` 含自动分层流程图/架构图/状态机/因果关系图）和 `widget-html`（按需自由 HTML 沙箱）。
    - 保留对旧版 `render_widget` 历史记录的只读兼容（`turnTail` + 紧凑 `tool.call.toolview` 行）。
- **CLI / Headless 降级**：Markdown 围栏本身为可读 JSON/HTML，无前端时自然回退为普通代码块。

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
│   ├── host/            # Host 端源码：聊天模式检测、chatWidgets 投影、/widget 命令、required context
│   ├── engine/          # 纯 JS 无 eval 数学表达式解析器
│   ├── bridge/          # widget-html 的 iframe CSP 文档构建器
│   └── client/          # 聊天模式输入框胶囊、Fence 渲染器、9 类声明式组件与样式
├── scripts/
│   └── build.mjs        # 零重依赖构建脚本（仅用 Node 24 内置模块）
└── tests/
    └── verify.mjs       # 离线契约、聊天模式隔离、表达式求值与安全边界测试
```

## 工程与安全约束

1. **零外部运行时依赖**：仅使用 Node.js 内置模块与 DSH 宿主提供的 `react` 模块，不引入第三方 npm 包，不安装全局依赖。
2. **严格模式隔离**：非聊天模式 0 Token 额外注入、0 UI 占位；聊天模式默认开启且支持按会话随时关闭。
3. **声明式求值零 `eval`**：`src/engine/math-expr.js` 采用纯递归下降解析器，禁止 `eval`、`new Function`。
4. **自由 HTML 严格沙箱**：`widget-html` 仅允许 `sandbox="allow-scripts"` 与离线 CSP，严禁 `allow-same-origin`。
5. **实底可读性保护**：对半透明玻璃主题/壁纸自动升为实色底并加 `isolation: isolate`。
6. **可逆生命周期与持久化兼容**：Host 的上下文/投影/命令与 Client 的样式表、插槽注册均绑定到 Cordis 生命周期，卸载后完整清理；自定义会话事件严格使用 `plugin:` 命名空间与 `ignorable: true`（`appendPluginRecord`），确保停用/卸载插件后历史会话仍可正常打开。

## 验证命令

每次修改后在项目根目录运行：

```powershell
node scripts/build.mjs
node tests/verify.mjs
```

两项均须退出码为 `0` 且无失败用例。
