/**
 * dsh-interactive-widget — DeepSeek Harness client bundle.
 *
 * Build output of scripts/build.mjs; edit src/ and rebuild.
 *
 * Integrates strictly via documented DSH extension points:
 *   - `ctx.slots.inject('tool.call.toolview', ...)` with key `render_widget`
 *   - One plugin-owned `<style>` element released with the plugin fiber
 *   - Host React provided by `window.__ModuleLoader__`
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
    const TOOL_NAME = "render_widget"
    const MESSAGE_CHANNEL = "dsh-interactive-widget:v1"
    const MIN_HEIGHT = 80
    const MAX_HEIGHT = 1600
    const DEFAULT_HEIGHT = 320
    const CSS = "/* dsh-interactive-widget — native-aligned card chrome for DeepSeek Harness */\n\n.dsh-widget-card {\n  margin: 6px 0;\n  border-radius: 12px;\n  border: 1px solid var(--dsw-alias-border-l2, var(--dsw-alias-border-primary, rgba(128, 128, 128, 0.22)));\n  background: var(--dsw-alias-bg-layer-1, var(--dsw-alias-bg-base, #ffffff));\n  color: var(--dsw-alias-label-primary, #1f2329);\n  overflow: hidden;\n  font-family: var(--dsw-font-family, system-ui, -apple-system, sans-serif);\n  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);\n}\n\n.dsh-widget-header {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  padding: 8px 12px;\n  min-height: 36px;\n  background: var(--dsw-alias-bg-layer-2, rgba(128, 128, 128, 0.06));\n  border-bottom: 1px solid var(--dsw-alias-border-l2, var(--dsw-alias-border-primary, rgba(128, 128, 128, 0.16)));\n}\n\n.dsh-widget-card[data-collapsed=\"true\"] .dsh-widget-header {\n  border-bottom: none;\n}\n\n.dsh-widget-title-group {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  min-width: 0;\n  flex: 1;\n}\n\n.dsh-widget-dot {\n  width: 8px;\n  height: 8px;\n  border-radius: 999px;\n  flex-shrink: 0;\n  background: var(--dsw-alias-brand-primary, #4d6bfe);\n}\n\n.dsh-widget-dot[data-state=\"running\"] {\n  animation: dsh-widget-pulse 1.2s ease-in-out infinite;\n}\n\n.dsh-widget-dot[data-state=\"error\"] {\n  background: var(--dsw-alias-state-error-primary, #d93025);\n}\n\n@keyframes dsh-widget-pulse {\n  0%, 100% { opacity: 1; transform: scale(1); }\n  50% { opacity: 0.45; transform: scale(0.85); }\n}\n\n.dsh-widget-title {\n  font-size: 13px;\n  font-weight: 600;\n  line-height: 1.3;\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n\n.dsh-widget-badge {\n  font-size: 11px;\n  line-height: 1;\n  padding: 2px 6px;\n  border-radius: 999px;\n  color: var(--dsw-alias-label-secondary, #646a73);\n  background: var(--dsw-alias-interactive-bg-hover, rgba(128, 128, 128, 0.12));\n  flex-shrink: 0;\n}\n\n.dsh-widget-actions {\n  display: flex;\n  align-items: center;\n  gap: 4px;\n  flex-shrink: 0;\n}\n\n.dsh-widget-btn {\n  appearance: none;\n  border: 1px solid transparent;\n  background: transparent;\n  color: var(--dsw-alias-label-secondary, #646a73);\n  font-size: 12px;\n  line-height: 1;\n  padding: 4px 8px;\n  border-radius: 6px;\n  cursor: pointer;\n  transition: background-color 120ms ease, color 120ms ease, border-color 120ms ease;\n}\n\n.dsh-widget-btn:hover {\n  background: var(--dsw-alias-interactive-bg-hover, rgba(128, 128, 128, 0.12));\n  color: var(--dsw-alias-label-primary, #1f2329);\n}\n\n.dsh-widget-btn[data-active=\"true\"] {\n  background: var(--dsw-alias-interactive-bg-hover, rgba(128, 128, 128, 0.16));\n  color: var(--dsw-alias-brand-primary, #4d6bfe);\n}\n\n.dsh-widget-body {\n  position: relative;\n  background: var(--dsw-alias-bg-base, #ffffff);\n}\n\n.dsh-widget-iframe {\n  display: block;\n  width: 100%;\n  border: 0;\n  background: transparent;\n  transition: height 120ms ease-out;\n}\n\n.dsh-widget-placeholder {\n  padding: 16px;\n  font-size: 13px;\n  color: var(--dsw-alias-label-secondary, #646a73);\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 12px;\n}\n\n.dsh-widget-error {\n  padding: 12px 14px;\n  font-size: 12px;\n  color: var(--dsw-alias-state-error-primary, #d93025);\n  background: rgba(217, 48, 37, 0.06);\n  white-space: pre-wrap;\n  word-break: break-word;\n  font-family: var(--ds-font-family-code, ui-monospace, monospace);\n}\n\n.dsh-widget-runtime-banner {\n  padding: 6px 12px;\n  font-size: 12px;\n  color: var(--dsw-alias-state-warning-primary, #b26a00);\n  background: rgba(178, 106, 0, 0.08);\n  border-top: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.16));\n}\n\n.dsh-widget-source-panel {\n  border-top: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.16));\n  background: var(--dsw-alias-bg-layer-2, rgba(128, 128, 128, 0.05));\n}\n\n.dsh-widget-source-bar {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  padding: 6px 12px;\n  font-size: 11px;\n  color: var(--dsw-alias-label-secondary, #646a73);\n  border-bottom: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.12));\n}\n\n.dsh-widget-source-code {\n  margin: 0;\n  padding: 10px 12px;\n  max-height: 260px;\n  overflow: auto;\n  font-size: 12px;\n  line-height: 1.45;\n  font-family: var(--ds-font-family-code, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace);\n  color: var(--dsw-alias-label-primary, #1f2329);\n  white-space: pre-wrap;\n  word-break: break-word;\n}\n\n.dsh-widget-summary-line {\n  padding: 6px 12px;\n  font-size: 12px;\n  color: var(--dsw-alias-label-secondary, #646a73);\n  border-top: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.12));\n  background: var(--dsw-alias-bg-layer-1, transparent);\n}\n\n.dsh-widget-modal-backdrop {\n  position: fixed;\n  inset: 0;\n  z-index: 9999;\n  background: rgba(0, 0, 0, 0.56);\n  backdrop-filter: blur(4px);\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  padding: 24px;\n}\n\n.dsh-widget-modal-sheet {\n  width: min(1120px, 94vw);\n  height: min(860px, 88vh);\n  display: flex;\n  flex-direction: column;\n  border-radius: 14px;\n  border: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.25));\n  background: var(--dsw-alias-bg-base, #ffffff);\n  color: var(--dsw-alias-label-primary, #1f2329);\n  overflow: hidden;\n  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.35);\n}\n\n.dsh-widget-modal-body {\n  flex: 1;\n  min-height: 0;\n  overflow: auto;\n  background: var(--dsw-alias-bg-base, #ffffff);\n}\n\n.dsh-widget-modal-body .dsh-widget-iframe {\n  height: 100% !important;\n}\n"

    /**
 * Builds the complete sandboxed HTML document injected into `<iframe srcdoc>`.
 *
 * Security invariants:
 * - Strict Content-Security-Policy blocks external network requests, frames,
 *   and form submissions.
 * - Inline theme tokens mirror the active DSH light/dark palette and update
 *   live via postMessage without reloading the widget state.
 * - ResizeObserver reports intrinsic document height back to the parent via a
 *   per-instance token so the host can fit the iframe cleanly.
 */

const SANDBOX_CSP = [
  "default-src 'none'",
  "script-src 'unsafe-inline'",
  "style-src 'unsafe-inline'",
  'img-src data: blob:',
  'font-src data:',
  "connect-src 'none'",
  "form-action 'none'",
  "base-uri 'none'",
].join('; ')

const DEFAULT_THEME_VARS = {
  scheme: 'light',
  bg: '#ffffff',
  surface: '#f6f7f9',
  text: '#1f2329',
  muted: '#646a73',
  accent: '#4d6bfe',
  border: 'rgba(0, 0, 0, 0.1)',
  font: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  mono: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
}

function safeJsonForScript(value) {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
}

function escapeAttr(value) {
  return String(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
}

/**
 * Build the base CSS defining `--widget-*` variables and readable defaults.
 * @param {Record<string, string>} theme
 */
function buildThemeCss(theme) {
  const t = { ...DEFAULT_THEME_VARS, ...(theme || {}) }
  return [
    ':root {',
    `  color-scheme: ${t.scheme === 'dark' ? 'dark' : 'light'};`,
    `  --widget-bg: ${t.bg};`,
    `  --widget-surface: ${t.surface};`,
    `  --widget-text: ${t.text};`,
    `  --widget-muted: ${t.muted};`,
    `  --widget-accent: ${t.accent};`,
    `  --widget-border: ${t.border};`,
    `  --widget-font: ${t.font};`,
    `  --widget-mono: ${t.mono};`,
    '}',
    '*, *::before, *::after { box-sizing: border-box; }',
    'html, body {',
    '  margin: 0;',
    '  padding: 0;',
    '  background: var(--widget-bg);',
    '  color: var(--widget-text);',
    '  font-family: var(--widget-font);',
    '  font-size: 14px;',
    '  line-height: 1.5;',
    '  overflow-x: auto;',
    '  overflow-y: hidden;',
    '}',
    'body { padding: 14px 16px; }',
    'button, input, select, textarea { font-family: inherit; color: inherit; }',
    'input[type="range"] { accent-color: var(--widget-accent); }',
    'a { color: var(--widget-accent); }',
  ].join('\n')
}

/**
 * Build the inline bridge script that runs inside the sandboxed iframe.
 * @param {{ channel: string, token: string, minHeight: number, maxHeight: number, initialTheme: Record<string, string> }} opts
 */
function buildBridgeScript(opts) {
  const cfg = safeJsonForScript({
    channel: opts.channel,
    token: opts.token,
    minHeight: opts.minHeight,
    maxHeight: opts.maxHeight,
    initialTheme: opts.initialTheme,
  })
  return `(function(){
  var CFG = ${cfg};
  function applyTheme(t) {
    if (!t || typeof t !== 'object') return;
    var root = document.documentElement;
    var scheme = t.scheme === 'dark' ? 'dark' : 'light';
    root.setAttribute('data-theme', scheme);
    root.style.colorScheme = scheme;
    var map = {
      bg: '--widget-bg',
      surface: '--widget-surface',
      text: '--widget-text',
      muted: '--widget-muted',
      accent: '--widget-accent',
      border: '--widget-border',
      font: '--widget-font',
      mono: '--widget-mono'
    };
    for (var k in map) {
      if (typeof t[k] === 'string' && t[k].trim()) {
        root.style.setProperty(map[k], t[k]);
      }
    }
  }
  applyTheme(CFG.initialTheme);

  var lastHeight = 0;
  var rafId = 0;
  function measureHeight() {
    var body = document.body;
    if (!body) return CFG.minHeight;
    var rect = body.getBoundingClientRect();
    var h = Math.ceil(Math.max(body.scrollHeight, body.offsetHeight, rect.height));
    if (!isFinite(h) || h < CFG.minHeight) h = CFG.minHeight;
    if (h > CFG.maxHeight) h = CFG.maxHeight;
    return h;
  }
  function reportHeight(force) {
    var h = measureHeight();
    if (!force && Math.abs(h - lastHeight) < 2) return;
    lastHeight = h;
    try {
      window.parent.postMessage({
        channel: CFG.channel,
        token: CFG.token,
        type: 'resize',
        height: h
      }, '*');
    } catch (_) {}
  }
  function scheduleReport(force) {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(function() {
      rafId = 0;
      reportHeight(force);
    });
  }

  window.addEventListener('message', function(ev) {
    var d = ev && ev.data;
    if (!d || d.channel !== CFG.channel || d.token !== CFG.token) return;
    if (d.type === 'theme' && d.theme) {
      applyTheme(d.theme);
      scheduleReport(false);
    } else if (d.type === 'ping-height') {
      scheduleReport(true);
    }
  });

  window.addEventListener('error', function(ev) {
    try {
      window.parent.postMessage({
        channel: CFG.channel,
        token: CFG.token,
        type: 'runtime-error',
        message: String((ev && ev.message) || 'Widget script error')
      }, '*');
    } catch (_) {}
  });

  function startObserving() {
    scheduleReport(true);
    if (typeof ResizeObserver === 'function' && document.body) {
      var ro = new ResizeObserver(function() { scheduleReport(false); });
      ro.observe(document.body);
    }
    if (typeof MutationObserver === 'function' && document.body) {
      var mo = new MutationObserver(function() { scheduleReport(false); });
      mo.observe(document.body, { childList: true, subtree: true, attributes: true });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startObserving, { once: true });
  } else {
    startObserving();
  }
  window.addEventListener('load', function() { scheduleReport(true); }, { once: true });
})();`
}

/**
 * Assemble a complete, CSP-protected HTML document for `<iframe srcdoc>`.
 * Supports both HTML fragments and full HTML documents from the model.
 *
 * @param {string} rawHtml
 * @param {{ channel: string, token: string, minHeight: number, maxHeight: number, theme?: Record<string, string> }} opts
 * @returns {string}
 */
function buildSandboxDocument(rawHtml, opts) {
  const html = typeof rawHtml === 'string' ? rawHtml : ''
  const theme = { ...DEFAULT_THEME_VARS, ...(opts.theme || {}) }
  const scheme = theme.scheme === 'dark' ? 'dark' : 'light'

  const headInject = [
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<meta http-equiv="Content-Security-Policy" content="${escapeAttr(SANDBOX_CSP)}">`,
    `<style data-dsh-widget-base="true">\n${buildThemeCss(theme)}\n</style>`,
  ].join('\n')

  const bridgeTag = `<script data-dsh-widget-bridge="true">\n${buildBridgeScript({
    channel: opts.channel,
    token: opts.token,
    minHeight: opts.minHeight,
    maxHeight: opts.maxHeight,
    initialTheme: theme,
  })}\n</script>`

  const isFullDoc = /<html[\s>]/i.test(html)
  if (isFullDoc) {
    let out = html
    if (/<head[\s>]/i.test(out)) {
      out = out.replace(/<head([^>]*)>/i, `<head$1>\n${headInject}`)
    } else {
      out = out.replace(/<html([^>]*)>/i, `<html$1>\n<head>\n${headInject}\n</head>`)
    }
    if (/<\/body>/i.test(out)) {
      out = out.replace(/<\/body>/i, `${bridgeTag}\n</body>`)
    } else if (/<\/html>/i.test(out)) {
      out = out.replace(/<\/html>/i, `${bridgeTag}\n</html>`)
    } else {
      out = `${out}\n${bridgeTag}`
    }
    return out
  }

  return [
    '<!DOCTYPE html>',
    `<html lang="zh-CN" data-theme="${scheme}">`,
    '<head>',
    headInject,
    '</head>',
    '<body>',
    html,
    bridgeTag,
    '</body>',
    '</html>',
  ].join('\n')
}

    function clampHeight(value) {
      if (typeof value !== 'number' || !Number.isFinite(value)) return DEFAULT_HEIGHT
      const rounded = Math.round(value)
      if (rounded < MIN_HEIGHT) return MIN_HEIGHT
      if (rounded > MAX_HEIGHT) return MAX_HEIGHT
      return rounded
    }

    function makeToken(callId) {
      const rand = Math.random().toString(36).slice(2, 10)
      return `${String(callId || 'w')}:${Date.now().toString(36)}:${rand}`
    }

    /** Extract a partial title string from streaming JSON if already available. */
    function extractStreamingTitle(raw) {
      if (typeof raw !== 'string' || !raw) return ''
      const match = /"title"\s*:\s*"((?:\\.|[^"\\])*)"/.exec(raw)
      if (!match) return ''
      try {
        return JSON.parse(`"${match[1]}"`)
      } catch {
        return match[1]
      }
    }

    function readRawArgs(block) {
      if (!block || typeof block !== 'object') return ''
      if (typeof block.argsRaw === 'string') return block.argsRaw
      if (block.call && typeof block.call.argsRaw === 'string') return block.call.argsRaw
      if (block.args && typeof block.args.raw === 'string') return block.args.raw
      return ''
    }

    function parsePayload(block) {
      // 1. Prefer durable presentation metadata attached by Host `output.presentationMeta`
      if (block && typeof block === 'object' && block.meta && typeof block.meta === 'object') {
        const meta = block.meta
        if (typeof meta.html === 'string' && meta.html.trim()) {
          return {
            title: typeof meta.title === 'string' && meta.title.trim() ? meta.title.trim() : 'Interactive Widget',
            summary: typeof meta.summary === 'string' ? meta.summary.trim() : '',
            html: meta.html,
            height: clampHeight(meta.height),
          }
        }
      }

      // 2. Fall back to recorded raw tool arguments
      const raw = readRawArgs(block)
      if (raw) {
        try {
          const parsed = JSON.parse(raw)
          if (parsed && typeof parsed === 'object' && typeof parsed.html === 'string' && parsed.html.trim()) {
            return {
              title: typeof parsed.title === 'string' && parsed.title.trim() ? parsed.title.trim() : 'Interactive Widget',
              summary: typeof parsed.summary === 'string' ? parsed.summary.trim() : '',
              html: parsed.html,
              height: clampHeight(parsed.height),
            }
          }
        } catch {
          // Partial or malformed JSON handled by caller
        }
      }
      return null
    }

    function formatErrorDetails(block) {
      if (!block || typeof block !== 'object') return 'Widget rendering failed.'
      if (Array.isArray(block.content) && block.content.length > 0) {
        const text = block.content
          .map((item) => (item && item.type === 'text' ? item.text : JSON.stringify(item)))
          .join('\n')
          .trim()
        if (text) return text
      }
      if (block.error && typeof block.error === 'object') {
        const parts = [block.error.name, block.error.code, block.error.reason].filter(Boolean)
        if (parts.length > 0) return parts.join(': ')
      }
      return 'Widget execution returned an error.'
    }

    /** Sample current DSH CSS variables and color scheme from document.body. */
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
      return {
        scheme: isDark ? 'dark' : 'light',
        bg: pick(['--dsw-alias-bg-base', '--dsw-alias-bg-layer-1'], isDark ? '#1e1f22' : '#ffffff'),
        surface: pick(['--dsw-alias-bg-layer-2', '--dsw-alias-bg-layer-1'], isDark ? '#2b2d31' : '#f6f7f9'),
        text: pick(['--dsw-alias-label-primary'], isDark ? '#e6e8eb' : '#1f2329'),
        muted: pick(['--dsw-alias-label-secondary', '--dsw-alias-label-tertiary'], isDark ? '#9ea4b0' : '#646a73'),
        accent: pick(['--dsw-alias-brand-primary'], '#4d6bfe'),
        border: pick(['--dsw-alias-border-l2', '--dsw-alias-border-primary'], isDark ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.12)'),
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

    function SandboxFrame({ html, initialHeight, callId, resetCount, theme, onRuntimeError, fullHeight }) {
      const iframeRef = useRef(null)
      const [height, setHeight] = useState(() => clampHeight(initialHeight))
      const token = useMemo(() => makeToken(`${callId}-${resetCount}`), [callId, resetCount])

      // Keep the initial theme stable per mount/reset so theme toggles update
      // via postMessage without resetting user slider/input state inside the iframe.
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

      // Push live theme updates to the mounted iframe without reloading it.
      useEffect(() => {
        const win = iframeRef.current && iframeRef.current.contentWindow
        if (!win) return
        try {
          win.postMessage({ channel: MESSAGE_CHANNEL, token, type: 'theme', theme }, '*')
        } catch {
          // Ignore detached iframe
        }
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
        style: fullHeight ? { height: '100%' } : { height: `${height}px` },
      })
    }

    function WidgetToolView(props) {
      const { phase, block, callId, inspect } = props
      const theme = useHostTheme()
      const [collapsed, setCollapsed] = useState(false)
      const [showSource, setShowSource] = useState(false)
      const [fullscreen, setFullscreen] = useState(false)
      const [resetCount, setResetCount] = useState(0)
      const [copied, setCopied] = useState(false)
      const [runtimeError, setRuntimeError] = useState('')

      useEffect(() => {
        if (!fullscreen || typeof window === 'undefined') return undefined
        const onKeyDown = (event) => {
          if (event.key === 'Escape') setFullscreen(false)
        }
        window.addEventListener('keydown', onKeyDown)
        return () => window.removeEventListener('keydown', onKeyDown)
      }, [fullscreen])

      const handleReset = useCallback(() => {
        setRuntimeError('')
        setResetCount((n) => n + 1)
      }, [])

      // 1. Streaming / preparing phase
      if (phase === 'preparing') {
        const raw = readRawArgs(block)
        const streamingTitle = extractStreamingTitle(raw) || '正在生成交互组件…'
        const chars = raw ? raw.length : 0
        return h('div', {
          className: 'dsh-widget-card',
          'data-tool': TOOL_NAME,
          'data-state': 'preparing',
        },
          h('div', { className: 'dsh-widget-header' },
            h('div', { className: 'dsh-widget-title-group' },
              h('span', { className: 'dsh-widget-dot', 'data-state': 'running' }),
              h('span', { className: 'dsh-widget-title' }, streamingTitle),
              h('span', { className: 'dsh-widget-badge' }, 'Widget'),
            ),
          ),
          h('div', { className: 'dsh-widget-placeholder' },
            h('span', null, '正在构建交互界面…'),
            chars > 0 ? h('span', null, `${chars} 字符`) : null,
          ),
        )
      }

      const settled = phase === 'result' || Boolean(block && 'kind' in block)
      const isStopped = settled && block?.error?.code === 'interrupted'
      const isError = settled && Boolean(block?.isError)
      const payload = parsePayload(block)

      // 2. Running phase (tool invoked, waiting for execution settle)
      if (!settled) {
        const pendingTitle = (payload && payload.title) || extractStreamingTitle(readRawArgs(block)) || '正在加载交互组件…'
        return h('div', {
          className: 'dsh-widget-card',
          'data-tool': TOOL_NAME,
          'data-state': 'running',
        },
          h('div', { className: 'dsh-widget-header' },
            h('div', { className: 'dsh-widget-title-group' },
              h('span', { className: 'dsh-widget-dot', 'data-state': 'running' }),
              h('span', { className: 'dsh-widget-title' }, pendingTitle),
              h('span', { className: 'dsh-widget-badge' }, 'Widget'),
            ),
          ),
          h('div', { className: 'dsh-widget-placeholder' },
            h('span', null, '校验并挂载沙箱组件中…'),
          ),
        )
      }

      // 3. Error / interrupted / missing HTML fallback
      if (isError || isStopped || !payload) {
        const errTitle = (payload && payload.title) || (isStopped ? '交互组件已停止' : '交互组件渲染失败')
        return h('div', {
          className: 'dsh-widget-card',
          'data-tool': TOOL_NAME,
          'data-state': isStopped ? 'stopped' : 'error',
        },
          h('div', { className: 'dsh-widget-header' },
            h('div', { className: 'dsh-widget-title-group' },
              h('span', { className: 'dsh-widget-dot', 'data-state': 'error' }),
              h('span', { className: 'dsh-widget-title' }, errTitle),
              h('span', { className: 'dsh-widget-badge' }, isStopped ? '已停止' : '错误'),
            ),
            inspect ? h('div', { className: 'dsh-widget-actions' },
              h('button', { type: 'button', className: 'dsh-widget-btn', onClick: inspect }, '检查'),
            ) : null,
          ),
          h('div', { className: 'dsh-widget-error' }, formatErrorDetails(block)),
        )
      }

      const handleCopySource = () => {
        if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(payload.html).then(() => {
            setCopied(true)
            setTimeout(() => setCopied(false), 1600)
          }).catch(() => {})
        }
      }

      return h(React.Fragment, null,
        h('div', {
          className: 'dsh-widget-card',
          'data-tool': TOOL_NAME,
          'data-state': 'ok',
          'data-collapsed': collapsed ? 'true' : 'false',
        },
          h('div', { className: 'dsh-widget-header' },
            h('div', { className: 'dsh-widget-title-group' },
              h('span', { className: 'dsh-widget-dot', 'data-state': 'ok' }),
              h('span', { className: 'dsh-widget-title', title: payload.title }, payload.title),
              h('span', { className: 'dsh-widget-badge' }, 'Widget'),
            ),
            h('div', { className: 'dsh-widget-actions' },
              h('button', {
                type: 'button',
                className: 'dsh-widget-btn',
                onClick: handleReset,
                title: '重置交互状态',
              }, '重置'),
              h('button', {
                type: 'button',
                className: 'dsh-widget-btn',
                'data-active': showSource ? 'true' : 'false',
                onClick: () => setShowSource((v) => !v),
                title: '查看或隐藏 HTML 源码',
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
          !collapsed ? h('div', { className: 'dsh-widget-body' },
            h(SandboxFrame, {
              html: payload.html,
              initialHeight: payload.height,
              callId,
              resetCount,
              theme,
              onRuntimeError: setRuntimeError,
              fullHeight: false,
            }),
            runtimeError ? h('div', { className: 'dsh-widget-runtime-banner' }, `脚本提示：${runtimeError}`) : null,
          ) : null,
          collapsed && payload.summary ? h('div', { className: 'dsh-widget-summary-line' }, payload.summary) : null,
          showSource ? h('div', { className: 'dsh-widget-source-panel' },
            h('div', { className: 'dsh-widget-source-bar' },
              h('span', null, `HTML 源码 (${payload.html.length} 字符)`),
              h('div', { className: 'dsh-widget-actions' },
                h('button', {
                  type: 'button',
                  className: 'dsh-widget-btn',
                  onClick: handleCopySource,
                }, copied ? '已复制' : '复制'),
                inspect ? h('button', {
                  type: 'button',
                  className: 'dsh-widget-btn',
                  onClick: inspect,
                }, '检查调用') : null,
              ),
            ),
            h('pre', { className: 'dsh-widget-source-code' }, payload.html),
          ) : null,
        ),
        fullscreen ? h('div', {
          className: 'dsh-widget-modal-backdrop',
          onClick: (event) => {
            if (event.target === event.currentTarget) setFullscreen(false)
          },
        },
          h('div', { className: 'dsh-widget-modal-sheet' },
            h('div', { className: 'dsh-widget-header' },
              h('div', { className: 'dsh-widget-title-group' },
                h('span', { className: 'dsh-widget-dot', 'data-state': 'ok' }),
                h('span', { className: 'dsh-widget-title' }, payload.title),
                h('span', { className: 'dsh-widget-badge' }, '全屏模式'),
              ),
              h('div', { className: 'dsh-widget-actions' },
                h('button', { type: 'button', className: 'dsh-widget-btn', onClick: handleReset }, '重置'),
                h('button', { type: 'button', className: 'dsh-widget-btn', onClick: () => setFullscreen(false) }, '关闭 (Esc)'),
              ),
            ),
            h('div', { className: 'dsh-widget-modal-body' },
              h(SandboxFrame, {
                html: payload.html,
                initialHeight: payload.height,
                callId: `${callId}-fs`,
                resetCount,
                theme,
                onRuntimeError: setRuntimeError,
                fullHeight: true,
              }),
            ),
          ),
        ) : null,
      )
    }

    const inject = ['slots']

    function apply(ctx) {
      ctx.effect(() => {
        if (typeof document === 'undefined') return () => {}
        const tag = document.createElement('style')
        tag.dataset.plugin = PKG
        tag.dataset.pluginCss = `${PKG}/widget.css`
        tag.textContent = CSS
        document.head.appendChild(tag)
        return () => {
          tag.remove()
        }
      }, 'interactive-widget: stylesheet')

      ctx.slots.inject('tool.call.toolview', () =>
        ctx.slots.register(
          { name: 'tool.call.toolview', key: TOOL_NAME },
          WidgetToolView,
        )
      )
    }

    exports.apply = apply
    exports.inject = inject
    exports.WidgetToolView = WidgetToolView
    exports.buildSandboxDocument = buildSandboxDocument
    return module.exports
  },
})
