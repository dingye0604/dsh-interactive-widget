# dsh-interactive-widget

为 DeepSeek Harness（Web / Desktop）提供接近 ChatGPT 原生聊天体验的**内联交互小组件**插件：

- **自然对话自动触发**：Host 端通过 `ctx.systemPrompt.section` 注入克制的触发引导，你只需像平时聊天一样提问（无需点名任何工具名），模型在需要交互演示时会自动在回复正文任意位置嵌入小组件；无“已调用工具”折叠噪音，也省去额外一轮 LLM 往返。
- **双轨 Markdown 围栏渲染**（基于 DSH 原生 `conversation.chat.markdown.fence`）：
  - ```` ```widget ```` **声明式原生引擎**（内置无 `eval` 安全数学解析器 + HiDPI Canvas / React，瞬时渲染、自动适配明暗/玻璃主题）：
    1. `plot`：直角坐标函数 / 信号波形 / 离散频谱（`stem`）/ 对数坐标波特图（`scale: "log"`）/ 参数方程曲线（`xExpr`/`yExpr`）/ 等比例坐标散点与星座图（`equalAspect` + `scatter` + `pointExprs`），支持多曲线开关、滑块联动、悬停准星读数与实时指标条
    2. `polar`：极坐标绘图 / 天线方向图（支持线性与 `dbScale` dB 刻度圈）/ 动态相量箭头
    3. `chart`：柱状图 / 折线图 / 环形饼图 / 散点图（支持滑块动态驱动）
    4. `calculator`：滑块 + 数值输入公式计算器与 KPI 指标看板
    5. `quiz`：交互式多选测验与即时解析、得分统计
    6. `flashcards`：可翻转记忆抽认卡、掌握度标记与洗牌
    7. `timeline`：交互式时间线 / 协议步骤浏览器
    8. `compare`：可搜索、可按列排序的对比矩阵
  - ```` ```widget-html ```` **按需自由 HTML 沙箱**：默认禁止模型主动选用（避免写完整 HTML 拖慢回复），仅当你明确要求自定义 HTML 画布/物理模拟/小游戏时启用，强制极简片段与严格 `sandbox="allow-scripts"` + 离线 CSP + 实底保护。
- **零外部运行时依赖**：所有组件均用原生 React + Canvas/JS 实现，构建与测试仅依赖 Node.js 内置模块。

## 本地构建与验证

```powershell
node scripts/build.mjs
node tests/verify.mjs
```

## 安装 / 更新到 DeepSeek Harness

在 DeepSeek Harness 中执行：

```text
plugin_manager install_bundle { "target": "D:\\Agent\\dsh-interactive-widget" }
```

安装或更新后刷新/重启 DSH 界面。之后直接自然聊天即可，例如：
- “帮我直观讲讲 AM 调幅波的过调制现象”
- “画一个均匀直线阵的天线方向图，我想调阵元个数看看主瓣和旁瓣怎么变”
- “给我做个 2.4GHz 自由空间路径损耗的交互计算器”
- “出 3 道关于奈奎斯特采样定理的小测题考考我”
