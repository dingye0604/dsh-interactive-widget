/**
 * Shared constants and validation/sanitization helpers for dsh-interactive-widget.
 *
 * Host and Client code both import or inline these limits so behavior stays
 * consistent across execution, presentation metadata, and sandboxed rendering.
 */

export const PLUGIN_NAME = 'dsh-interactive-widget'
export const TOOL_NAME = 'render_widget'
export const WIDGET_META_VERSION = 1

export const MAX_TITLE_LENGTH = 120
export const MAX_SUMMARY_LENGTH = 600
export const MAX_HTML_BYTES = 200 * 1024 // 200 KiB hard ceiling
export const MIN_WIDGET_HEIGHT = 80
export const MAX_WIDGET_HEIGHT = 1600
export const DEFAULT_WIDGET_HEIGHT = 320

export const MESSAGE_CHANNEL = 'dsh-interactive-widget:v1'

/**
 * Clamp a height value into the allowed pixel bounds.
 * @param {unknown} value
 * @returns {number}
 */
export function clampWidgetHeight(value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return DEFAULT_WIDGET_HEIGHT
  }
  const rounded = Math.round(value)
  if (rounded < MIN_WIDGET_HEIGHT) return MIN_WIDGET_HEIGHT
  if (rounded > MAX_WIDGET_HEIGHT) return MAX_WIDGET_HEIGHT
  return rounded
}

/**
 * Validate and normalize raw arguments passed to `render_widget`.
 * Throws a plain Error with a descriptive message on invalid input.
 * @param {unknown} rawArgs
 * @returns {{ title: string, html: string, summary: string, height: number }}
 */
export function validateWidgetArgs(rawArgs) {
  if (typeof rawArgs !== 'object' || rawArgs === null || Array.isArray(rawArgs)) {
    throw new Error('render_widget requires an object argument with title, html, and summary')
  }

  const allowedKeys = new Set(['title', 'html', 'summary', 'height'])
  for (const key of Object.keys(rawArgs)) {
    if (!allowedKeys.has(key)) {
      throw new Error(`render_widget received unexpected property "${key}"`)
    }
  }

  const title = typeof rawArgs.title === 'string' ? rawArgs.title.trim() : ''
  if (!title) {
    throw new Error('render_widget requires a non-empty string "title"')
  }
  if (title.length > MAX_TITLE_LENGTH) {
    throw new Error(`render_widget "title" exceeds ${MAX_TITLE_LENGTH} characters`)
  }

  const html = typeof rawArgs.html === 'string' ? rawArgs.html.trim() : ''
  if (!html) {
    throw new Error('render_widget requires a non-empty string "html"')
  }
  const htmlBytes = Buffer.byteLength(html, 'utf8')
  if (htmlBytes > MAX_HTML_BYTES) {
    throw new Error(`render_widget "html" is ${htmlBytes} bytes, exceeding the ${MAX_HTML_BYTES}-byte limit`)
  }

  const summary = typeof rawArgs.summary === 'string' ? rawArgs.summary.trim() : ''
  if (!summary) {
    throw new Error('render_widget requires a non-empty string "summary"')
  }
  if (summary.length > MAX_SUMMARY_LENGTH) {
    throw new Error(`render_widget "summary" exceeds ${MAX_SUMMARY_LENGTH} characters`)
  }

  let height = DEFAULT_WIDGET_HEIGHT
  if (rawArgs.height !== undefined) {
    if (typeof rawArgs.height !== 'number' || !Number.isFinite(rawArgs.height) || rawArgs.height <= 0) {
      throw new Error('render_widget "height" must be a positive finite number when provided')
    }
    height = clampWidgetHeight(rawArgs.height)
  }

  return { title, html, summary, height }
}
