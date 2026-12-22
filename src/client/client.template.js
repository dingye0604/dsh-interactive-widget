/**
 * dsh-interactive-widget — DeepSeek Harness client bundle.
 *
 * Build output of scripts/build.mjs; edit src/ and rebuild.
 *
 * Primary inline surfaces (`conversation.chat.markdown.fence`):
 *   - `widget`      — native HiDPI declarative engine (plot, polar, chart,
 *                     calculator, quiz, flashcards, timeline, compare)
 *   - `widget-html` — strictly sandboxed HTML/SVG/Canvas/JS fallback
 *
 * Legacy compatibility:
 *   - `uiConversation.events` + `conversation.chat.turnTail` + `tool.call.toolview`
 *     remain mounted read-only so historical `render_widget` sessions continue
 *     rendering cleanly.
 */
window.__ModuleLoader__.load({
  id: 'dsh-interactive-widget',
  factory: (require) => {
    var module = { exports: {} }
    var exports = module.exports
    Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' })

    const React = require('react')
    const { createElement: h, useCallback, useEffect, useMemo, useRef, useState } = React

    const PKG = 'dsh-interactive-widget'
    const TOOL_NAME = __TOOL_NAME__
    const TURN_DATA_KEY = 'interactiveWidgets'
    const STUDY_PROJECTION_KEY = 'studyMode'
    const MESSAGE_CHANNEL = __MESSAGE_CHANNEL__
    const MIN_HEIGHT = __MIN_HEIGHT__
    const MAX_HEIGHT = __MAX_HEIGHT__
    const DEFAULT_HEIGHT = __DEFAULT_HEIGHT__
    const CSS = __CSS__

    __MATH_EXPR_SOURCE__
    __BRIDGE_SOURCE__
    __DECLARATIVE_WIDGETS_SOURCE__

    const { renderDeclarativeBody } = createDeclarativeWidgets(React, {
      compileMathExpression,
      evaluateMathExpression,
    })

    const TYPE_BADGES = {
      plot: '函数 / 波形',
      polar: '极坐标',
      chart: '数据图表',
      calculator: '交互计算器',
      quiz: '交互测验',
      flashcards: '抽认卡',
      timeline: '时间线',
      compare: '对比矩阵',
    }

    function clampHeight(value) {
      if (typeof value !== 'number' || !Number.isFinite(value)) return DEFAULT_HEIGHT
      const rounded = Math.round(value)
      if (rounded < MIN_HEIGHT) return MIN_HEIGHT
      if (rounded > MAX_HEIGHT) return MAX_HEIGHT
      return rounded
    }

    function makeToken(seed) {
      const rand = Math.random().toString(36).slice(2, 10)
      return `${String(seed || 'w')}:${Date.now().toString(36)}:${rand}`
    }

    function extractStreamingField(raw, field) {
      if (typeof raw !== 'string' || !raw) return ''
      const re = new RegExp(`"${field}"\\s*:\\s*"((?:\\\\.|[^"\\\\])*)"`)
      const match = re.exec(raw)
      if (!match) return ''
      try {
        return JSON.parse(`"${match[1]}"`)
      } catch {
        return match[1]
      }
    }

    function parseHtmlHeaderMeta(code) {
      let title = '交互演示'
      let height = DEFAULT_HEIGHT
      if (typeof code !== 'string') return { title, height }
      const comment = /^\s*<!--([\s\S]*?)-->/.exec(code)
      if (comment) {
        const body = comment[1]
        const tMatch = /title\s*:\s*([^;\n]+)/i.exec(body)
        if (tMatch && tMatch[1].trim()) title = tMatch[1].trim().slice(0, 120)
        const hMatch = /height\s*:\s*(\d+)/i.exec(body)
        if (hMatch) height = clampHeight(Number(hMatch[1]))
      } else {
        const tagTitle = /<title>([^<]+)<\/title>/i.exec(code)
        if (tagTitle && tagTitle[1].trim()) title = tagTitle[1].trim().slice(0, 120)
      }
      return { title, height }
    }

    /**
     * Guarantee an opaque background color so translucent glass themes or
     * desktop wallpaper plugins never bleed through widgets.
     */
    function ensureOpaqueColor(raw, fallback) {
      if (typeof raw !== 'string') return fallback
      const val = raw.trim()
      if (!val || val === 'transparent' || val === 'none') return fallback

      if (/^#[0-9a-f]{3}$/i.test(val) || /^#[0-9a-f]{6}$/i.test(val)) {
        return val
      }
      if (/^#[0-9a-f]{8}$/i.test(val)) {
        const alpha = parseInt(val.slice(7, 9), 16) / 255
        if (alpha === 0) return fallback
        return alpha < 0.92 ? val.slice(0, 7) : val
      }

      const rgbaMatch = /^rgba?\(\s*([\d.]+)\s*[,\s]\s*([\d.]+)\s*[,\s]\s*([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/i.exec(val)
      if (rgbaMatch) {
        const r = Math.round(Number(rgbaMatch[1]))
        const g = Math.round(Number(rgbaMatch[2]))
        const b = Math.round(Number(rgbaMatch[3]))
        let a = 1
        if (rgbaMatch[4] !== undefined) {
          a = rgbaMatch[4].endsWith('%') ? parseFloat(rgbaMatch[4]) / 100 : parseFloat(rgbaMatch[4])
        }
        if (!Number.isFinite(a) || a <= 0.02) return fallback
        return a < 0.95 ? `rgb(${r}, ${g}, ${b})` : val
      }

      if (/color-mix|alpha|rgba|hsla/i.test(val)) return fallback
      return val
    }

    function readHostTheme() {
      if (typeof document === 'undefined' || typeof getComputedStyle !== 'function') {
        return { ...DEFAULT_THEME_VARS }
      }
      const body = document.body || document.documentElement
      const cs = getComputedStyle(body)
      const isDark = Boolean(
        body.hasAttribute('data-ds-dark-theme')
        || document.documentElement.getAttribute('data-theme') === 'dark'
        || cs.colorScheme === 'dark'
      )
      const pick = (names, fallback) => {
        for (let i = 0; i < names.length; i++) {
          const v = cs.getPropertyValue(names[i]).trim()
          if (v) return v
        }
        return fallback
      }
      const solidBgFallback = isDark ? '#232321' : '#ffffff'
      const solidSurfaceFallback = isDark ? '#2d2d2b' : '#f5f5f3'
      const rawBg = pick(['--dsw-alias-bg-base', '--dsw-alias-bg-layer-1'], solidBgFallback)
      const rawSurface = pick(['--dsw-alias-bg-layer-2', '--dsw-alias-bg-layer-1'], solidSurfaceFallback)
      return {
        scheme: isDark ? 'dark' : 'light',
        bg: ensureOpaqueColor(rawBg, solidBgFallback),
        surface: ensureOpaqueColor(rawSurface, solidSurfaceFallback),
        text: pick(['--dsw-alias-label-primary'], isDark ? '#ecece9' : '#1f2329'),
        muted: pick(['--dsw-alias-label-secondary', '--dsw-alias-label-tertiary'], isDark ? '#a6a6a0' : '#646a73'),
        accent: pick(['--dsw-alias-brand-primary'], '#4d6bfe'),
        border: pick(['--dsw-alias-border-l2', '--dsw-alias-border-primary'], isDark ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.12)'),
        font: pick(['--dsw-font-family'], DEFAULT_THEME_VARS.font),
        mono: pick(['--ds-font-family-code'], DEFAULT_THEME_VARS.mono),
      }
    }

    function useHostTheme() {
      const [theme, setTheme] = useState(readHostTheme)
      useEffect(() => {
        if (typeof document === 'undefined') return undefined
        const refresh = () => setTheme(readHostTheme())
        const observer = typeof MutationObserver === 'function'
          ? new MutationObserver(refresh)
          : null
        if (observer) {
          if (document.body) {
            observer.observe(document.body, {
              attributes: true,
              attributeFilter: ['data-ds-dark-theme', 'style', 'class', 'data-absolutely', 'data-absolutely-solid'],
            })
          }
          observer.observe(document.documentElement, {
            attributes: true,
            attributeFilter: ['data-theme', 'style', 'class'],
          })
        }
        const mql = typeof window !== 'undefined' && typeof window.matchMedia === 'function'
          ? window.matchMedia('(prefers-color-scheme: dark)')
          : null
        if (mql && typeof mql.addEventListener === 'function') {
          mql.addEventListener('change', refresh)
        }
        return () => {
          if (observer) observer.disconnect()
          if (mql && typeof mql.removeEventListener === 'function') {
            mql.removeEventListener('change', refresh)
          }
        }
      }, [])
      return theme
    }

    function themeCardStyle(theme) {
      return {
        '--dsh-widget-card-bg': theme.bg,
        '--dsh-widget-header-bg': theme.surface,
        '--dsh-widget-text': theme.text,
        '--dsh-widget-muted': theme.muted,
        '--dsh-widget-accent': theme.accent,
      }
    }

    /* ----------------------------------------------------------------------
     * Sandboxed iframe renderer (used by ```widget-html and legacy history)
     * ---------------------------------------------------------------------- */
    function SandboxFrame({ html, initialHeight, callId, resetCount, theme, onRuntimeError, fullHeight }) {
      const iframeRef = useRef(null)
      const [height, setHeight] = useState(() => clampHeight(initialHeight))
      const token = useMemo(() => makeToken(`${callId}-${resetCount}`), [callId, resetCount])

      const initialThemeRef = useRef(theme)
      useEffect(() => {
        initialThemeRef.current = theme
      }, [html, resetCount])

      const srcDoc = useMemo(() => buildSandboxDocument(html, {
        channel: MESSAGE_CHANNEL,
        token,
        minHeight: MIN_HEIGHT,
        maxHeight: MAX_HEIGHT,
        theme: initialThemeRef.current,
      }), [html, token])

      useEffect(() => {
        setHeight(clampHeight(initialHeight))
      }, [initialHeight, resetCount])

      useEffect(() => {
        const win = iframeRef.current && iframeRef.current.contentWindow
        if (!win) return
        try {
          win.postMessage({ channel: MESSAGE_CHANNEL, token, type: 'theme', theme }, '*')
        } catch {}
      }, [theme, token])

      useEffect(() => {
        if (typeof window === 'undefined') return undefined
        const onMessage = (event) => {
          const iframe = iframeRef.current
          if (!iframe || event.source !== iframe.contentWindow) return
          const data = event.data
          if (!data || data.channel !== MESSAGE_CHANNEL || data.token !== token) return
          if (data.type === 'resize' && typeof data.height === 'number') {
            setHeight(clampHeight(data.height))
          } else if (data.type === 'runtime-error' && typeof data.message === 'string') {
            if (onRuntimeError) onRuntimeError(data.message)
          }
        }
        window.addEventListener('message', onMessage)
        return () => window.removeEventListener('message', onMessage)
      }, [token, onRuntimeError])

      return h('iframe', {
        ref: iframeRef,
        key: token,
        className: 'dsh-widget-iframe',
        title: `Interactive widget ${callId || ''}`,
        sandbox: 'allow-scripts',
        referrerPolicy: 'no-referrer',
        srcDoc,
        style: fullHeight
          ? { height: '100%', backgroundColor: theme.bg }
          : { height: `${height}px`, backgroundColor: theme.bg },
      })
    }

    /* ----------------------------------------------------------------------
     * Shared card shell for both declarative widgets & sandboxed HTML widgets
     * ---------------------------------------------------------------------- */
    function WidgetShell({ title, subtitle, badge, sourceCode, sourceLabel, theme, onReset, renderBody, summary }) {
      const [collapsed, setCollapsed] = useState(false)
      const [showSource, setShowSource] = useState(false)
      const [fullscreen, setFullscreen] = useState(false)
      const [copied, setCopied] = useState(false)

      useEffect(() => {
        if (!fullscreen || typeof window === 'undefined') return undefined
        const onKeyDown = (event) => {
          if (event.key === 'Escape') setFullscreen(false)
        }
        window.addEventListener('keydown', onKeyDown)
        return () => window.removeEventListener('keydown', onKeyDown)
      }, [fullscreen])

      const handleCopy = () => {
        if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(sourceCode || '').then(() => {
            setCopied(true)
            setTimeout(() => setCopied(false), 1600)
          }).catch(() => {})
        }
      }

      const style = themeCardStyle(theme)

      return h(React.Fragment, null,
        h('div', {
          className: 'dsh-widget-card',
          'data-dsh-widget': 'true',
          'data-collapsed': collapsed ? 'true' : 'false',
          style,
        },
          h('div', { className: 'dsh-widget-header' },
            h('div', { className: 'dsh-widget-title-group' },
              h('span', { className: 'dsh-widget-dot', 'data-state': 'ok' }),
              h('div', { className: 'dsh-widget-title-wrap' },
                h('span', { className: 'dsh-widget-title', title }, title),
                subtitle ? h('span', { className: 'dsh-widget-subtitle', title: subtitle }, subtitle) : null,
              ),
              badge ? h('span', { className: 'dsh-widget-badge' }, badge) : null,
            ),
            h('div', { className: 'dsh-widget-actions' },
              onReset ? h('button', {
                type: 'button',
                className: 'dsh-widget-btn',
                onClick: onReset,
                title: '重置交互状态',
              }, '重置') : null,
              h('button', {
                type: 'button',
                className: 'dsh-widget-btn',
                'data-active': showSource ? 'true' : 'false',
                onClick: () => setShowSource((v) => !v),
                title: '查看或隐藏源码',
              }, '源码'),
              h('button', {
                type: 'button',
                className: 'dsh-widget-btn',
                onClick: () => setFullscreen(true),
                title: '放大全屏预览',
              }, '全屏'),
              h('button', {
                type: 'button',
                className: 'dsh-widget-btn',
                onClick: () => setCollapsed((v) => !v),
                title: collapsed ? '展开组件' : '收起组件',
              }, collapsed ? '展开' : '收起'),
            ),
          ),
          !collapsed ? h('div', { className: 'dsh-widget-body' }, renderBody(false)) : null,
          collapsed && summary ? h('div', { className: 'dsh-widget-summary-line' }, summary) : null,
          showSource ? h('div', { className: 'dsh-widget-source-panel' },
            h('div', { className: 'dsh-widget-source-bar' },
              h('span', null, `${sourceLabel || '源码'} (${(sourceCode || '').length} 字符)`),
              h('div', { className: 'dsh-widget-actions' },
                h('button', { type: 'button', className: 'dsh-widget-btn', onClick: handleCopy }, copied ? '已复制' : '复制'),
              ),
            ),
            h('pre', { className: 'dsh-widget-source-code' }, sourceCode || ''),
          ) : null,
        ),
        fullscreen ? h('div', {
          className: 'dsh-widget-modal-backdrop',
          onClick: (event) => {
            if (event.target === event.currentTarget) setFullscreen(false)
          },
        },
          h('div', { className: 'dsh-widget-modal-sheet', style },
            h('div', { className: 'dsh-widget-header' },
              h('div', { className: 'dsh-widget-title-group' },
                h('span', { className: 'dsh-widget-dot', 'data-state': 'ok' }),
                h('span', { className: 'dsh-widget-title' }, title),
                h('span', { className: 'dsh-widget-badge' }, '全屏模式'),
              ),
              h('div', { className: 'dsh-widget-actions' },
                onReset ? h('button', { type: 'button', className: 'dsh-widget-btn', onClick: onReset }, '重置') : null,
                h('button', { type: 'button', className: 'dsh-widget-btn', onClick: () => setFullscreen(false) }, '关闭 (Esc)'),
              ),
            ),
            h('div', { className: 'dsh-widget-modal-body' }, renderBody(true)),
          ),
        ) : null,
      )
    }

    /* ----------------------------------------------------------------------
     * Primary Fence 1: ```widget (Declarative JSON -> Native React/Canvas)
     * ---------------------------------------------------------------------- */
    function DeclarativeWidgetFence({ code, streaming, children }) {
      const theme = useHostTheme()
      const [resetCount, setResetCount] = useState(0)

      if (streaming) {
        const title = extractStreamingField(code, 'title') || '正在生成交互小组件…'
        const typeKey = extractStreamingField(code, 'type')
        const badge = TYPE_BADGES[typeKey] || 'Widget'
        return h('div', {
          className: 'dsh-widget-card',
          'data-dsh-widget': 'streaming',
          style: themeCardStyle(theme),
        },
          h('div', { className: 'dsh-widget-header' },
            h('div', { className: 'dsh-widget-title-group' },
              h('span', { className: 'dsh-widget-dot', 'data-state': 'running' }),
              h('span', { className: 'dsh-widget-title' }, title),
              h('span', { className: 'dsh-widget-badge' }, badge),
            ),
          ),
          h('div', { className: 'dsh-widget-streaming' },
            h('span', null, '正在构建交互界面…'),
            code ? h('span', null, `${code.length} 字符`) : null,
          ),
        )
      }

      let spec = null
      let parseErr = ''
      try {
        spec = JSON.parse(code)
      } catch (err) {
        parseErr = err && err.message ? err.message : 'Invalid JSON'
      }

      const supported = Boolean(
        spec && typeof spec === 'object' && typeof spec.type === 'string'
        && SUPPORTED_WIDGET_TYPES.includes(spec.type)
      )

      if (!supported) {
        return h('div', { 'data-dsh-widget-fallback': 'true' },
          h('div', { className: 'dsh-widget-fallback-note' },
            parseErr ? `小组件 JSON 解析失败（${parseErr}），已回退为代码块：` : '未识别的小组件类型，已回退为代码块：',
          ),
          children,
        )
      }

      const title = typeof spec.title === 'string' && spec.title.trim() ? spec.title.trim() : '交互小组件'
      const subtitle = typeof spec.subtitle === 'string' && spec.subtitle.trim() ? spec.subtitle.trim() : ''
      const badge = TYPE_BADGES[spec.type] || 'Widget'

      return h(WidgetShell, {
        title,
        subtitle,
        badge,
        sourceCode: code,
        sourceLabel: `Widget JSON · ${spec.type}`,
        theme,
        onReset: () => setResetCount((n) => n + 1),
        renderBody: (fullHeight) => renderDeclarativeBody(spec, theme, `${resetCount}-${fullHeight ? 'fs' : 'in'}`, fullHeight),
      })
    }

    /* ----------------------------------------------------------------------
     * Primary Fence 2: ```widget-html (Sandboxed HTML/SVG/Canvas/JS fallback)
     * ---------------------------------------------------------------------- */
    function HtmlWidgetFence({ code, streaming }) {
      const theme = useHostTheme()
      const [resetCount, setResetCount] = useState(0)
      const [runtimeError, setRuntimeError] = useState('')
      const meta = useMemo(() => parseHtmlHeaderMeta(code), [code])

      if (streaming) {
        return h('div', {
          className: 'dsh-widget-card',
          'data-dsh-widget': 'streaming',
          style: themeCardStyle(theme),
        },
          h('div', { className: 'dsh-widget-header' },
            h('div', { className: 'dsh-widget-title-group' },
              h('span', { className: 'dsh-widget-dot', 'data-state': 'running' }),
              h('span', { className: 'dsh-widget-title' }, meta.title),
              h('span', { className: 'dsh-widget-badge' }, 'HTML 沙箱'),
            ),
          ),
          h('div', { className: 'dsh-widget-streaming' },
            h('span', null, '正在构建交互演示…'),
            code ? h('span', null, `${code.length} 字符`) : null,
          ),
        )
      }

      const handleReset = useCallback(() => {
        setRuntimeError('')
        setResetCount((n) => n + 1)
      }, [])

      return h(WidgetShell, {
        title: meta.title,
        badge: 'HTML 沙箱',
        sourceCode: code,
        sourceLabel: 'HTML 源码',
        theme,
        onReset: handleReset,
        renderBody: (fullHeight) => h(React.Fragment, null,
          h(SandboxFrame, {
            html: code,
            initialHeight: meta.height,
            callId: `fence-${meta.title.length}-${code.length}`,
            resetCount,
            theme,
            onRuntimeError: setRuntimeError,
            fullHeight,
          }),
          runtimeError ? h('div', { className: 'dsh-widget-runtime-banner' }, `脚本提示：${runtimeError}`) : null,
        ),
      })
    }

    /* ----------------------------------------------------------------------
     * Legacy compatibility for historical `render_widget` tool sessions
     * ---------------------------------------------------------------------- */
    function normalizeLegacyWidget(source, callId) {
      if (!source || typeof source !== 'object') return null
      if (typeof source.html !== 'string' || !source.html.trim()) return null
      return {
        callId: String(callId || source.callId || 'widget'),
        title: typeof source.title === 'string' && source.title.trim() ? source.title.trim() : 'Interactive Widget',
        summary: typeof source.summary === 'string' ? source.summary.trim() : '',
        html: source.html,
        height: clampHeight(source.height),
      }
    }

    const legacyWidgetTurnDefinition = {
      kind: 'interactive-widgets',
      match(event) {
        if (!event || typeof event !== 'object' || !event.data) return null
        if (event.type === 'turn/start' && typeof event.data.turn === 'number') {
          return { id: String(event.data.turn), role: 'start' }
        }
        if (event.type === 'tool/call' && typeof event.data.turn === 'number') {
          return { id: String(event.data.turn), role: 'update' }
        }
        if (event.type === 'tool/result' && typeof event.data.turn === 'number') {
          if (event.surfaceOp !== undefined && event.surfaceOp !== 'append') return null
          return { id: String(event.data.turn), role: 'update' }
        }
        return null
      },
      start(_context, match) {
        return { turn: match.event.data.turn, calls: new Map(), widgets: [] }
      },
      update(context, match) {
        const state = context.state
        if (!state) return state
        const event = match.event
        if (event.type === 'tool/call') {
          if (event.data.name !== TOOL_NAME) return state
          try {
            const parsed = normalizeLegacyWidget(JSON.parse(event.data.arguments), event.data.callId)
            if (!parsed) return state
            const calls = new Map(state.calls)
            calls.set(parsed.callId, parsed)
            return { ...state, calls }
          } catch {
            return state
          }
        }
        if (event.type !== 'tool/result') return state
        const msg = event.data.message
        if (!msg || msg.isError === true) return state
        const callId = String(msg.source && msg.source.callId !== undefined ? msg.source.callId : '')
        const widget = normalizeLegacyWidget(event.data.meta, callId) || state.calls.get(callId) || null
        if (!widget) return state
        const filtered = state.widgets.filter((item) => item.callId !== widget.callId)
        return { ...state, widgets: [...filtered, widget] }
      },
      buildLocationData(context, scope, previous) {
        if (scope !== 'turn' || !context.state || context.state.widgets.length === 0) return null
        if (previous && previous.kind === 'turn' && previous.turn === context.state.turn
          && previous.key === TURN_DATA_KEY && previous.value && previous.value.widgets === context.state.widgets) {
          return previous
        }
        return { kind: 'turn', turn: context.state.turn, key: TURN_DATA_KEY, value: { widgets: context.state.widgets } }
      },
    }

    function LegacyTurnTail(props) {
      const turnData = props && props.turn && props.turn.data ? props.turn.data.get(TURN_DATA_KEY) : undefined
      const widgets = turnData && Array.isArray(turnData.widgets) ? turnData.widgets : []
      const theme = useHostTheme()
      const [resetCounts, setResetCounts] = useState(() => ({}))
      if (widgets.length === 0) return null
      return h('div', { className: 'dsh-widget-tail-stack', 'data-widget-turn-tail': 'true' },
        widgets.map((w) => h(WidgetShell, {
          key: w.callId,
          title: w.title,
          badge: 'Widget',
          summary: w.summary,
          sourceCode: w.html,
          sourceLabel: 'HTML 源码',
          theme,
          onReset: () => setResetCounts((p) => ({ ...p, [w.callId]: (p[w.callId] || 0) + 1 })),
          renderBody: (fullHeight) => h(SandboxFrame, {
            html: w.html,
            initialHeight: w.height,
            callId: w.callId,
            resetCount: resetCounts[w.callId] || 0,
            theme,
            fullHeight,
          }),
        })),
      )
    }

    function LegacyToolView({ block }) {
      const title = (block && block.meta && block.meta.title) || '历史交互组件'
      return h('div', { className: 'dsh-widget-trace-row', 'data-tool': TOOL_NAME },
        h('div', { className: 'dsh-widget-trace-head' },
          h('div', { className: 'dsh-widget-title-group' },
            h('span', { className: 'dsh-widget-dot', 'data-state': 'ok' }),
            h('span', { className: 'dsh-widget-title' }, title),
            h('span', { className: 'dsh-widget-trace-hint' }, '已展示于回复下方'),
          ),
        ),
      )
    }

    /* ----------------------------------------------------------------------
     * Study Mode UI controls: sidebar button + composer toggle chip
     * ---------------------------------------------------------------------- */
    function StudyModeIcon({ size }) {
      const s = size || 16
      return h('svg', {
        width: s,
        height: s,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.85,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': 'true',
      },
        h('path', { d: 'M2 6.5A2.5 2.5 0 0 1 4.5 4H10a3 3 0 0 1 3 3v12.5a2 2 0 0 0-2-2H4.5A2.5 2.5 0 0 1 2 15V6.5Z' }),
        h('path', { d: 'M22 6.5A2.5 2.5 0 0 0 19.5 4H14a3 3 0 0 0-3 3v12.5a2 2 0 0 1 2-2h6.5A2.5 2.5 0 0 0 22 15V6.5Z' }),
      )
    }

    function readActiveMainSession(listState) {
      if (!listState || !listState.byId) return null
      const values = Object.values(listState.byId)
      for (let i = 0; i < values.length; i++) {
        const s = values[i]
        if (s && s.retainedBy && (s.retainedBy.mainView || 0) > 0) {
          return s
        }
      }
      return null
    }

    function readStudyActiveFromList(listState, session) {
      if (!listState || !session) return false
      const projEntry = listState.projectionsBySession && listState.projectionsBySession[session.id]
      const fromMap = projEntry && projEntry.values && projEntry.values[STUDY_PROJECTION_KEY]
      if (fromMap && typeof fromMap.active === 'boolean') return fromMap.active
      const fromSummary = session.projectionValues && session.projectionValues[STUDY_PROJECTION_KEY]
      if (fromSummary && typeof fromSummary.active === 'boolean') return fromSummary.active
      return false
    }

    function SidebarStudyButton({ wide, useSessions, toggleStudyMode }) {
      const sessionId = useSessions((snapshot) => {
        const activeSession = readActiveMainSession(snapshot)
        return activeSession ? activeSession.id : undefined
      })
      const active = useSessions((snapshot) => {
        const activeSession = readActiveMainSession(snapshot)
        return readStudyActiveFromList(snapshot, activeSession)
      })
      const [busy, setBusy] = useState(false)
      const [errorTip, setErrorTip] = useState('')

      const onClick = () => {
        if (busy) return
        setBusy(true)
        setErrorTip('')
        Promise.resolve(toggleStudyMode(sessionId, active))
          .then((err) => {
            if (typeof err === 'string' && err) setErrorTip(err)
          })
          .catch((err) => {
            setErrorTip(err && err.message ? err.message : '切换学习模式失败')
          })
          .finally(() => {
            setBusy(false)
          })
      }

      const label = active ? '学习模式（已开启，点击退出）' : '进入学习模式（启用交互小组件）'

      return h('button', {
        type: 'button',
        className: 'dsh-study-sidebar-btn',
        'data-active': active ? 'true' : 'false',
        'data-wide': wide ? 'true' : 'false',
        'aria-pressed': active ? 'true' : 'false',
        'aria-label': label,
        title: errorTip || label,
        disabled: busy,
        onClick,
      },
        h('span', { className: 'dsh-study-sidebar-lead' },
          h(StudyModeIcon, { size: wide ? 16 : 18 }),
          wide ? h('span', { className: 'dsh-study-sidebar-label' }, '学习模式') : null,
        ),
        wide
          ? h('span', { className: 'dsh-study-sidebar-pill' },
            active ? h('span', { className: 'dsh-study-dot' }) : null,
            busy ? '切换中' : (active ? '已开启' : '关闭'),
          )
          : (active ? h('span', { className: 'dsh-study-rail-dot', 'aria-hidden': 'true' }) : null),
      )
    }

    function ComposerStudyChip({ useProjection, toggleSessionStudy }) {
      const projection = typeof useProjection === 'function' ? useProjection(STUDY_PROJECTION_KEY) : undefined
      const active = Boolean(projection && projection.active)
      const [busy, setBusy] = useState(false)
      const [errorTip, setErrorTip] = useState('')

      const onClick = () => {
        if (busy) return
        setBusy(true)
        setErrorTip('')
        Promise.resolve(toggleSessionStudy(active))
          .then((err) => {
            if (typeof err === 'string' && err) setErrorTip(err)
          })
          .catch((err) => {
            setErrorTip(err && err.message ? err.message : '切换学习模式失败')
          })
          .finally(() => {
            setBusy(false)
          })
      }

      const tip = errorTip || (active
        ? '学习模式已开启（点击退出，恢复默认模式）'
        : '点击进入学习模式（启用交互小组件与学习伴侣引导）')

      return h('button', {
        type: 'button',
        className: 'dsh-study-composer-chip',
        'data-active': active ? 'true' : 'false',
        'aria-pressed': active ? 'true' : 'false',
        title: tip,
        disabled: busy,
        onClick,
      },
        h(StudyModeIcon, { size: 13 }),
        h('span', null, active ? '学习中' : '学习模式'),
      )
    }

    const inject = ['slots', 'uiConversation']

    function apply(ctx) {
      ctx.effect(() => {
        if (typeof document === 'undefined') return () => {}
        const tag = document.createElement('style')
        tag.dataset.plugin = PKG
        tag.dataset.pluginCss = `${PKG}/widget.css`
        tag.textContent = CSS
        document.head.appendChild(tag)
        return () => { tag.remove() }
      }, 'interactive-widget: stylesheet')

      // Primary inline Markdown fences (always mounted so past widgets stay interactive)
      ctx.slots.inject('conversation.chat.markdown.fence', () =>
        ctx.slots.register(
          { name: 'conversation.chat.markdown.fence', key: 'widget', id: `${PKG}/fence/widget` },
          DeclarativeWidgetFence,
        )
      )
      ctx.slots.inject('conversation.chat.markdown.fence', () =>
        ctx.slots.register(
          { name: 'conversation.chat.markdown.fence', key: 'widget-html', id: `${PKG}/fence/widget-html` },
          HtmlWidgetFence,
        )
      )

      // Study Mode UI controls (activated once sessions + remote.commands are ready)
      const mountStudyControls = (modeCtx) => {
        const execStudy = async (sessionId, targetActive) => {
          const cmd = targetActive ? '/study on' : '/study off'
          const res = await modeCtx.remote.commands.execute(sessionId, cmd, [])
          if (!res || !res.ok) {
            return res && res.error ? `${res.error.message} (${res.error.code})` : 'Failed to toggle study mode'
          }
          return null
        }

        const waitForMainSession = (timeoutMs) => new Promise((resolve) => {
          const existing = readActiveMainSession(modeCtx.sessions.list.getSnapshot())
          if (existing) {
            resolve(existing.id)
            return
          }
          let done = false
          let unsub = null
          const timer = setTimeout(() => {
            if (done) return
            done = true
            if (typeof unsub === 'function') unsub()
            resolve(undefined)
          }, timeoutMs)
          unsub = modeCtx.sessions.list.subscribe(() => {
            if (done) return
            const found = readActiveMainSession(modeCtx.sessions.list.getSnapshot())
            if (found) {
              done = true
              clearTimeout(timer)
              if (typeof unsub === 'function') unsub()
              resolve(found.id)
            }
          })
        })

        modeCtx.slots.inject('sidebar.footer.action', () =>
          modeCtx.slots.register({
            name: 'sidebar.footer.action',
            id: `${PKG}/sidebar/study-mode`,
            inject: () => ({
              toggleStudyMode: async (sessionId, currentActive) => {
                const layout = modeCtx.get && modeCtx.get('layout')
                if (layout && typeof layout.selectPanel === 'function') {
                  layout.selectPanel('conversation')
                }
                if (sessionId) {
                  return execStudy(sessionId, !currentActive)
                }
                const workspace = modeCtx.get && modeCtx.get('uiWorkspace')
                if (workspace && typeof workspace.startSession === 'function') {
                  workspace.startSession()
                  const createdId = await waitForMainSession(3000)
                  if (createdId) {
                    return execStudy(createdId, true)
                  }
                }
                return '请先打开或新建一个对话会话'
              },
            }),
          }, SidebarStudyButton)
        )

        modeCtx.slots.inject('conversation.input.left', () =>
          modeCtx.slots.register({
            name: 'conversation.input.left',
            id: `${PKG}/composer/study-mode`,
            inject: (sessionId) => ({
              toggleSessionStudy: (currentActive) => execStudy(sessionId, !currentActive),
            }),
          }, ComposerStudyChip)
        )
      }

      if (typeof ctx.inject === 'function') {
        ctx.inject(['sessions', 'remote', 'remote.commands'], mountStudyControls)
      } else if (ctx.sessions && ctx.remote && ctx.remote.commands) {
        mountStudyControls(ctx)
      }

      // Read-only legacy compatibility for historical render_widget sessions
      ctx.effect(() => {
        const dispose = ctx.uiConversation.events.register(legacyWidgetTurnDefinition)
        return typeof dispose === 'function' ? dispose : () => {}
      }, 'interactive-widget: legacy turn collector')

      ctx.slots.inject('conversation.chat.turnTail', () =>
        ctx.slots.register(
          { name: 'conversation.chat.turnTail', id: PKG },
          LegacyTurnTail,
        )
      )
      ctx.slots.inject('tool.call.toolview', () =>
        ctx.slots.register(
          { name: 'tool.call.toolview', key: TOOL_NAME },
          LegacyToolView,
        )
      )
    }

    exports.apply = apply
    exports.inject = inject
    exports.DeclarativeWidgetFence = DeclarativeWidgetFence
    exports.HtmlWidgetFence = HtmlWidgetFence
    exports.SidebarStudyButton = SidebarStudyButton
    exports.ComposerStudyChip = ComposerStudyChip
    exports.legacyWidgetTurnDefinition = legacyWidgetTurnDefinition
    exports.LegacyTurnTail = LegacyTurnTail
    exports.ensureOpaqueColor = ensureOpaqueColor
    exports.compileMathExpression = compileMathExpression
    exports.evaluateMathExpression = evaluateMathExpression
    exports.buildSandboxDocument = buildSandboxDocument
    exports.SUPPORTED_WIDGET_TYPES = SUPPORTED_WIDGET_TYPES
    return module.exports
  },
})
