/**
 * Host entry for dsh-interactive-widget.
 *
 * Registers the `render_widget` tool on DSH's `tools` service. Disposes
 * cleanly when the plugin fiber unmounts.
 */

import { PLUGIN_NAME } from './validate.js'
import { createRenderWidgetTool } from './tool.js'

export const name = PLUGIN_NAME
export const inject = ['tools']

/**
 * @param {import('@deepseek-ai/cordis').Context} ctx
 */
export function apply(ctx) {
  ctx.tools.register(createRenderWidgetTool())
}
