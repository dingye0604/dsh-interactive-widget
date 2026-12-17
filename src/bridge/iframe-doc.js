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

export const SANDBOX_CSP = [
  "default-src 'none'",
  "script-src 'unsafe-inline'",
  "style-src 'unsafe-inline'",
  'img-src data: blob:',
  'font-src data:',
  "connect-src 'none'",
  "form-action 'none'",
  "base-uri 'none'",
].join('; ')

export const DEFAULT_THEME_VARS = {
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
export function buildSandboxDocument(rawHtml, opts) {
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
