# dsh-interactive-widget

为 DeepSeek Harness（Web / Desktop）提供类似 ChatGPT 交互式可视化的通用小组件插件：
- **Host 端**：注册 `render_widget` 工具，接收模型生成的自包含 HTML/SVG/Canvas/CSS/JS 与文字摘要；只把短摘要回传给模型历史，不膨胀上下文 token。
- **Client 端**：通过 `conversation.chat.turnTail` 将完整交互小组件常驻渲染在模型最终回复下方（不会被收进“思考 / 已调用工具”折叠区）；`tool.call.toolview` 过程区仅保留一行紧凑状态条。自动同步 DSH 深/浅色主题并对半透明玻璃主题做实底保护，支持自适应高度、重置、源码查看/复制、全屏预览与折叠。
- **CLI / Headless 降级**：无界面时直接输出标题和纯文本摘要。

## 本地构建与自测

```powershell
node scripts/build.mjs
node tests/verify.mjs
```

## 安装到 DeepSeek Harness

通过 DSH 的 `plugin_manager` 安装本地目录（建议先装到测试 profile 验证）：

```text
plugin_manager install_bundle { "target": "D:\\Agent\\dsh-interactive-widget" }
```

安装并重启/刷新 DSH 后，在对话里直接让模型调用小组件即可，例如：
> 用交互小组件画一个正弦波 / AM 调制演示，带载波频率、调制深度滑块，实时重绘波形。

## 安全边界

- `iframe` 仅启用 `sandbox="allow-scripts"`，严禁 `allow-same-origin`、`allow-top-navigation`、`allow-popups`。
- 内置严格 CSP（`default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src 'none'; form-action 'none'; base-uri 'none'`），阻断外域请求与追踪。
- `postMessage` 高度上报校验消息来源窗口与每卡片随机 `token`，高度夹断在 `80px–1600px`。
- HTML 单次输入上限 `200 KiB`。
