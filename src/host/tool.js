/**
 * Host tool definition for `render_widget`.
 *
 * Uses only DSH's enforced JSON Schema subset:
 *   type, properties, required, additionalProperties, description
 * so `ctx.tools.register` accepts it with zero external dependencies.
 */

import {
  DEFAULT_WIDGET_HEIGHT,
  TOOL_NAME,
  WIDGET_META_VERSION,
  validateWidgetArgs,
} from './validate.js'

export const TOOL_DESCRIPTION = [
  'Render an interactive visual widget (HTML/SVG/Canvas/CSS/JS) in the DeepSeek Harness Web/Desktop chat view.',
  'The completed interactive widget is displayed permanently directly BELOW your final response (outside the collapsible thinking/tool-call trace), so refer to it as "below" if mentioning it in your final prose.',
  'Use this when an interactive diagram, parameter slider, live formula/waveform visualizer, calculator, or mini dashboard explains a concept better than static text.',
  'Guidelines for `html`:',
  '- Must be completely self-contained and offline-ready (no external CDN scripts, stylesheets, images, or network fetches; CSP blocks network requests).',
  '- Write clean semantic HTML fragments or full documents with inline <style> and <script>.',
  '- Use the provided theme CSS variables so the widget matches both light and dark modes automatically:',
  '  --widget-bg, --widget-surface, --widget-text, --widget-muted, --widget-accent, --widget-border, --widget-font, --widget-mono.',
  '- Keep layouts responsive to container width (avoid fixed wide pixel widths that overflow narrow chat columns).',
  '- Always provide a concise, informative `summary` because CLI/headless users and subsequent model turns only see the summary text.',
].join('\n')

/**
 * Construct a DSH-compatible ToolDefinition object for `render_widget`.
 */
export function createRenderWidgetTool() {
  return {
    name: TOOL_NAME,
    description: TOOL_DESCRIPTION,
    parameters: {
      type: 'object',
      additionalProperties: false,
      required: ['title', 'html', 'summary'],
      properties: {
        title: {
          type: 'string',
          description: 'Short human-readable title shown in the widget header (max 120 chars).',
        },
        html: {
          type: 'string',
          description: 'Self-contained HTML/SVG/Canvas/CSS/JS snippet (max 200 KiB, no external URLs).',
        },
        summary: {
          type: 'string',
          description: 'Brief plain-text description of what the widget shows and lets the user adjust (used in CLI fallback and model history).',
        },
        height: {
          type: 'number',
          description: `Optional initial height in pixels (clamped to 80-1600, default ${DEFAULT_WIDGET_HEIGHT}); the widget auto-resizes after render.`,
        },
      },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        required: ['rendered', 'title', 'summary', 'htmlBytes', 'height'],
        properties: {
          rendered: { type: 'boolean' },
          title: { type: 'string' },
          summary: { type: 'string' },
          htmlBytes: { type: 'integer' },
          height: { type: 'integer' },
        },
      },
      /**
       * Compact model-facing output: never echo the full HTML back into the
       * conversation context window.
       */
      render(_args, value) {
        return [
          {
            type: 'text',
            text: `[Widget Rendered] ${value.title}\n${value.summary}`,
          },
        ]
      },
      /**
       * Durable client-facing presentation metadata stored on `tool/result`.
       * Lets the Web/Desktop renderer restore the widget even if the call
       * header falls outside the loaded event window.
       */
      presentationMeta(args, value) {
        const html = typeof args?.html === 'string' ? args.html.trim() : ''
        return {
          version: WIDGET_META_VERSION,
          title: value.title,
          summary: value.summary,
          html,
          height: value.height,
        }
      },
    },
    isConcurrencySafe() {
      return true
    },
    async execute(rawArgs, exec) {
      if (exec?.signal?.aborted) {
        throw new Error('render_widget execution aborted')
      }
      const normalized = validateWidgetArgs(rawArgs)
      const htmlBytes = Buffer.byteLength(normalized.html, 'utf8')
      return {
        rendered: true,
        title: normalized.title,
        summary: normalized.summary,
        htmlBytes,
        height: normalized.height,
      }
    },
  }
}
