/**
 * Chat-Mode-exclusive interactive widget controller for DSH 0.3.0+:
 * - Activates ONLY when the session runs under DSH's native `chat` agent preset
 *   (`composedPreset(agent.ctx) ?? presetForSession(session) === 'chat'`).
 * - Defaults to enabled (`{ enabled: true }`) inside Chat Mode so widgets work
 *   immediately out of the box, while letting users temporarily toggle them
 *   off/on per session via the composer chip or `/widget [on|off|toggle]`.
 * - Non-chat presets (Standard, PTC, Minimal, etc.) receive zero context tokens.
 */

export const CHAT_PRESET_ID = 'chat'
export const WIDGET_PROJECTION_KEY = 'chatWidgets'
export const WIDGET_TOGGLE_EVENT = 'plugin:dsh-interactive-widget/toggle'
export const LEGACY_WIDGET_TOGGLE_EVENT = 'interactive-widget/toggle'
export const WIDGET_COMMAND_NAME = 'widget'

function isWidgetToggleEvent(event) {
  return Boolean(
    event
    && (event.type === WIDGET_TOGGLE_EVENT || event.type === LEGACY_WIDGET_TOGGLE_EVENT)
    && event.data
    && typeof event.data.enabled === 'boolean'
  )
}

function parseChatWidgetState(value) {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new TypeError('chatWidgets state must be an object with boolean enabled')
  }
  const keys = Object.keys(value)
  if (keys.length !== 1 || keys[0] !== 'enabled' || typeof value.enabled !== 'boolean') {
    throw new TypeError('chatWidgets state must strictly match { enabled: boolean }')
  }
  return { enabled: value.enabled }
}

/** Zero-dependency Zod-compatible schema object accepted by dsh-session-projection. */
export const chatWidgetStateSchema = {
  parse: parseChatWidgetState,
  safeParse(value) {
    try {
      return { success: true, data: parseChatWidgetState(value) }
    } catch (error) {
      return { success: false, error }
    }
  },
}

/**
 * Per-session widget enablement projection (default enabled = true inside Chat Mode).
 * Folded eagerly over committed Session events so toggles persist across restarts.
 */
export const chatWidgetProjectionDefinition = {
  key: WIDGET_PROJECTION_KEY,
  stateVersion: 2,
  stateSchema: chatWidgetStateSchema,
  init: () => ({ enabled: true }),
  apply: (state, event) => {
    if (isWidgetToggleEvent(event)) {
      if (state.enabled === event.data.enabled) return state
      return { enabled: event.data.enabled }
    }
    return state
  },
  wire: {
    viewSchema: chatWidgetStateSchema,
    summary: true,
    view: (state) => ({ enabled: state ? Boolean(state.enabled) : true }),
  },
}

/**
 * Determine whether the given assembly context or agent runs under the `chat` preset.
 */
export function resolveSessionPreset(agentPresets, agent, session) {
  if (agentPresets) {
    if (agent && agent.ctx && typeof agentPresets.composedPreset === 'function') {
      try {
        const composed = agentPresets.composedPreset(agent.ctx)
        if (typeof composed === 'string' && composed) return composed
      } catch {
        // Fall through to session record lookup
      }
    }
    if (session && typeof agentPresets.presetForSession === 'function') {
      try {
        const recorded = agentPresets.presetForSession(session)
        if (typeof recorded === 'string' && recorded) return recorded
      } catch {
        // Fall through to header inspection
      }
    }
  }
  const headerPreset = session && session.header && session.header.agentPreset
  return typeof headerPreset === 'string' && headerPreset ? headerPreset : null
}

function scanSessionEnabled(session) {
  const events = session && (session.events || session.log)
  if (!Array.isArray(events)) return true
  for (let i = events.length - 1; i >= 0; i--) {
    const ev = events[i]
    if (isWidgetToggleEvent(ev)) {
      return ev.data.enabled
    }
  }
  return true
}

/**
 * Locate DSH's official `appendPluginRecord(session, type, data)` helper from
 * the already-loaded `@deepseek-ai/dsh-session-store` module namespace via the
 * Cordis loader. Plugin records are written with `ignorable: true` under the
 * `plugin:` namespace so DSH's fail-closed persistence reader always admits them.
 */
function findAppendPluginRecord(loader) {
  if (!loader || typeof loader.entries !== 'function') return null
  try {
    for (const entry of loader.entries()) {
      const ns = entry && entry.moduleNamespace
      if (ns && typeof ns.appendPluginRecord === 'function') {
        return ns.appendPluginRecord
      }
    }
  } catch {
    // Ignore loader traversal failures
  }
  return null
}

/**
 * Parse `/widget` command arguments into an explicit action.
 * @param {string} rawInput
 * @returns {'on' | 'off' | 'toggle'}
 */
export function parseWidgetCommandInput(rawInput) {
  const text = typeof rawInput === 'string' ? rawInput.trim().toLowerCase() : ''
  if (text === 'off' || text === 'disable' || text === '关闭' || text === '关') return 'off'
  if (text === 'on' || text === 'enable' || text === '开启' || text === '开') return 'on'
  return 'toggle'
}

