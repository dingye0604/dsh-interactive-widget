/**
 * Per-session Study Mode controller (mirrors DSH's native Plan Mode pattern):
 * - Logs non-surface `interactive-widget/mode` events (`{ active: boolean }`)
 *   into the owning Session so state persists across restarts & forks.
 * - Registers the `studyMode` session projection (`summary: true`) so both the
 *   sidebar root slot and session-scoped composer slot observe live state over
 *   DSH's native Typert transport (Desktop Electron + Web).
 * - Registers the `/study` slash command (`/study`, `/study on`, `/study off`,
 *   `/study toggle`, `/study <question>`).
 */

import { randomUUID } from 'node:crypto'

export const STUDY_PROJECTION_KEY = 'studyMode'
export const STUDY_EVENT_TYPE = 'interactive-widget/mode'
export const STUDY_COMMAND_NAME = 'study'

function parseStudyState(value) {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new TypeError('studyMode state must be an object with boolean active')
  }
  const keys = Object.keys(value)
  if (keys.length !== 1 || keys[0] !== 'active' || typeof value.active !== 'boolean') {
    throw new TypeError('studyMode state must strictly match { active: boolean }')
  }
  return { active: value.active }
}

/** Zero-dependency Zod-compatible schema object accepted by dsh-session-projection. */
export const studyStateSchema = {
  parse: parseStudyState,
  safeParse(value) {
    try {
      return { success: true, data: parseStudyState(value) }
    } catch (error) {
      return { success: false, error }
    }
  },
}

/** Session projection definition folded eagerly over committed Session events. */
export const studyProjectionDefinition = {
  key: STUDY_PROJECTION_KEY,
  stateVersion: 1,
  stateSchema: studyStateSchema,
  init: () => ({ active: false }),
  apply: (state, event) => {
    if (event && event.type === STUDY_EVENT_TYPE && event.data && typeof event.data.active === 'boolean') {
      if (state.active === event.data.active) return state
      return { active: event.data.active }
    }
    return state
  },
  wire: {
    viewSchema: studyStateSchema,
    summary: true,
    view: (state) => ({ active: Boolean(state && state.active) }),
  },
}

/**
 * Create a frozen UserMessage matching `@deepseek-ai/dsh-llm`'s `createUserMessage`
 * contract so `/study <question>` can immediately steer the session without
 * importing external packages.
 */
function buildSteerUserMessage(text, attachments) {
  const blocks = []
  if (Array.isArray(attachments)) {
    for (const item of attachments) blocks.push(item)
  }
  if (text) blocks.push({ type: 'text', text })
  return Object.freeze({
    id: randomUUID(),
    role: 'user',
    content: Object.freeze(blocks),
    source: Object.freeze({ kind: 'user' }),
  })
}

/**
 * Fallback scanner when the projection handle has not finished its first microtask.
 */
function scanSessionStudyActive(session) {
  const events = session && (session.events || session.log)
  if (!Array.isArray(events)) return false
  for (let i = events.length - 1; i >= 0; i--) {
    const ev = events[i]
    if (ev && ev.type === STUDY_EVENT_TYPE && ev.data && typeof ev.data.active === 'boolean') {
      return ev.data.active
    }
  }
  return false
}

/**
 * Parse `/study` arguments into a concrete intent.
 * @param {string} rawInput
 * @returns {{ action: 'on' | 'off' | 'toggle', prompt: string }}
 */
export function parseStudyCommandInput(rawInput) {
  const text = typeof rawInput === 'string' ? rawInput.trim() : ''
  const lower = text.toLowerCase()
  if (lower === 'off' || lower === 'exit' || lower === 'stop' || lower === '关闭' || lower === '退出') {
    return { action: 'off', prompt: '' }
  }
  if (lower === 'toggle' || lower === '切换') {
    return { action: 'toggle', prompt: '' }
  }
  if (lower === '' || lower === 'on' || lower === 'start' || lower === '开启') {
    return { action: 'on', prompt: '' }
  }
  return { action: 'on', prompt: text }
}

/**
 * Mount Study Mode state, projection, and `/study` slash command on Host `ctx`.
 * Returns a synchronous `isActive(session)` reader for `systemPrompt.section`.
 */
export function mountStudyMode(ctx) {
  let projectionHandle = null
  const localCache = new WeakMap()

  if (ctx.sessionProjections && typeof ctx.sessionProjections.register === 'function') {
    const maybePromise = ctx.sessionProjections.register(studyProjectionDefinition)
    if (maybePromise && typeof maybePromise.then === 'function') {
      maybePromise.then((handle) => {
        projectionHandle = handle
      }).catch((err) => {
        if (ctx.logger && typeof ctx.logger.warn === 'function') {
          ctx.logger.warn('dsh-interactive-widget: failed to register studyMode projection: %o', err)
        }
      })
    } else if (maybePromise) {
      projectionHandle = maybePromise
    }
  }

  function isActive(session) {
    if (!session) return false
    if (projectionHandle && typeof projectionHandle.stateOf === 'function') {
      try {
        return Boolean(projectionHandle.stateOf(session)?.active)
      } catch {
        // Fall through to local/event scan
      }
    }
    if (localCache.has(session)) return Boolean(localCache.get(session))
    return scanSessionStudyActive(session)
  }

  function setMode(session, active) {
    const next = Boolean(active)
    const prev = isActive(session)
    localCache.set(session, next)
    if (prev !== next && typeof session.append === 'function') {
      session.append(STUDY_EVENT_TYPE, { active: next })
    }
    return { prev, next, changed: prev !== next }
  }

  const registerCommand = (cmdCtx) => {
    cmdCtx.commands.register({
      name: STUDY_COMMAND_NAME,
      description: '开启或退出交互学习模式（启用内联小组件与学习伴侣引导）',
      input: { hint: '[on|off|toggle|提问内容]', attachments: true },
      handler({ agent, rawInput, attachments }) {
        if (!agent || !agent.session) {
          return { kind: 'error', text: 'Study mode requires an active session.' }
        }
        const parsed = parseStudyCommandInput(rawInput)
        const hasAttachments = Array.isArray(attachments) && attachments.length > 0
        if (parsed.action === 'off' && hasAttachments) {
          return { kind: 'error', text: 'Attachments cannot accompany /study off.' }
        }

        const targetActive = parsed.action === 'toggle'
          ? !isActive(agent.session)
          : parsed.action === 'on'

        const { changed } = setMode(agent.session, targetActive)

        if (targetActive && (parsed.prompt !== '' || hasAttachments)) {
          if (typeof agent.steer === 'function') {
            agent.steer(buildSteerUserMessage(parsed.prompt, attachments))
          }
        }

        if (targetActive) {
          return {
            kind: 'success',
            text: changed
              ? '已进入学习模式（交互小组件已启用）。输入 /study off 或点击侧边栏按钮可随时退出。'
              : '当前已处于学习模式。',
          }
        }
        return {
          kind: 'success',
          text: changed
            ? '已退出学习模式（恢复默认工作模式，历史小组件仍可交互）。'
            : '当前未开启学习模式。',
        }
      },
    })
  }

  if (typeof ctx.inject === 'function') {
    ctx.inject(['commands'], registerCommand)
  } else if (ctx.commands && typeof ctx.commands.register === 'function') {
    registerCommand(ctx)
  }

  return { isActive, setMode }
}
