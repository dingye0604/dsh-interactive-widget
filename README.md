# dsh-interactive-widget

为 **DeepSeek Harness `0.3.0+`**（Desktop / Web）打造的**聊天模式专属**内联交互小组件插件。

无需工具调用、不隐藏在思考折叠栏内，模型在聊天模式下直接以紧凑 Markdown 围栏输出，消息正文原地渲染为可拖动、可交互的原生小组件。

## 核心特性

- **严格绑定聊天模式，非聊天模式零存在感**
  - 在标准模式 / PTC / Minimal 等工作会话中完全静默：**0 Token 上下文注入、不显示按钮、不占侧边栏**。
  - 进入 DSH 原生「聊天模式」后默认开启；输入框左下角提供「小组件」胶囊开关（及 `/widget on|off|toggle` 命令），需要纯文字快聊时可按会话一键关闭。
  - 状态持久化严格使用 DSH 官方 `appendPluginRecord`（`plugin:dsh-interactive-widget/toggle` + `ignorable: true`），即使后续停用或卸载插件，历史会话仍可正常加载。
- **9 类跨学科原生声明式组件（```` ```widget ````）**
  - 零外部运行时依赖，内置无 `eval` 安全数学解析器 + HiDPI Canvas / SVG 渲染，自动适配深浅色与毛玻璃/壁纸主题（实底防透底保护）：
    1. `plot`：函数图像、概率分布、物理轨迹、信号波形、离散频谱（`stem`）、对数坐标波特图（`scale: "log"`）、参数方程曲线（`xExpr`/`yExpr`）、等比例散点与星座图（`equalAspect` + `scatter`）
    2. `polar`：极坐标曲线、天线方向图（线性与 `dbScale` dB 刻度圈）、动态矢量与相量
    3. `chart`：离散频谱脉冲图（`stem`）、圆角柱状图、折线图、环形饼图、散点图（支持滑块联动与自动整洁坐标刻度 Nice Ticks）
    4. `calculator`：滑块 + 数值输入实时公式计算器与 KPI 看板（房贷/复利/物理/工程试算等）
    5. `quiz`：任意学科交互式多选测验、即时解析与计分
    6. `flashcards`：可翻转记忆抽认卡、掌握度标记与洗牌
    7. `timeline`：交互式时间线 / 历史年表 / 协议步骤浏览器
    8. `compare`：可搜索、可按列排序的方案对比矩阵
    9. `diagram`：自动分层有向流程图 / 系统架构图 / 状态机 / 因果关系图（支持环路、横纵布局切换、拓扑步进与节点关联高亮）
- **按需自由 HTML 沙箱兜底（```` ```widget-html ````）**
  - 仅在用户显式要求自定义动画、物理模拟或小游戏时启用，严格 `sandbox="allow-scripts"`（禁止 `allow-same-origin`）+ 离线 CSP。

## 环境要求

- DeepSeek Harness `0.3.0-rc.4` 或更高版本（需支持原生「聊天模式」与 `dsh-session-projection`）。
- 仓库已内置构建好的 `lib/index.js` 与 `lib/client.js`，**安装使用无需手动编译**。

## 安装方式

### 方式一：DSH 桌面端图形界面安装（推荐）

1. 打开 DeepSeek Harness 桌面端 → 进入「插件管理」→ 点击安装插件。
2. 在包名/地址输入框中填入：
   ```text
   github:dingye0604/dsh-interactive-widget
   ```
   （或完整仓库地址 `https://github.com/dingye0604/dsh-interactive-widget`）
3. 安装完成后**重启 DeepSeek Harness** 生效。

### 方式二：通过 DSH CLI 安装

```bash
dsh plugin --profile desktop add github:dingye0604/dsh-interactive-widget
```

> 若使用独立 CLI / Web profile，将 `--profile desktop` 替换为对应 profile 名称即可。

### 方式三：本地 Clone 或 `.tgz` 离线包安装（适合国内直连 GitHub 受限或二开）

- **使用 `.tgz` 压缩包**：在 [Releases](https://github.com/dingye0604/dsh-interactive-widget/releases) 下载 `.tgz` 文件，在 DSH 插件管理器中输入该文件的**本地绝对路径**安装。
- **从源码 Clone 安装**（DSH 要求本地路径必须为绝对路径）：
  ```bash
  git clone https://github.com/dingye0604/dsh-interactive-widget.git
  dsh plugin --profile desktop add file:/绝对路径/dsh-interactive-widget
  ```

## 使用方式

1. 重启 DSH 后，新建或切换到**「聊天模式」**会话。
2. 输入框左下角会出现高亮的 **「小组件」** 胶囊开关（默认开启），直接自然提问即可在回复中看到可交互小组件：
   - “用频域讲一下傅里叶变换，画一个 1–4 Hz 振幅可调的频谱图”
   - “画一下浏览器输入 URL 到页面渲染的完整流程图”
   - “30 年房贷等额本息和等额本金怎么算，做个滑块试算器”
   - “对比一下 AM、FM、QPSK 几种调制方式的优缺点”
   - “出 3 道信号与系统选择题考考我”
3. 若想在当前聊天会话暂时关闭小组件，点击左下角 **「小组件」** 开关，或输入 `/widget off`（随时可用 `/widget on` 重新开启）。

## 本地开发与验证

零外部依赖，仅需 Node.js 20+：

```bash
# 构建 lib/index.js 与 lib/client.js
node scripts/build.mjs

# 运行离线契约、表达式安全、画布渲染与布局回归测试
node tests/verify.mjs
```

详细架构与工程约定见 [GEMINI.md](./GEMINI.md)。

## License

[MIT](./LICENSE)
