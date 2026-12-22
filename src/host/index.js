/**
 * Host entry for dsh-interactive-widget.
 *
 * Registers per-session Study Mode (`studyMode` projection + `/study` command)
 * and dynamically contributes the Study & Interactive Widget system-prompt
 * section ONLY while Study Mode is enabled in the active session (0 tokens in
 * ordinary work/coding sessions).
 */

import { PLUGIN_NAME } from './validate.js'
import {
  PROMPT_SECTION_NAME,
  PROMPT_SECTION_ORDER,
  WIDGET_SYSTEM_PROMPT,
} from './prompt.js'
import { mountStudyMode } from './study-mode.js'

export const name = PLUGIN_NAME
export const inject = ['systemPrompt', 'sessionProjections']

/**
 * @param {import('@deepseek-ai/cordis').Context} ctx
 */
export function apply(ctx) {
  const studyMode = mountStudyMode(ctx)

  ctx.systemPrompt.section({
    name: PROMPT_SECTION_NAME,
    order: PROMPT_SECTION_ORDER,
    interpolate: false,
    text: (context) => {
      const session = context && context.agent && context.agent.session
      if (!session) return ''
      return studyMode.isActive(session) ? WIDGET_SYSTEM_PROMPT : ''
    },
  })
}
