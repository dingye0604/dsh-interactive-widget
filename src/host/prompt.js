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

You can embed fast, live interactive visuals directly inside your Markdown reply using fenced code blocks. They render inline in place of the code block (no tool call needed).

### Speed & selection rules
- **Always default to compact \`\`\`widget JSON** (10–30 lines) so replies stay fast.
- Proactively add \`\`\`widget when interactivity makes an explanation noticeably clearer: waveforms, spectra, Bode/polar/antenna plots, constellations, trajectories, formulas/calculators, numeric charts, quizzes, flashcards, timelines, or comparison tables. Skip widgets for simple factual Q&A or casual chat.
- **Spectra & discrete sequences**: For frequency spectra, Fourier/harmonic magnitudes, or discrete-time sequences x[n], **ALWAYS use \`stem\`** (\`chart\` with \`"chartType":"stem"\`, or \`plot\` with \`"style":"stem"\`) — **NEVER use \`"bar"\`** (reserve \`"bar"\` for categorical comparisons).
- **NEVER proactively output \`\`\`widget-html\`** when any of the 8 \`\`\`widget types can express the idea.
- Use \`\`\`widget-html ONLY if the user explicitly asks for a custom HTML/Canvas simulation, animation, or mini-game. Omit \`<!DOCTYPE>\`/\`<html>\`/\`<head>\`/\`<body>\` boilerplate (the host wraps it) and keep it <=60 lines, offline (no external URLs).

### \`\`\`widget JSON (valid JSON, no comments/trailing commas)
Common: \`type\`, \`title\`, \`subtitle?\`, \`params?: [{"name":"m","label":"m","min":0,"max":1.5,"step":0.05,"value":0.8,"unit":""}]\`.
Math ops/funcs: \`+ - * / ^ % () ?: < <= > >= == !=\`, \`pi e\`, \`sin cos tan asin acos atan atan2 sinh cosh tanh exp log ln log10 log2 sqrt abs floor ceil round min max pow sign sinc db db10 clamp step rect deg rad\`.

1. \`"plot"\`: \`params?\`, \`equalAspect?\`, \`x:{"min":0,"max":4,"label?":"","scale?":"linear"|"log","samples?":320}\`, \`y?:{"min":-2,"max":2,"label?":""}\`, \`metrics?:[{"label":"","expr":"","unit?":"","precision?":2}]\`, \`series:[{"label":"","style?":"line"|"dashed"|"area"|"stem"|"scatter","color?":"", ...}]\` using \`expr\` (of \`x\`/\`t\`/\`f\`), OR \`xExpr\`+\`yExpr\`+\`t?:{"min":0,"max":6.283,"samples?":240}\`, OR \`points:[[x,y]]\`/\`pointExprs:[["xe","ye"]]\`+\`pointLabels?:["00"]\`.
2. \`"polar"\`: \`params?\`, \`theta?:{"min":0,"max":6.283,"samples?":320}\`, \`rMax?\`, \`dbScale?\`, \`series?:[{"label":"","expr":"abs(cos(n*theta))","style?":"area"|"line"|"dashed","color?"}]\`, \`vectors?:[{"label":"V1","mag":"a","angle":"phi","unit?":"deg"|"rad","color?"}]\`, \`metrics?\`.
3. \`"chart"\`: \`chartType:"stem"|"bar"|"line"|"pie"|"scatter"\`, \`params?\`, \`y?:{"min":0,"max":1.5,"label?":""}\`, \`labels:[""]\`, \`datasets:[{"label":"","values?":[10],"valueExprs?":["a*10"],"points?":[[x,y]],"color?"}]\`, \`metrics?\`. Use \`"stem"\` for discrete frequency spectra / harmonics (e.g. 1 Hz, 2 Hz, 3 Hz).
4. \`"calculator"\`: \`params\`, \`outputs:[{"label":"","expr":"","unit?":"","precision?":2,"highlight?":true,"note?"}]\`.
5. \`"quiz"\`: \`questions:[{"question":"","options":[""],"answer":0,"explanation":""}]\`.
6. \`"flashcards"\`: \`cards:[{"front":"","back":"","tag?"}]\`.
7. \`"timeline"\`: \`items:[{"time":"","title":"","summary":"","detail?":"","tag?"}]\`.
8. \`"compare"\`: \`columns:[""]\`, \`rows:[[""]]\`, \`highlightCol?\`, \`notes?\`.

### Explicit-only \`\`\`widget-html
Optional line 1 \`<!-- title: ...; height: 320 -->\`; theme vars: \`--widget-bg --widget-surface --widget-text --widget-muted --widget-accent --widget-border\`.`
