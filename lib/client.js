/**
 * dsh-interactive-widget — DeepSeek Harness client bundle.
 *
 * Build output of scripts/build.mjs; edit src/ and rebuild.
 *
 * Integrates strictly via documented DSH extension points:
 *   - `ctx.uiConversation.events.register(...)` collects settled `render_widget`
 *     results per Turn onto `turn.data` (`interactiveWidgets`).
 *   - `conversation.chat.turnTail` renders the full interactive sandboxed
 *     widgets permanently below the final assistant reply (never collapsed into
 *     the thinking / tool-calls drawer).
 *   - `tool.call.toolview` (`key: 'render_widget'`) renders a compact status
 *     row inside the tool-call trace while streaming or when expanded.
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
    const TURN_DATA_KEY = 'interactiveWidgets'
    const MESSAGE_CHANNEL = "dsh-interactive-widget:v1"
    const MIN_HEIGHT = 80
    const MAX_HEIGHT = 1600
    const DEFAULT_HEIGHT = 320
    const CSS = "/* dsh-interactive-widget — native-aligned card chrome for DeepSeek Harness */\n\n.dsh-widget-tail-stack {\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n  margin: 10px 0 6px;\n  isolation: isolate;\n  position: relative;\n  z-index: 1;\n}\n\n.dsh-widget-card {\n  position: relative;\n  isolation: isolate;\n  border-radius: 12px;\n  border: 1px solid var(--dsw-alias-border-l2, var(--dsw-alias-border-primary, rgba(128, 128, 128, 0.24)));\n  background: var(--dsh-widget-card-bg, var(--dsw-alias-bg-base, #ffffff));\n  color: var(--dsw-alias-label-primary, #1f2329);\n  overflow: hidden;\n  font-family: var(--dsw-font-family, system-ui, -apple-system, sans-serif);\n  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.12);\n}\n\n.dsh-widget-header {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  padding: 8px 12px;\n  min-height: 36px;\n  background: var(--dsh-widget-header-bg, var(--dsw-alias-bg-layer-2, rgba(128, 128, 128, 0.08)));\n  border-bottom: 1px solid var(--dsw-alias-border-l2, var(--dsw-alias-border-primary, rgba(128, 128, 128, 0.18)));\n}\n\n.dsh-widget-card[data-collapsed=\"true\"] .dsh-widget-header {\n  border-bottom: none;\n}\n\n.dsh-widget-title-group {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  min-width: 0;\n  flex: 1;\n}\n\n.dsh-widget-dot {\n  width: 8px;\n  height: 8px;\n  border-radius: 999px;\n  flex-shrink: 0;\n  background: var(--dsw-alias-brand-primary, #4d6bfe);\n}\n\n.dsh-widget-dot[data-state=\"running\"] {\n  animation: dsh-widget-pulse 1.2s ease-in-out infinite;\n}\n\n.dsh-widget-dot[data-state=\"error\"] {\n  background: var(--dsw-alias-state-error-primary, #d93025);\n}\n\n@keyframes dsh-widget-pulse {\n  0%, 100% { opacity: 1; transform: scale(1); }\n  50% { opacity: 0.45; transform: scale(0.85); }\n}\n\n.dsh-widget-title {\n  font-size: 13px;\n  font-weight: 600;\n  line-height: 1.3;\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n\n.dsh-widget-badge {\n  font-size: 11px;\n  line-height: 1;\n  padding: 2px 6px;\n  border-radius: 999px;\n  color: var(--dsw-alias-label-secondary, #646a73);\n  background: var(--dsw-alias-interactive-bg-hover, rgba(128, 128, 128, 0.14));\n  flex-shrink: 0;\n}\n\n.dsh-widget-actions {\n  display: flex;\n  align-items: center;\n  gap: 4px;\n  flex-shrink: 0;\n}\n\n.dsh-widget-btn {\n  appearance: none;\n  border: 1px solid transparent;\n  background: transparent;\n  color: var(--dsw-alias-label-secondary, #646a73);\n  font-size: 12px;\n  line-height: 1;\n  padding: 4px 8px;\n  border-radius: 6px;\n  cursor: pointer;\n  transition: background-color 120ms ease, color 120ms ease, border-color 120ms ease;\n}\n\n.dsh-widget-btn:hover {\n  background: var(--dsw-alias-interactive-bg-hover, rgba(128, 128, 128, 0.14));\n  color: var(--dsw-alias-label-primary, #1f2329);\n}\n\n.dsh-widget-btn[data-active=\"true\"] {\n  background: var(--dsw-alias-interactive-bg-hover, rgba(128, 128, 128, 0.18));\n  color: var(--dsw-alias-brand-primary, #4d6bfe);\n}\n\n.dsh-widget-body {\n  position: relative;\n  background: var(--dsh-widget-card-bg, #ffffff);\n  overflow: hidden;\n}\n\n.dsh-widget-iframe {\n  display: block;\n  width: 100%;\n  border: 0;\n  background: var(--dsh-widget-card-bg, #ffffff);\n  transition: height 120ms ease-out;\n}\n\n/* Compact process-trace row inside the collapsible tool-calls section */\n.dsh-widget-trace-row {\n  margin: 4px 0;\n  border-radius: 8px;\n  border: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.18));\n  background: var(--dsw-alias-bg-layer-1, rgba(128, 128, 128, 0.06));\n  color: var(--dsw-alias-label-primary, #1f2329);\n  font-family: var(--dsw-font-family, system-ui, -apple-system, sans-serif);\n  overflow: hidden;\n}\n\n.dsh-widget-trace-head {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  padding: 6px 10px;\n  font-size: 12px;\n}\n\n.dsh-widget-trace-hint {\n  color: var(--dsw-alias-label-secondary, #646a73);\n  font-size: 11px;\n  flex-shrink: 0;\n}\n\n.dsh-widget-error {\n  padding: 10px 12px;\n  font-size: 12px;\n  color: var(--dsw-alias-state-error-primary, #d93025);\n  background: rgba(217, 48, 37, 0.08);\n  border-top: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.14));\n  white-space: pre-wrap;\n  word-break: break-word;\n  font-family: var(--ds-font-family-code, ui-monospace, monospace);\n}\n\n.dsh-widget-runtime-banner {\n  padding: 6px 12px;\n  font-size: 12px;\n  color: var(--dsw-alias-state-warning-primary, #b26a00);\n  background: rgba(178, 106, 0, 0.1);\n  border-top: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.16));\n}\n\n.dsh-widget-source-panel {\n  border-top: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.16));\n  background: var(--dsh-widget-header-bg, rgba(128, 128, 128, 0.06));\n}\n\n.dsh-widget-source-bar {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  padding: 6px 12px;\n  font-size: 11px;\n  color: var(--dsw-alias-label-secondary, #646a73);\n  border-bottom: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.12));\n}\n\n.dsh-widget-source-code {\n  margin: 0;\n  padding: 10px 12px;\n  max-height: 260px;\n  overflow: auto;\n  font-size: 12px;\n  line-height: 1.45;\n  font-family: var(--ds-font-family-code, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace);\n  color: var(--dsw-alias-label-primary, #1f2329);\n  white-space: pre-wrap;\n  word-break: break-word;\n}\n\n.dsh-widget-summary-line {\n  padding: 6px 12px;\n  font-size: 12px;\n  color: var(--dsw-alias-label-secondary, #646a73);\n  border-top: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.12));\n}\n\n.dsh-widget-modal-backdrop {\n  position: fixed;\n  inset: 0;\n  z-index: 9999;\n  background: rgba(0, 0, 0, 0.62);\n  backdrop-filter: blur(4px);\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  padding: 24px;\n}\n\n.dsh-widget-modal-sheet {\n  width: min(1120px, 94vw);\n  height: min(860px, 88vh);\n  display: flex;\n  flex-direction: column;\n  border-radius: 14px;\n  border: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.25));\n  background: var(--dsh-widget-card-bg, #ffffff);\n  color: var(--dsw-alias-label-primary, #1f2329);\n  overflow: hidden;\n  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.4);\n}\n\n.dsh-widget-modal-body {\n  flex: 1;\n  min-height: 0;\n  overflow: auto;\n  background: var(--dsh-widget-card-bg, #ffffff);\n}\n\n.dsh-widget-modal-body .dsh-widget-iframe {\n  height: 100% !important;\n}\n"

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

    function normalizeWidgetRecord(source, callId) {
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

    function parseRawArgsToWidget(raw, callId) {
      if (typeof raw !== 'string' || !raw) return null
      try {
        return normalizeWidgetRecord(JSON.parse(raw), callId)
      } catch {
        return null
      }
    }

    function parseBlockPayload(block) {
      if (!block || typeof block !== 'object') return null
      const callId = block.callId || ''
      if (block.meta && typeof block.meta === 'object') {
        const fromMeta = normalizeWidgetRecord(block.meta, callId)
        if (fromMeta) return fromMeta
      }
      return parseRawArgsToWidget(readRawArgs(block), callId)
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

    /**
     * Guarantee an opaque background color so translucent glass themes or
     * desktop wallpaper plugins never bleed through canvas/SVG widgets.
     */
    function ensureOpaqueColor(raw, fallback) {
      if (typeof raw !== 'string') return fallback
      const val = raw.trim()
      if (!val || val === 'transparent' || val === 'none') return fallback

      // Hex #rgb / #rrggbb / #rrggbbaa
      if (/^#[0-9a-f]{3}$/i.test(val) || /^#[0-9a-f]{6}$/i.test(val)) {
        return val
      }
      if (/^#[0-9a-f]{8}$/i.test(val)) {
        const alpha = parseInt(val.slice(7, 9), 16) / 255
        if (alpha === 0) return fallback
        return alpha < 0.92 ? val.slice(0, 7) : val
      }

      // rgb(r, g, b) or rgba(r, g, b, a) or space-separated rgb(r g b / a)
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

      // Any complex CSS expression like color-mix(...) or var(...) with unknown alpha
      if (/color-mix|alpha|rgba|hsla/i.test(val)) return fallback
      return val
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

    /**
     * Conversation event collector (mirrors ui-deliverables' turn-deliverables):
     * accumulates settled `render_widget` results per Turn and publishes them to
     * `turn.data` so `conversation.chat.turnTail` renders them outside the
     * collapsible thinking/tool-call drawer.
     */
    const widgetTurnDefinition = {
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
        if (event.type === 'tool/ptc-dispatch' && typeof event.data.turn === 'number' && event.data.name === TOOL_NAME) {
          return { id: String(event.data.turn), role: 'update' }
        }
        return null
      },
      start(_context, match) {
        return {
          turn: match.event.data.turn,
          calls: new Map(),
          widgets: [],
        }
      },
      update(context, match) {
        const state = context.state
        if (!state) return state
        const event = match.event

        if (event.type === 'tool/call') {
          if (event.data.name !== TOOL_NAME) return state
          const callId = String(event.data.callId || '')
          const parsed = parseRawArgsToWidget(event.data.arguments, callId)
          if (!parsed) return state
          const calls = new Map(state.calls)
          calls.set(callId, parsed)
          return { ...state, calls }
        }

        if (event.type === 'tool/ptc-dispatch') {
          if (event.data.isError === true) return state
          const callId = String(event.data.subCallId || event.data.callId || '')
          const widget = normalizeWidgetRecord(event.data.meta, callId)
            || normalizeWidgetRecord(event.data.arguments, callId)
          if (!widget) return state
          const filtered = state.widgets.filter((item) => item.callId !== widget.callId)
          return { ...state, widgets: [...filtered, widget] }
        }

        if (event.type !== 'tool/result') return state
        const msg = event.data.message
        if (!msg || msg.isError === true) return state
        const callId = String(msg.source && msg.source.callId !== undefined ? msg.source.callId : '')
        const widget = normalizeWidgetRecord(event.data.meta, callId) || state.calls.get(callId) || null
        if (!widget) return state
        const filtered = state.widgets.filter((item) => item.callId !== widget.callId)
        return { ...state, widgets: [...filtered, widget] }
      },
      buildLocationData(context, scope, previous) {
        if (scope !== 'turn' || !context.state) return null
        if (context.state.widgets.length === 0) return null
        if (previous
          && previous.kind === 'turn'
          && previous.turn === context.state.turn
          && previous.key === TURN_DATA_KEY
          && previous.value
          && previous.value.widgets === context.state.widgets) {
          return previous
        }
        return {
          kind: 'turn',
          turn: context.state.turn,
          key: TURN_DATA_KEY,
          value: { widgets: context.state.widgets },
        }
      },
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
        style: fullHeight
          ? { height: '100%', backgroundColor: theme.bg }
          : { height: `${height}px`, backgroundColor: theme.bg },
      })
    }

    /** Full interactive widget card rendered in `conversation.chat.turnTail`. */
    function WidgetCard({ widget, theme }) {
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

      const handleCopySource = () => {
        if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(widget.html).then(() => {
            setCopied(true)
            setTimeout(() => setCopied(false), 1600)
          }).catch(() => {})
        }
      }

      const cardStyle = {
        '--dsh-widget-card-bg': theme.bg,
        '--dsh-widget-header-bg': theme.surface,
      }

      return h(React.Fragment, null,
        h('div', {
          className: 'dsh-widget-card',
          'data-tool': TOOL_NAME,
          'data-state': 'ok',
          'data-collapsed': collapsed ? 'true' : 'false',
          style: cardStyle,
        },
          h('div', { className: 'dsh-widget-header' },
            h('div', { className: 'dsh-widget-title-group' },
              h('span', { className: 'dsh-widget-dot', 'data-state': 'ok' }),
              h('span', { className: 'dsh-widget-title', title: widget.title }, widget.title),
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
              html: widget.html,
              initialHeight: widget.height,
              callId: widget.callId,
              resetCount,
              theme,
              onRuntimeError: setRuntimeError,
              fullHeight: false,
            }),
            runtimeError ? h('div', { className: 'dsh-widget-runtime-banner' }, `脚本提示：${runtimeError}`) : null,
          ) : null,
          collapsed && widget.summary ? h('div', { className: 'dsh-widget-summary-line' }, widget.summary) : null,
          showSource ? h('div', { className: 'dsh-widget-source-panel' },
            h('div', { className: 'dsh-widget-source-bar' },
              h('span', null, `HTML 源码 (${widget.html.length} 字符)`),
              h('div', { className: 'dsh-widget-actions' },
                h('button', {
                  type: 'button',
                  className: 'dsh-widget-btn',
                  onClick: handleCopySource,
                }, copied ? '已复制' : '复制'),
              ),
            ),
            h('pre', { className: 'dsh-widget-source-code' }, widget.html),
          ) : null,
        ),
        fullscreen ? h('div', {
          className: 'dsh-widget-modal-backdrop',
          onClick: (event) => {
            if (event.target === event.currentTarget) setFullscreen(false)
          },
        },
          h('div', { className: 'dsh-widget-modal-sheet', style: cardStyle },
            h('div', { className: 'dsh-widget-header' },
              h('div', { className: 'dsh-widget-title-group' },
                h('span', { className: 'dsh-widget-dot', 'data-state': 'ok' }),
                h('span', { className: 'dsh-widget-title' }, widget.title),
                h('span', { className: 'dsh-widget-badge' }, '全屏模式'),
              ),
              h('div', { className: 'dsh-widget-actions' },
                h('button', { type: 'button', className: 'dsh-widget-btn', onClick: handleReset }, '重置'),
                h('button', { type: 'button', className: 'dsh-widget-btn', onClick: () => setFullscreen(false) }, '关闭 (Esc)'),
              ),
            ),
            h('div', { className: 'dsh-widget-modal-body' },
              h(SandboxFrame, {
                html: widget.html,
                initialHeight: widget.height,
                callId: `${widget.callId}-fs`,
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

    /** Turn-tail slot entry: renders all widgets produced in the completed Turn. */
    function WidgetTurnTail(props) {
      const turnData = props && props.turn && props.turn.data
        ? props.turn.data.get(TURN_DATA_KEY)
        : undefined
      const widgets = turnData && Array.isArray(turnData.widgets) ? turnData.widgets : []
      const theme = useHostTheme()
      if (widgets.length === 0) return null
      return h('div', {
        className: 'dsh-widget-tail-stack',
        'data-widget-turn-tail': 'true',
      }, widgets.map((widget) => h(WidgetCard, {
        key: widget.callId,
        widget,
        theme,
      })))
    }

    /**
     * Compact process-trace row rendered inside the collapsible tool-call drawer.
     * Deliberately mounts NO iframe so it never collides with folding transitions.
     */
    function WidgetToolView(props) {
      const { phase, block, inspect } = props
      const [showSource, setShowSource] = useState(false)

      if (phase === 'preparing') {
        const raw = readRawArgs(block)
        const title = extractStreamingTitle(raw) || '正在生成交互组件…'
        const chars = raw ? raw.length : 0
        return h('div', { className: 'dsh-widget-trace-row', 'data-tool': TOOL_NAME, 'data-state': 'preparing' },
          h('div', { className: 'dsh-widget-trace-head' },
            h('div', { className: 'dsh-widget-title-group' },
              h('span', { className: 'dsh-widget-dot', 'data-state': 'running' }),
              h('span', { className: 'dsh-widget-title' }, title),
              h('span', { className: 'dsh-widget-badge' }, 'Widget'),
            ),
            h('span', { className: 'dsh-widget-trace-hint' }, chars > 0 ? `生成中 · ${chars} 字符` : '生成中…'),
          ),
        )
      }

      const settled = phase === 'result' || Boolean(block && 'kind' in block)
      const payload = parseBlockPayload(block)

      if (!settled) {
        const title = (payload && payload.title) || extractStreamingTitle(readRawArgs(block)) || '准备交互组件…'
        return h('div', { className: 'dsh-widget-trace-row', 'data-tool': TOOL_NAME, 'data-state': 'running' },
          h('div', { className: 'dsh-widget-trace-head' },
            h('div', { className: 'dsh-widget-title-group' },
              h('span', { className: 'dsh-widget-dot', 'data-state': 'running' }),
              h('span', { className: 'dsh-widget-title' }, title),
              h('span', { className: 'dsh-widget-badge' }, 'Widget'),
            ),
            h('span', { className: 'dsh-widget-trace-hint' }, '校验中…'),
          ),
        )
      }

      const isStopped = Boolean(block && block.error && block.error.code === 'interrupted')
      const isError = Boolean(block && block.isError)
      if (isError || isStopped || !payload) {
        const errTitle = (payload && payload.title) || (isStopped ? '交互组件已停止' : '交互组件渲染失败')
        return h('div', { className: 'dsh-widget-trace-row', 'data-tool': TOOL_NAME, 'data-state': isStopped ? 'stopped' : 'error' },
          h('div', { className: 'dsh-widget-trace-head' },
            h('div', { className: 'dsh-widget-title-group' },
              h('span', { className: 'dsh-widget-dot', 'data-state': 'error' }),
              h('span', { className: 'dsh-widget-title' }, errTitle),
              h('span', { className: 'dsh-widget-badge' }, isStopped ? '已停止' : '错误'),
            ),
            inspect ? h('button', { type: 'button', className: 'dsh-widget-btn', onClick: inspect }, '检查') : null,
          ),
          h('div', { className: 'dsh-widget-error' }, formatErrorDetails(block)),
        )
      }

      return h('div', { className: 'dsh-widget-trace-row', 'data-tool': TOOL_NAME, 'data-state': 'ok' },
        h('div', { className: 'dsh-widget-trace-head' },
          h('div', { className: 'dsh-widget-title-group' },
            h('span', { className: 'dsh-widget-dot', 'data-state': 'ok' }),
            h('span', { className: 'dsh-widget-title', title: payload.title }, payload.title),
            h('span', { className: 'dsh-widget-trace-hint' }, '已展示于回复下方'),
          ),
          h('div', { className: 'dsh-widget-actions' },
            h('button', {
              type: 'button',
              className: 'dsh-widget-btn',
              'data-active': showSource ? 'true' : 'false',
              onClick: () => setShowSource((v) => !v),
            }, showSource ? '收起源码' : '源码'),
            inspect ? h('button', { type: 'button', className: 'dsh-widget-btn', onClick: inspect }, '检查') : null,
          ),
        ),
        showSource ? h('div', { className: 'dsh-widget-source-panel' },
          h('pre', { className: 'dsh-widget-source-code' }, payload.html),
        ) : null,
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
        return () => {
          tag.remove()
        }
      }, 'interactive-widget: stylesheet')

      ctx.effect(() => {
        const dispose = ctx.uiConversation.events.register(widgetTurnDefinition)
        return typeof dispose === 'function' ? dispose : () => {}
      }, 'interactive-widget: turn collector')

      ctx.slots.inject('conversation.chat.turnTail', () =>
        ctx.slots.register(
          { name: 'conversation.chat.turnTail', id: PKG },
          WidgetTurnTail,
        )
      )

      ctx.slots.inject('tool.call.toolview', () =>
        ctx.slots.register(
          { name: 'tool.call.toolview', key: TOOL_NAME },
          WidgetToolView,
        )
      )
    }

    exports.apply = apply
    exports.inject = inject
    exports.widgetTurnDefinition = widgetTurnDefinition
    exports.WidgetTurnTail = WidgetTurnTail
    exports.WidgetToolView = WidgetToolView
    exports.ensureOpaqueColor = ensureOpaqueColor
    exports.buildSandboxDocument = buildSandboxDocument
    return module.exports
  },
})
