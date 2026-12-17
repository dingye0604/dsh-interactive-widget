/**
 * Host entry for dsh-interactive-widget.
 *
 * Contributes a concise system-prompt section so the model naturally embeds
 * inline interactive widgets (`widget` / `widget-html` Markdown fences) without
 * requiring explicit tool calls. Disposes cleanly when the plugin unmounts.
 */

import { PLUGIN_NAME } from './validate.js'
import {
  PROMPT_SECTION_NAME,
  PROMPT_SECTION_ORDER,
  WIDGET_SYSTEM_PROMPT,
} from './prompt.js'

export const name = PLUGIN_NAME
export const inject = ['systemPrompt']

/**
 * @param {import('@deepseek-ai/cordis').Context} ctx
 */
export function apply(ctx) {
  ctx.systemPrompt.section({
    name: PROMPT_SECTION_NAME,
    order: PROMPT_SECTION_ORDER,
    interpolate: false,
    text: WIDGET_SYSTEM_PROMPT,
  })
}
