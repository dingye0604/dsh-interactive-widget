# dsh-interactive-widget — 项目规范

## 目标

为 DeepSeek Harness（目标版本 `0.2.2-rc.5`，Web / Desktop 客户端）提供可一键开关的**「学习模式（Study Mode）」**与聊天内联交互小组件插件：

- **Host 端（默认关闭 · 0 Token 干扰 · 会话级模式）**：
  - 通过 `ctx.sessionProjections.register` 注册 `studyMode` 会话投影（折叠 `interactive-widget/mode` 非展示事件），跨会话独立、重启持久恢复并自动同步至桌面端与 Web 端。
  - 通过 `ctx.systemPrompt.section` 动态按当前会话状态决定注入内容：**未开启学习模式时返回空串（0 Token 注入）**；开启后注入「轻量学习伴侣引导 + 8 类极速声明式 `widget` JSON 引导 + 禁止主动输出 `widget-html`/写独立 `.html` 文件的提速约束」。
  - 通过 `ctx.commands.register` 注册 `/study` 命令（支持 `/study`、`/study on`、`/study off`、`/study toggle`、`/study <提问>`）。
- **Client 端（侧边栏 + 输入框双入口 + 双轨 Markdown 围栏内联渲染）**：
  - **模式入口**：
    - 左侧边栏按钮（`sidebar.footer.action`）：支持展开态与 56px 折叠图标条，一键切换当前会话的学习模式（不在对话页时自动切回/新建对话并开启）。
    - 输入框左下角模式胶囊（`conversation.input.left`）：实时读取 `useProjection('studyMode')` 并一键进/出学习模式，与侧边栏和 `/study` 命令完全同步。
  - **常驻渲染器**（退出学习模式后历史小组件依然可交互）：
    - `conversation.chat.markdown.fence` 接管 `widget`（8 类原生声明式组件：`plot` 含对数波特图/频谱/参数方程/等比轴散点星座图、`polar` 含 dB 方向图/相量、`chart`、`calculator`、`quiz`、`flashcards`、`timeline`、`compare`）和 `widget-html`（按需自由 HTML 沙箱）。
    - 保留对旧版 `render_widget` 历史记录的只读兼容（`turnTail` + 紧凑 `tool.call.toolview` 行）。
- **CLI / Headless 降级**：`/study` 命令同样可用；无前端时 Markdown 围栏自然回退为可读代码块。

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
│   ├── host/            # Host 端源码：studyMode 投影、/study 命令、动态 systemPrompt
│   ├── engine/          # 纯 JS 无 eval 数学表达式解析器
│   ├── bridge/          # widget-html 的 iframe CSP 文档构建器
│   └── client/          # 侧边栏/输入框模式开关、Fence 渲染器、8 类声明式组件与样式
├── scripts/
│   └── build.mjs        # 零重依赖构建脚本（仅用 Node 24 内置模块）
└── tests/
    └── verify.mjs       # 离线契约、学习模式生命周期、表达式求值与安全边界测试
```

## 工程与安全约束

1. **零外部运行时依赖**：仅使用 Node.js 内置模块与 DSH 宿主提供的 `react` 模块，不引入第三方 npm 包，不安装全局依赖。
2. **默认零侵入**：学习模式默认关闭，普通工作/编程会话 0 Token 额外注入。
3. **声明式求值零 `eval`**：`src/engine/math-expr.js` 采用纯递归下降解析器，禁止 `eval`、`new Function`。
4. **自由 HTML 严格沙箱**：`widget-html` 仅允许 `sandbox="allow-scripts"` 与离线 CSP，严禁 `allow-same-origin`。
5. **实底可读性保护**：对半透明玻璃主题/壁纸自动升为实色底并加 `isolation: isolate`。
6. **可逆生命周期**：Host 的投影/命令/提示词与 Client 的样式表、插槽注册均绑定到 Cordis 生命周期，卸载后完整清理。

## 验证命令

每次修改后在项目根目录运行：

```powershell
node scripts/build.mjs
node tests/verify.mjs
```

两项均须退出码为 `0` 且无失败用例。
