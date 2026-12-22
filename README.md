# dsh-interactive-widget

为 DeepSeek Harness（Web / Desktop）提供可一键开关的**「学习模式（Study Mode）」**与聊天内联交互小组件插件：

- **默认关闭 · 0 Token 干扰**：日常写代码、跑仿真、做文档时完全静默，不注入任何提示词；历史画过的小组件依然随时可交互。
- **三个同步入口，一键进入 / 退出学习模式（按会话独立记忆、重启自动恢复）**：
  1. **左侧边栏底部按钮**（就在「设置」上方，展开与收起图标条均适配）：点击直接切换当前会话的学习模式；不在对话页时自动切回/新建对话并开启。
  2. **输入框左下角胶囊开关**：聊到一半随时点一下进/出学习模式。
  3. **斜杠命令 `/study`**：支持 `/study`、`/study on`、`/study off`、`/study toggle` 以及 `/study <直接提问>`。
- **双轨 Markdown 围栏渲染**（基于 DSH 原生 `conversation.chat.markdown.fence`）：
  - ```` ```widget ```` **极速声明式原生引擎**（内置无 `eval` 安全数学解析器 + HiDPI Canvas / React，自动适配明暗/玻璃主题）：
    1. `plot`：直角坐标函数 / 信号波形 / 离散频谱（`stem`）/ 对数坐标波特图（`scale: "log"`）/ 参数方程曲线（`xExpr`/`yExpr`）/ 等比例坐标散点与星座图（`equalAspect` + `scatter` + `pointExprs`）
    2. `polar`：极坐标绘图 / 天线方向图（线性与 `dbScale` dB 刻度圈）/ 动态相量箭头
    3. `chart`：柱状图 / 折线图 / 环形饼图 / 散点图（支持滑块联动）
    4. `calculator`：滑块 + 数值输入公式计算器与 KPI 指标看板
    5. `quiz`：交互式多选测验与即时解析、得分统计
    6. `flashcards`：可翻转记忆抽认卡、掌握度标记与洗牌
    7. `timeline`：交互式时间线 / 协议步骤浏览器
    8. `compare`：可搜索、可按列排序的对比矩阵
  - ```` ```widget-html ```` **按需自由 HTML 沙箱**：默认禁止模型主动选用（避免写完整 HTML 拖慢回复），仅当你显式要求自定义 HTML 画布/物理模拟/小游戏时启用，严格 `sandbox="allow-scripts"` + 离线 CSP + 实底保护。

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
