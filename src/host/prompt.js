/**
 * Concise system-prompt section instructing the model when and how to embed
 * inline interactive widgets directly in Markdown responses.
 *
 * Kept intentionally compact (~500 tokens) to minimize per-turn context cost
 * while giving exact, unambiguous schemas for all 8 declarative widget types
 * plus the `widget-html` sandbox fallback.
 */

export const PROMPT_SECTION_NAME = 'dsh-interactive-widget:guidance'
export const PROMPT_SECTION_ORDER = 2900

export const WIDGET_SYSTEM_PROMPT = `## Inline Interactive Widgets

You can embed live, interactive visual widgets directly inside your Markdown response using fenced code blocks. They render inline in place of the code block (no tool call needed).

### When to use
- Proactively include a widget whenever an interactive visual makes the explanation significantly clearer: math/physics/signal concepts, waveforms, Bode/frequency/polar/antenna plots, parameter trade-offs, calculators, numeric comparisons, study quizzes/flashcards, or step-by-step timelines.
- Do NOT use widgets for simple factual Q&A, casual chat, coding/file-editing tasks, or when plain text/tables suffice.
- Keep prose concise around the widget; refer to it naturally (e.g., "drag the sliders below").

### Preferred: \`\`\`widget (Declarative JSON — fast, crisp, theme-native)
Output valid JSON (no comments, no trailing commas) with \`"type"\`, \`"title"\`, optional \`"subtitle"\`, and type-specific fields.
Expressions support \`+ - * / ^ % ( ) ? : < > <= >= == !=\`, constants \`pi\`, \`e\`, and functions \`sin cos tan asin acos atan atan2 sinh cosh tanh exp log ln log10 log2 sqrt abs floor ceil round min max pow sign sinc db clamp\`.
Shared slider array: \`"params": [{"name":"m","label":"调制深度 m","min":0,"max":1.5,"step":0.05,"value":0.8,"unit":""}]\`.

1. \`"type": "plot"\` (Cartesian curves, waveforms, spectra, log-axis Bode plots):
   - \`params?\`, \`x: {"min":0,"max":4,"label":"t (ms)","scale":"linear"|"log","samples":360}\`, \`y?: {"min":-2,"max":2,"label":"Amplitude"}\`
   - \`series: [{"label":"AM 波","expr":"(1+m*cos(2*pi*fm*x))*cos(2*pi*fc*x)","style":"line"|"dashed"|"area"|"stem","color?":"#..."}]\` (or static \`points: [[x,y],...]\`)
   - \`metrics?: [{"label":"带宽","expr":"2*fm","unit":"kHz","precision":2}]\`
2. \`"type": "polar"\` (Polar curves, antenna radiation patterns, phasors):
   - \`params?\`, \`theta?: {"min":0,"max":6.283185,"samples":360}\`, \`rMax?: number\`, \`dbScale?: boolean\`
   - \`series?: [{"label":"方向图","expr":"abs(cos(n*theta))","style":"line"|"dashed"|"area","color?":"#..."}]\`
   - \`vectors?: [{"label":"V1","mag":"a","angle":"phi","unit":"deg"|"rad","color?":"#..."}]\`
   - \`metrics?: [...]\`
3. \`"type": "chart"\` (Bar / line / pie / scatter data charts, optionally slider-driven):
   - \`chartType: "bar"|"line"|"pie"|"scatter"\`, \`params?\`, \`labels: ["A","B",...]\`
   - \`datasets: [{"label":"Series","values":[10,20],"valueExprs?":["a*10","b*20"],"color?":"#..."}]\` (for scatter: \`points: [[x,y],...]\`)
4. \`"type": "calculator"\` (Interactive formula calculator & KPI readout):
   - \`params: [...]\`, \`outputs: [{"label":"FSPL","expr":"32.45+20*log10(d)+20*log10(f)","unit":"dB","precision":2,"highlight?":true,"note?":"..."}]\`
5. \`"type": "quiz"\` (Interactive multiple-choice quiz with instant explanation):
   - \`questions: [{"question":"...","options":["A","B","C","D"],"answer":1,"explanation":"..."}]\`
6. \`"type": "flashcards"\` (Flip cards for active recall):
   - \`cards: [{"front":"...","back":"...","tag?":"..."}]\`
7. \`"type": "timeline"\` (Interactive milestone/protocol/process timeline):
   - \`items: [{"time":"Step 1","title":"...","summary":"...","detail?":"...","tag?":"..."}]\`
8. \`"type": "compare"\` (Sortable/searchable comparison matrix):
   - \`columns: ["特性","AM","FM","PM"]\`, \`rows: [["抗噪性","弱","强","强"],...]\`, \`highlightCol?: 2\`, \`notes?: "..."\`

### Fallback: \`\`\`widget-html (Sandboxed HTML/SVG/Canvas/JS)
Only use \`\`\`widget-html when none of the 8 declarative types fit (e.g., 2D physics simulation, circuit/geometry canvas, custom mini-game).
- Optional first-line comment \`<!-- title: ...; height: 360 -->\`.
- Must be 100% offline/self-contained (no external URLs/CDNs). Use CSS vars \`--widget-bg\`, \`--widget-surface\`, \`--widget-text\`, \`--widget-muted\`, \`--widget-accent\`, \`--widget-border\`, \`--widget-font\`, \`--widget-mono\`.`
