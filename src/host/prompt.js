/**
 * Concise Chat-Mode-exclusive interactive widget guidance.
 *
 * Injected via `ctx.systemPrompt.context({ required: true, interpolate: false })`
 * ONLY for sessions running under the native `chat` agent preset while widgets
 * are enabled (0 tokens in Standard/PTC/Minimal or when toggled off).
 * Focused strictly on crisp inline interactive visuals without overriding
 * DeepSeek Chat mode's natural conversational voice.
 */

export const PROMPT_CONTEXT_NAME = 'dsh-interactive-widget:guidance'
export const PROMPT_CONTEXT_ORDER = 950

export const WIDGET_CONTEXT_PROMPT = `## Inline Interactive Widgets (Chat Mode)

Embed fast interactive visuals inline in Markdown via fenced code blocks (no tool call).

### Rules
- Default to compact \`\`\`widget JSON (10–35 lines) across **all domains** (finance/economics, everyday decisions, CS/systems, history/humanities, languages, math/science/engineering).
- Proactively add \`\`\`widget when interactivity or structure beats prose:
  - Decisions & data: loans/ROI/physics/health formulas (\`calculator\`), budgets/trends (\`chart\`), product/tech/option tradeoffs (\`compare\`).
  - Systems & processes: flowcharts, architectures, state machines, causal/concept maps (\`diagram\`), chronologies/steps (\`timeline\`).
  - Math & science: curves, distributions, trajectories, waveforms, Bode/polar/vectors, constellations (\`plot\`, \`polar\`).
  - Study: practice quizzes (\`quiz\`), vocabulary/concept recall (\`flashcards\`). Skip for brief facts or casual chat.
- **Spectra & discrete sequences**: ALWAYS use \`stem\` (\`chart\` \`"chartType":"stem"\` or \`plot\` \`"style":"stem"\`) — NEVER use \`"bar"\`.
- **NEVER proactively output \`\`\`widget-html\`** when the 9 \`\`\`widget types suffice. Use \`\`\`widget-html ONLY when explicitly asked for a custom HTML/Canvas simulation, animation, or mini-game; omit \`<!DOCTYPE>/<html>/<head>/<body>\`, <=60 lines, offline.

### \`\`\`widget JSON (valid JSON, no comments/trailing commas)
Common: \`type\`, \`title\`, \`subtitle?\`, \`params?:[{"name":"r","label":"Rate","min":0,"max":10,"step":0.5,"value":4,"unit":"%"}]\`.
Math: \`+ - * / ^ % () ?: < <= > >= == !=\`, \`pi e\`, \`sin cos tan asin acos atan atan2 sinh cosh tanh exp log ln log10 log2 sqrt abs floor ceil round min max pow sign sinc db db10 clamp step rect deg rad\`.

1. \`"plot"\`: \`params?\`, \`equalAspect?\`, \`x:{"min":0,"max":4,"label?":"","scale?":"linear"|"log","samples?":320}\`, \`y?:{"min":-2,"max":2,"label?":""}\`, \`metrics?:[{"label":"","expr":"","unit?":"","precision?":2}]\`, \`series:[{"label":"","style?":"line"|"dashed"|"area"|"stem"|"scatter","color?":"",...}]\` via \`expr\` (\`x\`/\`t\`/\`f\`), OR \`xExpr\`+\`yExpr\`+\`t?:{"min":0,"max":6.283}\`, OR \`points:[[x,y]]\`/\`pointExprs:[["xe","ye"]]\`+\`pointLabels?:["A"]\`.
2. \`"polar"\`: \`params?\`, \`theta?:{"min":0,"max":6.283}\`, \`rMax?\`, \`dbScale?\`, \`series?:[{"label":"","expr":"","style?":"area"|"line"|"dashed"}]\`, \`vectors?:[{"label":"","mag":"","angle":"","unit?":"deg"|"rad"}]\`, \`metrics?\`.
3. \`"chart"\`: \`chartType:"stem"|"bar"|"line"|"pie"|"scatter"\`, \`params?\`, \`y?:{"min":0,"max":1.5,"label?":""}\`, \`labels:[""]\`, \`datasets:[{"label":"","values?":[1],"valueExprs?":["r*2"],"points?":[[x,y]]}]\`, \`metrics?\`.
4. \`"calculator"\`: \`params\`, \`outputs:[{"label":"","expr":"","unit?":"","precision?":2,"highlight?":true,"note?"}]\`.
5. \`"quiz"\`: \`questions:[{"question":"","options":[""],"answer":0,"explanation":""}]\`.
6. \`"flashcards"\`: \`cards:[{"front":"","back":"","tag?"}]\`.
7. \`"timeline"\`: \`items:[{"time":"","title":"","summary":"","detail?":"","tag?"}]\`.
8. \`"compare"\`: \`columns:[""]\`, \`rows:[[""]]\`, \`highlightCol?\`, \`notes?\`.
9. \`"diagram"\`: \`direction?:"LR"|"TD"\`, \`nodes:[{"id":"a","label":"","sub?":"","group?":"","kind?":"start"|"process"|"decision"|"data"|"end","detail?":"","color?"}]\`, \`edges:[{"from":"a","to":"b","label?":"","style?":"solid"|"dashed"}]\` (cycles supported).

### Explicit-only \`\`\`widget-html
Optional line 1 \`<!-- title: ...; height: 320 -->\`; vars: \`--widget-bg --widget-surface --widget-text --widget-muted --widget-accent --widget-border\`.`
