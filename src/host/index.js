/**
 * Host entry for dsh-interactive-widget (Chat-Mode-exclusive, DSH 0.3.0+).
 *
 * Uses `ctx.systemPrompt.context({ required: true, interpolate: false })` so
 * the guidance cleanly passes through Chat Mode's `persona.complete = true` &
 * `includeRuntimeContext = false` while contributing 0 tokens / 0 messages to
 * Standard, PTC, Minimal, or any non-chat session.
 */

import { PLUGIN_NAME } from './validate.js'
import {
  PROMPT_CONTEXT_NAME,
  PROMPT_CONTEXT_ORDER,
  WIDGET_CONTEXT_PROMPT,
} from './prompt.js'
import { mountChatModeWidgets } from './chat-mode.js'

export const name = PLUGIN_NAME
export const inject = ['systemPrompt', 'sessionProjections', 'agentPresets']

/**
 * @param {import('@deepseek-ai/cordis').Context} ctx
 */
export function apply(ctx) {
  const controller = mountChatModeWidgets(ctx)

  ctx.systemPrompt.context({
    name: PROMPT_CONTEXT_NAME,
    order: PROMPT_CONTEXT_ORDER,
    required: true,
    interpolate: false,
    text: (context) => (controller.shouldInjectFor(context) ? WIDGET_CONTEXT_PROMPT : ''),
  })
}
