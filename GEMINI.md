# dsh-interactive-widget — 项目规范

## 目标

为 DeepSeek Harness（目标版本 `0.2.2-rc.5`，Web / Desktop 客户端）提供通用的生成式交互小组件插件：
- **Host 端**：注册 `render_widget` 工具，接收模型生成的自包含 HTML/SVG/Canvas/CSS/JS 交互片段与文字摘要；回传给模型历史记录的仅包含简短摘要以节省上下文 token，完整 HTML 通过 `output.presentationMeta` 持久化。
- **Client 端**：
  - 通过 `ctx.uiConversation.events.register` 收集每轮成功执行的 `render_widget` 结果并挂载到 `turn.data`；
  - 通过 `conversation.chat.turnTail` 插槽在最终回答正文下方常驻渲染完整沙箱 `iframe` 小组件（不会被折叠进“思考 / 已调用工具”过程区，重开历史会话可自动恢复）；
  - 在 `tool.call.toolview` 过程区仅展示一行紧凑状态条（生成中、已完成摘要或错误详情），不挂载 `iframe`；
  - 自动继承 DSH 深/浅色主题变量并对半透明背景做实底保护（兼容磨砂玻璃主题与壁纸插件），支持自适应高度、重置、源码查看/复制、全屏与折叠。
- **CLI / Headless 降级**：无前端 UI 时直接呈现 `title` 与 `summary` 纯文本摘要。

## 目录约定

```text
dsh-interactive-widget/
├── GEMINI.md            # 本项目规范（改实践前先改本文件）
├── package.json         # DSH plugin/bundle 清单（dsh.client + dsh.bundle.patch）
├── cordis.patch.yml     # Bundle 注册补丁
├── lib/
│   ├── index.js         # Host 端入口（由 scripts/build.mjs 生成或直接维护）
│   └── client.js        # Client 端构建产物（window.__ModuleLoader__ 格式，勿手改）
├── src/
│   ├── host/            # Host 端源码：工具定义、参数校验、HTML 清洗与摘要生成
│   ├── client/          # Client 端源码：Slot 注册、React 卡片、主题采集、沙箱壳
│   └── bridge/          # 注入 iframe 内部的样式基线与 ResizeObserver 高度同步脚本
├── scripts/
│   └── build.mjs        # 零重依赖构建脚本（仅用 Node 24 内置模块）
└── tests/
    └── verify.mjs       # 离线契约与安全边界测试
```

## 工程与安全约束

1. **零外部运行时依赖**：仅使用 Node.js 内置模块与 DSH 运行时提供的模块，不引入第三方 npm 包，不安装全局依赖。
2. **严格沙箱隔离**：`iframe` 仅允许 `sandbox="allow-scripts"`，**严禁**加入 `allow-same-origin`、`allow-top-navigation`、`allow-popups` 等高危权限。
3. **资源与尺寸边界**：限制 `html` 输入体积上限；`postMessage` 高度上报需校验来源 `event.source === iframe.contentWindow`、类型与数值范围（夹断到 `[80, 1600]` px），防止死循环撑爆页面。
4. **可逆生命周期**：Client 端所有插槽注册、事件监听、样式表注入均绑定到 Cordis `ctx` / `ctx.effect`，禁用或卸载插件后完整清理。
5. **不私自修改宿主环境**：未经用户明确确认，不写入 `$HOME/.dsh/profiles/*` 或执行全局安装。

## 验证命令

每次修改后在项目根目录运行：

```powershell
node scripts/build.mjs
node tests/verify.mjs
```

两项均须退出码为 `0` 且无失败用例。

## 版本与清理约定

- `lib/client.js` 为可复现构建产物，随源码一并提交以便 DSH 直接通过本地路径加载。
- 临时调试脚本不留在仓库根目录；需要时放系统临时目录或在提交前清理。
