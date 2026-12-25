# dsh-interactive-widget

为 DeepSeek Harness `0.3.0+`（Web / Desktop）打造的**「聊天模式（`chat`）」专属**内联交互小组件插件：

- **严格绑定聊天模式，非聊天模式零存在感**：
  - 在「标准模式 / PTC / Minimal」等工作会话中完全静默：**0 Token 上下文注入、不展示按钮、不占侧边栏位置**，彻底不打扰编程与科研任务。
  - 新建或切入 DSH 原生**「聊天模式」**后**自动默认开启**（通过 `required: true` 的 `systemPrompt.context` 穿透聊天模式的 `persona.complete = true` 限制），自然提问即可在回复正文内联渲染交互小组件。
  - 聊天模式输入框左下角提供轻巧的「小组件」胶囊开关（及 `/widget on|off|toggle` 命令），需要纯文字快聊时可随时在当前会话一键关闭。
- **双轨 Markdown 围栏渲染**（常驻后台，切回任何历史会话均可交互）：
  - ```` ```widget ```` **极速声明式原生引擎**（内置无 `eval` 安全数学解析器 + HiDPI Canvas / React，自动适配明暗/玻璃主题）：
    1. `plot`：直角坐标函数 / 概率分布 / 物理轨迹 / 信号波形 / 离散频谱（`stem`）/ 对数坐标波特图（`scale: "log"`）/ 参数方程曲线（`xExpr`/`yExpr`）/ 等比例散点与星座图（`equalAspect` + `scatter` + `pointExprs`）
    2. `polar`：极坐标几何曲线 / 天线方向图（线性与 `dbScale` dB 刻度圈）/ 动态相量与受力矢量
    3. `chart`：离散频谱脉冲图（`stem`）/ 柱状图 / 折线图 / 环形饼图 / 散点图（支持滑块联动与自动整洁坐标刻度）
    4. `calculator`：滑块 + 数值输入公式计算器与 KPI 指标看板（房贷、复利、物理/工程公式、盈亏试算等）
    5. `quiz`：任意学科的交互式多选测验与即时解析、得分统计
    6. `flashcards`：可翻转记忆抽认卡、掌握度标记与洗牌（外语词汇、概念名词、考前复习）
    7. `timeline`：交互式时间线 / 历史年表 / 协议与事件步骤浏览器
    8. `compare`：可搜索、可按列排序的对比矩阵（产品选购、技术选型、流派/方案对比）
    9. `diagram`：自动分层有向流程图 / 系统架构图 / 状态机 / 因果与概念关系图（支持环路、横纵切换、节点详情检视与上下游联动高亮）
  - ```` ```widget-html ```` **按需自由 HTML 沙箱**：仅当显式要求自定义 HTML 画布/物理模拟/小游戏时使用，严格 `sandbox="allow-scripts"` + 离线 CSP + 实底防透底保护。

## 本地构建与验证

```powershell
node scripts/build.mjs
node tests/verify.mjs
```

## 安装 / 同步到 DeepSeek Harness

通过 DSH CLI 安装到本地 `desktop` profile（软链同步，后续构建后重启 DSH 即可生效）：

```powershell
dsh plugin --profile desktop add file:D:/Agent/dsh-interactive-widget
```