/**
 * Mount Chat-Mode-exclusive widget state, projection, and `/widget` command.
 */
export function mountChatModeWidgets(ctx) {
  let projectionHandle = null
  let loaderRef = null
  let appendPluginRecordFn = null
  const localCache = new WeakMap()

  const attachLoader = (loader) => {
    if (!loader) return
    loaderRef = loader
    const found = findAppendPluginRecord(loader)
    if (found) appendPluginRecordFn = found
  }

  if (typeof ctx.inject === 'function') {
    ctx.inject(['loader'], (loaderCtx) => {
      attachLoader(loaderCtx && loaderCtx.loader)
    })
  } else if (ctx.loader) {
    attachLoader(ctx.loader)
  }

  if (ctx.sessionProjections && typeof ctx.sessionProjections.register === 'function') {
    const maybePromise = ctx.sessionProjections.register(chatWidgetProjectionDefinition)
    if (maybePromise && typeof maybePromise.then === 'function') {
      maybePromise.then((handle) => {
        projectionHandle = handle
      }).catch((err) => {
        if (ctx.logger && typeof ctx.logger.warn === 'function') {
          ctx.logger.warn('dsh-interactive-widget: failed to register chatWidgets projection: %o', err)
        }
      })
    } else if (maybePromise) {
      projectionHandle = maybePromise
    }
  }

  function isWidgetEnabled(session) {
    if (!session) return false
    if (localCache.has(session)) return Boolean(localCache.get(session))
    if (projectionHandle && typeof projectionHandle.stateOf === 'function') {
      try {
        const state = projectionHandle.stateOf(session)
        if (state && typeof state.enabled === 'boolean') return state.enabled
      } catch {
        // Fall through
      }
    }
    return scanSessionEnabled(session)
  }

  function isChatPreset(agent, session) {
    const presets = ctx.agentPresets || (typeof ctx.get === 'function' ? ctx.get('agentPresets') : undefined)
    return resolveSessionPreset(presets, agent, session) === CHAT_PRESET_ID
  }

  function shouldInjectFor(context) {
    const agent = context && context.agent
    const session = (context && context.session) || (agent && agent.session)
    if (!session) return false
    if (!isChatPreset(agent, session)) return false
    return isWidgetEnabled(session)
  }

  function setEnabled(session, enabled) {
    const next = Boolean(enabled)
    const prev = isWidgetEnabled(session)
    if (prev !== next) {
      if (!appendPluginRecordFn && loaderRef) {
        appendPluginRecordFn = findAppendPluginRecord(loaderRef)
      }
      if (!appendPluginRecordFn && typeof ctx.get === 'function') {
        appendPluginRecordFn = findAppendPluginRecord(ctx.get('loader'))
      }
      // Strictly write via DSH's official ignorable plugin-record API; NEVER call
      // `session.append()` with a custom event type because non-ignorable unknown
      // events cause DSH's fail-closed persistence reader to reject the session log.
      if (typeof appendPluginRecordFn === 'function') {
        appendPluginRecordFn(session, WIDGET_TOGGLE_EVENT, { enabled: next })
        localCache.delete(session)
      } else {
        localCache.set(session, next)
        if (ctx.logger && typeof ctx.logger.warn === 'function') {
          ctx.logger.warn(
            'dsh-interactive-widget: appendPluginRecord unavailable; kept widget toggle in memory only to protect session log compatibility',
          )
        }
      }
    }
    return { prev, next, changed: prev !== next }
  }

  const registerCommand = (cmdCtx) => {
    cmdCtx.commands.register({
      name: WIDGET_COMMAND_NAME,
      description: '在聊天模式下开启或关闭内联交互小组件',
      input: { hint: '[on|off|toggle]' },
      handler({ agent, rawInput }) {
        if (!agent || !agent.session) {
          return { kind: 'error', text: 'Widget toggle requires an active session.' }
        }
        if (!isChatPreset(agent, agent.session)) {
          return {
            kind: 'error',
            text: '交互小组件为「聊天模式」专属插件，请新建或切换到聊天模式会话后使用。',
          }
        }
        const action = parseWidgetCommandInput(rawInput)
        const target = action === 'toggle' ? !isWidgetEnabled(agent.session) : action === 'on'
        const { changed } = setEnabled(agent.session, target)
        if (target) {
          return {
            kind: 'success',
            text: changed ? '已开启当前聊天会话的交互小组件。' : '当前聊天会话的交互小组件已处于开启状态。',
          }
        }
        return {
          kind: 'success',
          text: changed
            ? '已暂时关闭当前聊天会话的交互小组件（历史组件仍可交互，输入 /widget on 可重新开启）。'
            : '当前聊天会话的交互小组件已处于关闭状态。',
        }
      },
    })
  }

  if (typeof ctx.inject === 'function') {
    ctx.inject(['commands'], registerCommand)
  } else if (ctx.commands && typeof ctx.commands.register === 'function') {
    registerCommand(ctx)
  }

  return { isChatPreset, isWidgetEnabled, shouldInjectFor, setEnabled }
}
