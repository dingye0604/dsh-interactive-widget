/**
 * dsh-interactive-widget — DeepSeek Harness client bundle.
 *
 * Build output of scripts/build.mjs; edit src/ and rebuild.
 *
 * Primary inline surfaces (`conversation.chat.markdown.fence`):
 *   - `widget`      — native HiDPI declarative engine (plot, polar, chart,
 *                     calculator, quiz, flashcards, timeline, compare, diagram)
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
    const TOOL_NAME = "render_widget"
    const TURN_DATA_KEY = 'interactiveWidgets'
    const CHAT_PRESET_ID = 'chat'
    const WIDGET_PROJECTION_KEY = 'chatWidgets'
    const MESSAGE_CHANNEL = "dsh-interactive-widget:v1"
    const MIN_HEIGHT = 80
    const MAX_HEIGHT = 1600
    const DEFAULT_HEIGHT = 320
    const CSS = "/* dsh-interactive-widget — native-aligned card chrome & declarative widget styles */\n\n.dsh-widget-tail-stack {\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n  margin: 10px 0 6px;\n  isolation: isolate;\n  position: relative;\n  z-index: 1;\n}\n\n.dsh-widget-card {\n  position: relative;\n  isolation: isolate;\n  margin: 10px 0;\n  border-radius: 12px;\n  border: 1px solid var(--dsw-alias-border-l2, var(--dsw-alias-border-primary, rgba(128, 128, 128, 0.24)));\n  background: var(--dsh-widget-card-bg, var(--dsw-alias-bg-base, #ffffff));\n  color: var(--dsh-widget-text, var(--dsw-alias-label-primary, #1f2329));\n  overflow: hidden;\n  font-family: var(--dsw-font-family, system-ui, -apple-system, sans-serif);\n  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);\n}\n\n.dsh-widget-header {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  padding: 8px 12px;\n  min-height: 38px;\n  background: var(--dsh-widget-header-bg, var(--dsw-alias-bg-layer-2, rgba(128, 128, 128, 0.08)));\n  border-bottom: 1px solid var(--dsw-alias-border-l2, var(--dsw-alias-border-primary, rgba(128, 128, 128, 0.18)));\n}\n\n.dsh-widget-card[data-collapsed=\"true\"] .dsh-widget-header {\n  border-bottom: none;\n}\n\n.dsh-widget-title-group {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  min-width: 0;\n  flex: 1;\n}\n\n.dsh-widget-dot {\n  width: 8px;\n  height: 8px;\n  border-radius: 999px;\n  flex-shrink: 0;\n  background: var(--dsh-widget-accent, var(--dsw-alias-brand-primary, #4d6bfe));\n}\n\n.dsh-widget-dot[data-state=\"running\"] {\n  animation: dsh-widget-pulse 1.2s ease-in-out infinite;\n}\n\n.dsh-widget-dot[data-state=\"error\"] {\n  background: var(--dsw-alias-state-error-primary, #d93025);\n}\n\n@keyframes dsh-widget-pulse {\n  0%, 100% { opacity: 1; transform: scale(1); }\n  50% { opacity: 0.45; transform: scale(0.85); }\n}\n\n.dsh-widget-title-wrap {\n  min-width: 0;\n  display: flex;\n  flex-direction: column;\n  gap: 1px;\n}\n\n.dsh-widget-title {\n  font-size: 13px;\n  font-weight: 600;\n  line-height: 1.3;\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n\n.dsh-widget-subtitle {\n  font-size: 11px;\n  color: var(--dsh-widget-muted, var(--dsw-alias-label-secondary, #646a73));\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n\n.dsh-widget-badge {\n  font-size: 11px;\n  line-height: 1;\n  padding: 2px 7px;\n  border-radius: 999px;\n  color: var(--dsh-widget-muted, var(--dsw-alias-label-secondary, #646a73));\n  background: var(--dsw-alias-interactive-bg-hover, rgba(128, 128, 128, 0.14));\n  flex-shrink: 0;\n}\n\n.dsh-widget-actions {\n  display: flex;\n  align-items: center;\n  gap: 4px;\n  flex-shrink: 0;\n}\n\n.dsh-widget-btn {\n  appearance: none;\n  border: 1px solid transparent;\n  background: transparent;\n  color: var(--dsh-widget-muted, var(--dsw-alias-label-secondary, #646a73));\n  font-size: 12px;\n  line-height: 1;\n  padding: 5px 8px;\n  border-radius: 6px;\n  cursor: pointer;\n  transition: background-color 120ms ease, color 120ms ease, border-color 120ms ease;\n}\n\n.dsh-widget-btn:hover:not(:disabled) {\n  background: var(--dsw-alias-interactive-bg-hover, rgba(128, 128, 128, 0.14));\n  color: var(--dsh-widget-text, var(--dsw-alias-label-primary, #1f2329));\n}\n\n.dsh-widget-btn:disabled {\n  opacity: 0.4;\n  cursor: not-allowed;\n}\n\n.dsh-widget-btn[data-active=\"true\"] {\n  background: var(--dsw-alias-interactive-bg-hover, rgba(128, 128, 128, 0.18));\n  color: var(--dsh-widget-accent, var(--dsw-alias-brand-primary, #4d6bfe));\n}\n\n.dsh-widget-body {\n  position: relative;\n  background: var(--dsh-widget-card-bg, #ffffff);\n  overflow: hidden;\n}\n\n.dsh-widget-iframe {\n  display: block;\n  width: 100%;\n  border: 0;\n  background: var(--dsh-widget-card-bg, #ffffff);\n  transition: height 120ms ease-out;\n}\n\n.dsh-widget-streaming {\n  padding: 16px 14px;\n  font-size: 13px;\n  color: var(--dsh-widget-muted, #646a73);\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 10px;\n}\n\n/* Declarative widget body & shared controls */\n.dsh-w-body {\n  padding: 12px 14px 14px;\n  display: flex;\n  flex-direction: column;\n  gap: 12px;\n  background: var(--dsh-widget-card-bg, #ffffff);\n}\n\n.dsh-w-params {\n  display: grid;\n  grid-template-columns: repeat(auto-fit, minmax(175px, 1fr));\n  gap: 10px 14px;\n  padding: 10px 12px;\n  border-radius: 8px;\n  background: var(--dsh-widget-header-bg, rgba(128, 128, 128, 0.06));\n  border: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.14));\n}\n\n.dsh-w-param {\n  display: flex;\n  flex-direction: column;\n  gap: 5px;\n}\n\n.dsh-w-param-head {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 6px;\n  font-size: 12px;\n}\n\n.dsh-w-param-label {\n  color: var(--dsh-widget-muted, #646a73);\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n\n.dsh-w-param-val {\n  font-family: var(--ds-font-family-code, ui-monospace, monospace);\n  font-weight: 600;\n  font-size: 12px;\n  color: var(--dsh-widget-text, #1f2329);\n  cursor: pointer;\n  flex-shrink: 0;\n}\n\n.dsh-w-param-input-wrap {\n  display: flex;\n  align-items: center;\n  gap: 4px;\n}\n\n.dsh-w-param-num {\n  width: 72px;\n  padding: 2px 6px;\n  font-size: 12px;\n  font-family: var(--ds-font-family-code, ui-monospace, monospace);\n  border-radius: 5px;\n  border: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.25));\n  background: var(--dsh-widget-card-bg, #ffffff);\n  color: var(--dsh-widget-text, #1f2329);\n}\n\n.dsh-w-param-unit {\n  font-size: 11px;\n  color: var(--dsh-widget-muted, #646a73);\n}\n\n.dsh-w-slider {\n  width: 100%;\n  margin: 0;\n  accent-color: var(--dsh-widget-accent, #4d6bfe);\n  cursor: pointer;\n}\n\n.dsh-w-canvas-wrap {\n  position: relative;\n  width: 100%;\n  border-radius: 8px;\n  overflow: hidden;\n  border: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.14));\n  background: var(--dsh-widget-card-bg, #ffffff);\n}\n\n.dsh-w-canvas {\n  display: block;\n  cursor: crosshair;\n}\n\n.dsh-w-tooltip {\n  position: absolute;\n  top: 8px;\n  right: 8px;\n  pointer-events: none;\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 6px 10px;\n  padding: 5px 9px;\n  border-radius: 7px;\n  font-size: 11px;\n  font-family: var(--ds-font-family-code, ui-monospace, monospace);\n  background: var(--dsh-widget-header-bg, rgba(30, 30, 30, 0.92));\n  color: var(--dsh-widget-text, #1f2329);\n  border: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.24));\n  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.18);\n}\n\n.dsh-w-tooltip-x {\n  font-weight: 600;\n}\n\n.dsh-w-tooltip-item {\n  display: inline-flex;\n  align-items: center;\n  gap: 4px;\n}\n\n.dsh-w-legend {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 6px;\n}\n\n.dsh-w-legend-btn,\n.dsh-w-legend-static {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  font-size: 12px;\n  padding: 3px 8px;\n  border-radius: 6px;\n  border: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.18));\n  background: var(--dsh-widget-header-bg, transparent);\n  color: var(--dsh-widget-text, #1f2329);\n}\n\n.dsh-w-legend-btn {\n  cursor: pointer;\n}\n\n.dsh-w-legend-btn[data-hidden=\"true\"] {\n  opacity: 0.4;\n  text-decoration: line-through;\n}\n\n.dsh-w-legend-swatch {\n  width: 9px;\n  height: 9px;\n  border-radius: 999px;\n  display: inline-block;\n  flex-shrink: 0;\n}\n\n.dsh-w-metrics {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 8px;\n}\n\n.dsh-w-metric-pill {\n  display: inline-flex;\n  align-items: baseline;\n  gap: 8px;\n  padding: 6px 10px;\n  border-radius: 8px;\n  background: var(--dsh-widget-header-bg, rgba(128, 128, 128, 0.08));\n  border: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.16));\n  font-size: 12px;\n}\n\n.dsh-w-metric-pill[data-highlight=\"true\"] {\n  border-color: var(--dsh-widget-accent, #4d6bfe);\n}\n\n.dsh-w-metric-label {\n  color: var(--dsh-widget-muted, #646a73);\n}\n\n.dsh-w-metric-value {\n  font-family: var(--ds-font-family-code, ui-monospace, monospace);\n  font-weight: 600;\n}\n\n/* Calculator KPI grid */\n.dsh-w-kpi-grid {\n  display: grid;\n  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));\n  gap: 10px;\n}\n\n.dsh-w-kpi-card {\n  padding: 12px 14px;\n  border-radius: 10px;\n  background: var(--dsh-widget-header-bg, rgba(128, 128, 128, 0.07));\n  border: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.16));\n  display: flex;\n  flex-direction: column;\n  gap: 4px;\n}\n\n.dsh-w-kpi-card[data-highlight=\"true\"] {\n  border-color: var(--dsh-widget-accent, #4d6bfe);\n  box-shadow: inset 0 0 0 1px var(--dsh-widget-accent, #4d6bfe);\n}\n\n.dsh-w-kpi-label {\n  font-size: 12px;\n  color: var(--dsh-widget-muted, #646a73);\n}\n\n.dsh-w-kpi-value {\n  font-size: 20px;\n  font-weight: 700;\n  font-family: var(--ds-font-family-code, ui-monospace, monospace);\n  line-height: 1.25;\n}\n\n.dsh-w-kpi-unit {\n  font-size: 13px;\n  font-weight: 500;\n  color: var(--dsh-widget-muted, #646a73);\n}\n\n.dsh-w-kpi-note {\n  font-size: 11px;\n  color: var(--dsh-widget-muted, #646a73);\n}\n\n/* Quiz & Flashcards */\n.dsh-w-quiz-bar {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  font-size: 12px;\n  color: var(--dsh-widget-muted, #646a73);\n}\n\n.dsh-w-quiz-score {\n  font-weight: 600;\n  color: var(--dsh-widget-accent, #4d6bfe);\n}\n\n.dsh-w-quiz-list {\n  display: flex;\n  flex-direction: column;\n  gap: 12px;\n}\n\n.dsh-w-quiz-item {\n  padding: 12px;\n  border-radius: 10px;\n  background: var(--dsh-widget-header-bg, rgba(128, 128, 128, 0.06));\n  border: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.14));\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n}\n\n.dsh-w-quiz-q {\n  font-size: 13px;\n  font-weight: 600;\n  line-height: 1.45;\n}\n\n.dsh-w-quiz-opts {\n  display: grid;\n  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));\n  gap: 6px;\n}\n\n.dsh-w-quiz-opt {\n  text-align: left;\n  padding: 8px 10px;\n  font-size: 13px;\n  border-radius: 8px;\n  border: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.22));\n  background: var(--dsh-widget-card-bg, #ffffff);\n  color: var(--dsh-widget-text, #1f2329);\n  cursor: pointer;\n  transition: border-color 120ms ease, background-color 120ms ease;\n}\n\n.dsh-w-quiz-opt:hover:not(:disabled) {\n  border-color: var(--dsh-widget-accent, #4d6bfe);\n}\n\n.dsh-w-quiz-opt[data-state=\"correct\"] {\n  border-color: #2ea885;\n  background: rgba(46, 168, 133, 0.16);\n}\n\n.dsh-w-quiz-opt[data-state=\"wrong\"] {\n  border-color: #e05a6d;\n  background: rgba(224, 90, 109, 0.16);\n}\n\n.dsh-w-quiz-exp {\n  font-size: 12px;\n  line-height: 1.5;\n  padding: 8px 10px;\n  border-radius: 7px;\n  background: rgba(46, 168, 133, 0.1);\n  border-left: 3px solid #2ea885;\n}\n\n.dsh-w-quiz-exp[data-correct=\"false\"] {\n  background: rgba(224, 90, 109, 0.1);\n  border-left-color: #e05a6d;\n}\n\n.dsh-w-flashcard {\n  min-height: 150px;\n  padding: 20px;\n  border-radius: 12px;\n  border: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.22));\n  background: var(--dsh-widget-header-bg, rgba(128, 128, 128, 0.06));\n  display: flex;\n  flex-direction: column;\n  justify-content: center;\n  align-items: center;\n  text-align: center;\n  gap: 10px;\n  cursor: pointer;\n  user-select: none;\n  transition: border-color 160ms ease, transform 120ms ease;\n}\n\n.dsh-w-flashcard[data-flipped=\"true\"] {\n  border-color: var(--dsh-widget-accent, #4d6bfe);\n}\n\n.dsh-w-flashcard-side {\n  font-size: 11px;\n  color: var(--dsh-widget-muted, #646a73);\n}\n\n.dsh-w-flashcard-text {\n  font-size: 16px;\n  font-weight: 500;\n  line-height: 1.55;\n  white-space: pre-wrap;\n}\n\n.dsh-w-flash-controls {\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  flex-wrap: wrap;\n  gap: 8px;\n}\n\n/* Timeline */\n.dsh-w-timeline-rail {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 6px;\n}\n\n.dsh-w-timeline-node {\n  display: flex;\n  flex-direction: column;\n  align-items: flex-start;\n  gap: 2px;\n  padding: 7px 11px;\n  border-radius: 8px;\n  border: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.2));\n  background: var(--dsh-widget-header-bg, transparent);\n  color: var(--dsh-widget-text, #1f2329);\n  cursor: pointer;\n  text-align: left;\n}\n\n.dsh-w-timeline-node[data-active=\"true\"] {\n  border-color: var(--dsh-widget-accent, #4d6bfe);\n  box-shadow: inset 0 0 0 1px var(--dsh-widget-accent, #4d6bfe);\n}\n\n.dsh-w-timeline-time {\n  font-size: 11px;\n  font-family: var(--ds-font-family-code, ui-monospace, monospace);\n  color: var(--dsh-widget-accent, #4d6bfe);\n}\n\n.dsh-w-timeline-title {\n  font-size: 12px;\n  font-weight: 600;\n}\n\n.dsh-w-timeline-detail {\n  padding: 12px 14px;\n  border-radius: 10px;\n  background: var(--dsh-widget-header-bg, rgba(128, 128, 128, 0.06));\n  border: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.16));\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n}\n\n.dsh-w-timeline-detail-head {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  font-size: 14px;\n}\n\n.dsh-w-timeline-summary {\n  font-size: 13px;\n  font-weight: 500;\n}\n\n.dsh-w-timeline-text {\n  font-size: 13px;\n  line-height: 1.55;\n  color: var(--dsh-widget-muted, #646a73);\n  white-space: pre-wrap;\n}\n\n/* Compare table */\n.dsh-w-compare-bar {\n  display: flex;\n  justify-content: flex-end;\n}\n\n.dsh-w-search {\n  width: min(260px, 100%);\n  padding: 5px 10px;\n  font-size: 12px;\n  border-radius: 7px;\n  border: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.24));\n  background: var(--dsh-widget-header-bg, transparent);\n  color: var(--dsh-widget-text, #1f2329);\n}\n\n.dsh-w-table-wrap {\n  width: 100%;\n  overflow-x: auto;\n  border-radius: 8px;\n  border: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.16));\n}\n\n.dsh-w-table {\n  width: 100%;\n  border-collapse: collapse;\n  font-size: 13px;\n}\n\n.dsh-w-table th,\n.dsh-w-table td {\n  padding: 8px 10px;\n  text-align: left;\n  border-bottom: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.12));\n}\n\n.dsh-w-table th {\n  background: var(--dsh-widget-header-bg, rgba(128, 128, 128, 0.08));\n  font-weight: 600;\n  font-size: 12px;\n  cursor: pointer;\n  user-select: none;\n  white-space: nowrap;\n}\n\n.dsh-w-table th[data-highlight=\"true\"],\n.dsh-w-table td[data-highlight=\"true\"] {\n  background: rgba(77, 107, 254, 0.08);\n}\n\n.dsh-w-compare-notes {\n  font-size: 12px;\n  color: var(--dsh-widget-muted, #646a73);\n}\n\n/* Diagram (flowchart / state machine / architecture / concept map) */\n.dsh-w-diagram-bar {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  flex-wrap: wrap;\n  gap: 8px;\n}\n\n.dsh-w-diagram-groups {\n  display: flex;\n  align-items: center;\n  flex-wrap: wrap;\n  gap: 6px;\n}\n\n.dsh-w-diagram-groups .dsh-w-legend-btn[data-active=\"true\"] {\n  border-color: var(--dsh-widget-accent, #4d6bfe);\n  box-shadow: inset 0 0 0 1px var(--dsh-widget-accent, #4d6bfe);\n}\n\n.dsh-w-diagram-hint {\n  font-size: 12px;\n  color: var(--dsh-widget-muted, #646a73);\n}\n\n.dsh-w-diagram-tools {\n  display: flex;\n  align-items: center;\n  gap: 4px;\n}\n\n.dsh-w-diagram-stage {\n  width: 100%;\n  overflow-x: auto;\n  border-radius: 8px;\n  border: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.14));\n  background: var(--dsh-widget-card-bg, #ffffff);\n  padding: 8px 6px;\n  display: flex;\n  justify-content: center;\n}\n\n.dsh-w-diagram-svg {\n  display: block;\n  flex-shrink: 0;\n  user-select: none;\n}\n\n.dsh-w-diagram-node {\n  cursor: pointer;\n  transition: opacity 140ms ease;\n}\n\n.dsh-w-diagram-inspector {\n  padding: 10px 12px;\n  border-radius: 9px;\n  background: var(--dsh-widget-header-bg, rgba(128, 128, 128, 0.06));\n  border: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.16));\n  display: flex;\n  flex-direction: column;\n  gap: 7px;\n}\n\n.dsh-w-diagram-inspector-head {\n  display: flex;\n  align-items: center;\n  flex-wrap: wrap;\n  gap: 7px;\n  font-size: 13px;\n}\n\n.dsh-w-diagram-sub {\n  font-size: 12px;\n  color: var(--dsh-widget-muted, #646a73);\n}\n\n.dsh-w-diagram-detail {\n  font-size: 13px;\n  line-height: 1.55;\n  color: var(--dsh-widget-text, #1f2329);\n  white-space: pre-wrap;\n}\n\n.dsh-w-diagram-links {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 6px;\n}\n\n.dsh-w-diagram-link-pill {\n  appearance: none;\n  font-size: 11.5px;\n  padding: 3px 8px;\n  border-radius: 999px;\n  border: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.22));\n  background: var(--dsh-widget-card-bg, #ffffff);\n  color: var(--dsh-widget-text, #1f2329);\n  cursor: pointer;\n  transition: border-color 120ms ease, color 120ms ease;\n}\n\n.dsh-w-diagram-link-pill:hover {\n  border-color: var(--dsh-widget-accent, #4d6bfe);\n  color: var(--dsh-widget-accent, #4d6bfe);\n}\n\n/* Legacy compact tool-trace row & fallback banners */\n.dsh-widget-trace-row {\n  margin: 4px 0;\n  border-radius: 8px;\n  border: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.18));\n  background: var(--dsw-alias-bg-layer-1, rgba(128, 128, 128, 0.06));\n  color: var(--dsw-alias-label-primary, #1f2329);\n  font-family: var(--dsw-font-family, system-ui, -apple-system, sans-serif);\n  overflow: hidden;\n}\n\n.dsh-widget-trace-head {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  padding: 6px 10px;\n  font-size: 12px;\n}\n\n.dsh-widget-trace-hint {\n  color: var(--dsh-widget-muted, var(--dsw-alias-label-secondary, #646a73));\n  font-size: 11px;\n  flex-shrink: 0;\n}\n\n.dsh-widget-error {\n  padding: 10px 12px;\n  font-size: 12px;\n  color: var(--dsw-alias-state-error-primary, #d93025);\n  background: rgba(217, 48, 37, 0.08);\n  border-top: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.14));\n  white-space: pre-wrap;\n  word-break: break-word;\n  font-family: var(--ds-font-family-code, ui-monospace, monospace);\n}\n\n.dsh-widget-runtime-banner {\n  padding: 6px 12px;\n  font-size: 12px;\n  color: var(--dsw-alias-state-warning-primary, #b26a00);\n  background: rgba(178, 106, 0, 0.1);\n  border-top: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.16));\n}\n\n.dsh-widget-source-panel {\n  border-top: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.16));\n  background: var(--dsh-widget-header-bg, rgba(128, 128, 128, 0.06));\n}\n\n.dsh-widget-source-bar {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  padding: 6px 12px;\n  font-size: 11px;\n  color: var(--dsh-widget-muted, #646a73);\n  border-bottom: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.12));\n}\n\n.dsh-widget-source-code {\n  margin: 0;\n  padding: 10px 12px;\n  max-height: 260px;\n  overflow: auto;\n  font-size: 12px;\n  line-height: 1.45;\n  font-family: var(--ds-font-family-code, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace);\n  color: var(--dsh-widget-text, #1f2329);\n  white-space: pre-wrap;\n  word-break: break-word;\n}\n\n.dsh-widget-summary-line {\n  padding: 6px 12px;\n  font-size: 12px;\n  color: var(--dsh-widget-muted, #646a73);\n  border-top: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.12));\n}\n\n.dsh-widget-fallback-note {\n  font-size: 11px;\n  color: var(--dsh-widget-muted, #646a73);\n  margin-bottom: 4px;\n}\n\n.dsh-widget-modal-backdrop {\n  position: fixed;\n  inset: 0;\n  z-index: 9999;\n  background: rgba(0, 0, 0, 0.62);\n  backdrop-filter: blur(4px);\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  padding: 24px;\n}\n\n.dsh-widget-modal-sheet {\n  width: min(1120px, 94vw);\n  max-height: 90vh;\n  display: flex;\n  flex-direction: column;\n  border-radius: 14px;\n  border: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.25));\n  background: var(--dsh-widget-card-bg, #ffffff);\n  color: var(--dsh-widget-text, #1f2329);\n  overflow: hidden;\n  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.4);\n}\n\n.dsh-widget-modal-body {\n  flex: 1;\n  min-height: 0;\n  overflow: auto;\n  background: var(--dsh-widget-card-bg, #ffffff);\n}\n\n.dsh-widget-modal-body .dsh-widget-iframe {\n  min-height: 70vh;\n  height: 100% !important;\n}\n\n/* --------------------------------------------------------------------------\n * Chat-Mode-exclusive composer toggle chip (conversation.input.left)\n * -------------------------------------------------------------------------- */\n.dsh-widget-composer-chip {\n  appearance: none;\n  display: inline-flex;\n  align-items: center;\n  gap: 5px;\n  height: 28px;\n  padding: 0 9px;\n  border-radius: 999px;\n  border: 1px solid var(--dsw-alias-border-l2, var(--dsw-alias-border-primary, rgba(128, 128, 128, 0.22)));\n  background: transparent;\n  color: var(--dsw-alias-label-secondary, #646a73);\n  font-family: var(--dsw-font-family, system-ui, -apple-system, sans-serif);\n  font-size: 12px;\n  font-weight: 500;\n  line-height: 1;\n  cursor: pointer;\n  transition: background-color 140ms ease, border-color 140ms ease, color 140ms ease;\n}\n\n.dsh-widget-composer-chip:hover:not(:disabled) {\n  background: var(--dsw-alias-interactive-bg-hover, rgba(128, 128, 128, 0.12));\n  color: var(--dsw-alias-label-primary, #1f2329);\n}\n\n.dsh-widget-composer-chip[data-active=\"true\"] {\n  color: var(--dsw-alias-brand-primary, #4d6bfe);\n  border-color: var(--dsw-alias-brand-primary, #4d6bfe);\n  background: var(--dsw-alias-interactive-bg-hover, rgba(77, 107, 254, 0.12));\n}\n\n.dsh-widget-composer-chip:disabled {\n  opacity: 0.5;\n  cursor: wait;\n}\n"

    /**
 * Safe recursive-descent math expression compiler and evaluator.
 *
 * Strictly zero `eval` / `new Function` / dynamic property lookup on arbitrary
 * objects, so declarative widgets can evaluate formulas directly inside the
 * host React client at 60fps with zero XSS surface.
 */

const MATH_CONSTANTS = Object.freeze({
  pi: Math.PI,
  PI: Math.PI,
  e: Math.E,
  E: Math.E,
  tau: Math.PI * 2,
  TAU: Math.PI * 2,
})

const MATH_FUNCTIONS = Object.freeze({
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  asin: Math.asin,
  acos: Math.acos,
  atan: Math.atan,
  atan2: Math.atan2,
  sinh: Math.sinh,
  cosh: Math.cosh,
  tanh: Math.tanh,
  exp: Math.exp,
  log: Math.log,
  ln: Math.log,
  log10: Math.log10,
  log2: Math.log2,
  sqrt: Math.sqrt,
  cbrt: Math.cbrt,
  abs: Math.abs,
  sign: Math.sign,
  floor: Math.floor,
  ceil: Math.ceil,
  round: Math.round,
  min: Math.min,
  max: Math.max,
  pow: Math.pow,
  hypot: Math.hypot,
  clamp: (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v),
  sinc: (x) => {
    if (Math.abs(x) < 1e-9) return 1
    const px = Math.PI * x
    return Math.sin(px) / px
  },
  db: (x) => 20 * Math.log10(Math.max(Math.abs(x), 1e-12)),
  db10: (x) => 10 * Math.log10(Math.max(Math.abs(x), 1e-12)),
  deg: (r) => (r * 180) / Math.PI,
  rad: (d) => (d * Math.PI) / 180,
  step: (x) => (x >= 0 ? 1 : 0),
  rect: (x) => (Math.abs(x) <= 0.5 ? 1 : 0),
})

const MAX_TOKENS = 512
const MAX_DEPTH = 48

function tokenizeMath(input) {
  const tokens = []
  let i = 0
  const n = input.length
  while (i < n) {
    const ch = input[i]
    if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r') {
      i++
      continue
    }
    if (tokens.length >= MAX_TOKENS) {
      throw new Error('Expression exceeds token limit')
    }

    // Number literal (supports scientific notation like 1e-3, 2.5E+4)
    if ((ch >= '0' && ch <= '9') || (ch === '.' && i + 1 < n && input[i + 1] >= '0' && input[i + 1] <= '9')) {
      const start = i
      let hasDot = false
      while (i < n && ((input[i] >= '0' && input[i] <= '9') || (!hasDot && input[i] === '.'))) {
        if (input[i] === '.') hasDot = true
        i++
      }
      if (i < n && (input[i] === 'e' || input[i] === 'E')) {
        let j = i + 1
        if (j < n && (input[j] === '+' || input[j] === '-')) j++
        if (j < n && input[j] >= '0' && input[j] <= '9') {
          i = j
          while (i < n && input[i] >= '0' && input[i] <= '9') i++
        }
      }
      const num = Number(input.slice(start, i))
      if (!Number.isFinite(num)) throw new Error(`Invalid number literal: ${input.slice(start, i)}`)
      tokens.push({ type: 'num', value: num })
      continue
    }

    // Identifier
    if ((ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z') || ch === '_') {
      const start = i
      i++
      while (
        i < n && (
          (input[i] >= 'a' && input[i] <= 'z')
          || (input[i] >= 'A' && input[i] <= 'Z')
          || (input[i] >= '0' && input[i] <= '9')
          || input[i] === '_'
        )
      ) {
        i++
      }
      tokens.push({ type: 'id', value: input.slice(start, i) })
      continue
    }

    // Two-character operators
    const two = input.slice(i, i + 2)
    if (
      two === '**' || two === '<=' || two === '>=' || two === '==' || two === '!='
      || two === '&&' || two === '||'
    ) {
      tokens.push({ type: 'op', value: two === '**' ? '^' : two })
      i += 2
      continue
    }

    // Single-character operators and punctuation
    if ('+-*/^%()?,:<>!'.includes(ch)) {
      tokens.push({ type: 'op', value: ch })
      i++
      continue
    }

    throw new Error(`Unexpected character "${ch}" in expression`)
  }
  tokens.push({ type: 'eof', value: '' })
  return tokens
}

/**
 * Compile a math expression string into a fast reusable `(scope) => number` evaluator.
 * @param {string} source
 * @returns {(scope?: Record<string, number>) => number}
 */
function compileMathExpression(source) {
  if (typeof source === 'number') {
    const fixed = Number.isFinite(source) ? source : NaN
    return () => fixed
  }
  if (typeof source !== 'string' || !source.trim()) {
    return () => NaN
  }

  const tokens = tokenizeMath(source)
  let pos = 0
  let depth = 0

  const peek = () => tokens[pos]
  const consume = () => tokens[pos++]
  const expectOp = (op) => {
    const tok = peek()
    if (tok.type !== 'op' || tok.value !== op) {
      throw new Error(`Expected "${op}", got "${tok.value || tok.type}"`)
    }
    return consume()
  }

  function enter() {
    depth++
    if (depth > MAX_DEPTH) throw new Error('Expression nesting too deep')
  }
  function leave() {
    depth--
  }

  function parseTernary() {
    enter()
    try {
      const cond = parseOr()
      if (peek().type === 'op' && peek().value === '?') {
        consume()
        const whenTrue = parseTernary()
        expectOp(':')
        const whenFalse = parseTernary()
        return (scope) => (cond(scope) ? whenTrue(scope) : whenFalse(scope))
      }
      return cond
    } finally {
      leave()
    }
  }

  function parseOr() {
    let left = parseAnd()
    while (peek().type === 'op' && peek().value === '||') {
      consume()
      const right = parseAnd()
      const l = left
      left = (scope) => (l(scope) || right(scope) ? 1 : 0)
    }
    return left
  }

  function parseAnd() {
    let left = parseComparison()
    while (peek().type === 'op' && peek().value === '&&') {
      consume()
      const right = parseComparison()
      const l = left
      left = (scope) => (l(scope) && right(scope) ? 1 : 0)
    }
    return left
  }

  function parseComparison() {
    let left = parseAddSub()
    while (peek().type === 'op' && ['<', '<=', '>', '>=', '==', '!='].includes(peek().value)) {
      const op = consume().value
      const right = parseAddSub()
      const l = left
      if (op === '<') left = (s) => (l(s) < right(s) ? 1 : 0)
      else if (op === '<=') left = (s) => (l(s) <= right(s) ? 1 : 0)
      else if (op === '>') left = (s) => (l(s) > right(s) ? 1 : 0)
      else if (op === '>=') left = (s) => (l(s) >= right(s) ? 1 : 0)
      else if (op === '==') left = (s) => (l(s) === right(s) ? 1 : 0)
      else left = (s) => (l(s) !== right(s) ? 1 : 0)
    }
    return left
  }

  function parseAddSub() {
    let left = parseMulDiv()
    while (peek().type === 'op' && (peek().value === '+' || peek().value === '-')) {
      const op = consume().value
      const right = parseMulDiv()
      const l = left
      left = op === '+' ? (s) => l(s) + right(s) : (s) => l(s) - right(s)
    }
    return left
  }

  function parseMulDiv() {
    let left = parseUnary()
    while (peek().type === 'op' && (peek().value === '*' || peek().value === '/' || peek().value === '%')) {
      const op = consume().value
      const right = parseUnary()
      const l = left
      if (op === '*') left = (s) => l(s) * right(s)
      else if (op === '/') left = (s) => l(s) / right(s)
      else left = (s) => l(s) % right(s)
    }
    return left
  }

  function parseUnary() {
    if (peek().type === 'op' && (peek().value === '+' || peek().value === '-' || peek().value === '!')) {
      const op = consume().value
      const operand = parseUnary()
      if (op === '+') return (s) => +operand(s)
      if (op === '-') return (s) => -operand(s)
      return (s) => (operand(s) ? 0 : 1)
    }
    return parsePower()
  }

  function parsePower() {
    const base = parsePrimary()
    if (peek().type === 'op' && peek().value === '^') {
      consume()
      const exp = parseUnary()
      return (s) => Math.pow(base(s), exp(s))
    }
    return base
  }

  function parsePrimary() {
    const tok = peek()
    if (tok.type === 'num') {
      consume()
      const v = tok.value
      return () => v
    }
    if (tok.type === 'id') {
      consume()
      const id = tok.value
      if (peek().type === 'op' && peek().value === '(') {
        consume()
        const fn = Object.prototype.hasOwnProperty.call(MATH_FUNCTIONS, id) ? MATH_FUNCTIONS[id] : null
        if (!fn) throw new Error(`Unknown function "${id}"`)
        const args = []
        if (!(peek().type === 'op' && peek().value === ')')) {
          args.push(parseTernary())
          while (peek().type === 'op' && peek().value === ',') {
            consume()
            args.push(parseTernary())
          }
        }
        expectOp(')')
        return (scope) => {
          const vals = new Array(args.length)
          for (let i = 0; i < args.length; i++) vals[i] = args[i](scope)
          return fn(...vals)
        }
      }
      return (scope) => {
        if (scope && Object.prototype.hasOwnProperty.call(scope, id)) {
          const v = scope[id]
          return typeof v === 'number' ? v : Number(v)
        }
        if (Object.prototype.hasOwnProperty.call(MATH_CONSTANTS, id)) {
          return MATH_CONSTANTS[id]
        }
        return NaN
      }
    }
    if (tok.type === 'op' && tok.value === '(') {
      consume()
      const inner = parseTernary()
      expectOp(')')
      return inner
    }
    throw new Error(`Unexpected token "${tok.value || tok.type}"`)
  }

  const rootFn = parseTernary()
  if (peek().type !== 'eof') {
    throw new Error(`Unexpected trailing token "${peek().value}"`)
  }
  return (scope) => {
    try {
      return rootFn(scope || {})
    } catch {
      return NaN
    }
  }
}

/**
 * Convenience helper to evaluate an expression once safely.
 * @param {string|number} expr
 * @param {Record<string, number>} [scope]
 * @returns {number}
 */
function evaluateMathExpression(expr, scope) {
  try {
    return compileMathExpression(expr)(scope || {})
  } catch {
    return NaN
  }
}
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
    /**
 * Native React + HiDPI Canvas declarative widget renderer for DeepSeek Harness.
 *
 * Supports 9 built-in widget types with zero external runtime dependencies:
 *   1. plot       — Cartesian curves, waveforms, spectra (stem), log-axis Bode plots
 *   2. polar      — Polar plots, antenna radiation patterns (linear & dB), phasor vectors
 *   3. chart      — Stem spectra, bar, line, donut/pie, scatter charts (slider-driven)
 *   4. calculator — Interactive formula calculator & KPI readout cards
 *   5. quiz       — Multiple-choice quiz with instant scoring & explanations
 *   6. flashcards — Flippable recall deck with mastery tracking & shuffle
 *   7. timeline   — Interactive chronological/step timeline with expandable detail
 *   8. compare    — Searchable, sortable comparison matrix with highlighted column
 *   9. diagram    — Auto-laid-out directed flowcharts, architectures, state machines
 */

const SUPPORTED_WIDGET_TYPES = Object.freeze([
  'plot',
  'polar',
  'chart',
  'calculator',
  'quiz',
  'flashcards',
  'timeline',
  'compare',
  'diagram',
])

function createDeclarativeWidgets(React, mathApi) {
  const { createElement: h, useEffect, useMemo, useRef, useState } = React
  const { compileMathExpression } = mathApi

  const FALLBACK_PALETTE = [
    '#4d6bfe',
    '#e09145',
    '#2ea885',
    '#9a6bff',
    '#e05a6d',
    '#3aa0d8',
    '#c9a227',
  ]

  function seriesPalette(theme) {
    const primary = (theme && theme.accent) || FALLBACK_PALETTE[0]
    return [primary, ...FALLBACK_PALETTE.filter((c) => c.toLowerCase() !== primary.toLowerCase())]
  }

  function formatNumber(val, precision) {
    if (typeof val !== 'number' || !Number.isFinite(val)) return '—'
    if (typeof precision === 'number' && Number.isInteger(precision) && precision >= 0 && precision <= 8) {
      return val.toFixed(precision)
    }
    const abs = Math.abs(val)
    if (abs === 0) return '0'
    if (abs >= 1e5 || abs < 1e-3) return val.toExponential(2)
    if (abs >= 100) return val.toFixed(1).replace(/\.0$/, '')
    if (abs >= 1) return val.toFixed(2).replace(/\.?0+$/, '')
    return val.toFixed(3).replace(/\.?0+$/, '')
  }

  function normalizeParams(rawParams) {
    if (!Array.isArray(rawParams)) return []
    return rawParams
      .filter((p) => p && typeof p === 'object' && typeof p.name === 'string' && p.name.trim())
      .map((p) => {
        const min = Number.isFinite(Number(p.min)) ? Number(p.min) : 0
        const max = Number.isFinite(Number(p.max)) ? Number(p.max) : min + 10
        const value = Number.isFinite(Number(p.value)) ? Number(p.value) : (min + max) / 2
        const span = Math.abs(max - min) || 1
        const step = Number.isFinite(Number(p.step)) && Number(p.step) > 0
          ? Number(p.step)
          : Number((span / 100).toPrecision(2))
        return {
          name: p.name.trim(),
          label: typeof p.label === 'string' && p.label.trim() ? p.label.trim() : p.name.trim(),
          min,
          max: max === min ? min + 1 : max,
          step,
          value,
          unit: typeof p.unit === 'string' ? p.unit : '',
        }
      })
  }

  function initialParamMap(params) {
    const out = {}
    for (let i = 0; i < params.length; i++) {
      out[params[i].name] = params[i].value
    }
    return out
  }

  function useMeasuredWidth(ref, fallbackWidth) {
    const [width, setWidth] = useState(fallbackWidth || 560)
    useEffect(() => {
      const el = ref.current
      if (!el) return undefined
      const measure = () => {
        const w = Math.floor(el.getBoundingClientRect().width)
        if (w > 120) setWidth(w)
      }
      measure()
      if (typeof ResizeObserver !== 'function') return undefined
      const ro = new ResizeObserver(measure)
      ro.observe(el)
      return () => ro.disconnect()
    }, [ref])
    return width
  }

  function ParamSliders({ params, values, onChange, editable }) {
    if (!params || params.length === 0) return null
    return h('div', { className: 'dsh-w-params' },
      params.map((p) => {
        const val = values[p.name] !== undefined ? values[p.name] : p.value
        return h('div', { key: p.name, className: 'dsh-w-param' },
          h('div', { className: 'dsh-w-param-head' },
            h('label', { className: 'dsh-w-param-label' }, p.label),
            editable
              ? h('div', { className: 'dsh-w-param-input-wrap' },
                h('input', {
                  type: 'number',
                  className: 'dsh-w-param-num',
                  value: val,
                  min: p.min,
                  max: p.max,
                  step: p.step,
                  onChange: (e) => {
                    const n = Number(e.target.value)
                    if (Number.isFinite(n)) onChange(p.name, n)
                  },
                }),
                p.unit ? h('span', { className: 'dsh-w-param-unit' }, p.unit) : null,
              )
              : h('span', {
                className: 'dsh-w-param-val',
                title: '双击恢复默认值',
                onDoubleClick: () => onChange(p.name, p.value),
              }, `${formatNumber(val)}${p.unit ? ' ' + p.unit : ''}`),
          ),
          h('input', {
            type: 'range',
            className: 'dsh-w-slider',
            min: p.min,
            max: p.max,
            step: p.step,
            value: val,
            onChange: (e) => onChange(p.name, Number(e.target.value)),
          }),
        )
      }),
    )
  }

  function MetricsBar({ metrics, scope }) {
    const compiled = useMemo(() => {
      if (!Array.isArray(metrics)) return []
      return metrics
        .filter((m) => m && typeof m === 'object' && m.label)
        .map((m) => {
          let fn = () => NaN
          try {
            fn = compileMathExpression(m.expr !== undefined ? m.expr : m.value)
          } catch {
            fn = () => NaN
          }
          return {
            label: String(m.label),
            unit: typeof m.unit === 'string' ? m.unit : '',
            precision: typeof m.precision === 'number' ? m.precision : undefined,
            highlight: Boolean(m.highlight),
            fn,
          }
        })
    }, [metrics])

    if (compiled.length === 0) return null
    return h('div', { className: 'dsh-w-metrics' },
      compiled.map((m, idx) => {
        const val = m.fn(scope)
        return h('div', {
          key: `${m.label}-${idx}`,
          className: 'dsh-w-metric-pill',
          'data-highlight': m.highlight ? 'true' : 'false',
        },
          h('span', { className: 'dsh-w-metric-label' }, m.label),
          h('span', { className: 'dsh-w-metric-value' },
            `${formatNumber(val, m.precision)}${m.unit ? ' ' + m.unit : ''}`,
          ),
        )
      }),
    )
  }

  function hexOrColorAlpha(color, alpha) {
    if (typeof color !== 'string') return `rgba(77, 107, 254, ${alpha})`
    const m = /^#([0-9a-f]{6})$/i.exec(color.trim())
    if (m) {
      const hex = m[1]
      const r = parseInt(hex.slice(0, 2), 16)
      const g = parseInt(hex.slice(2, 4), 16)
      const b = parseInt(hex.slice(4, 6), 16)
      return `rgba(${r}, ${g}, ${b}, ${alpha})`
    }
    const rgb = /^rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)$/i.exec(color.trim())
    if (rgb) return `rgba(${rgb[1]}, ${rgb[2]}, ${rgb[3]}, ${alpha})`
    return color
  }

  /**
   * Compute clean human-readable axis step & ticks (1 / 2 / 2.5 / 5 * 10^k),
   * avoiding awkward decimals like 0.28 / 0.56 / 0.84 / 1.12.
   */
  function pickNiceStep(span, targetTicks) {
    const count = Math.max(2, targetTicks || 5)
    const roughStep = Math.abs(span) / count
    if (!Number.isFinite(roughStep) || roughStep <= 0) return 1
    const mag = Math.pow(10, Math.floor(Math.log10(roughStep)))
    const norm = roughStep / mag
    let niceNorm = 1
    if (norm <= 1) niceNorm = 1
    else if (norm <= 2) niceNorm = 2
    else if (norm <= 2.5) niceNorm = 2.5
    else if (norm <= 5) niceNorm = 5
    else niceNorm = 10
    return niceNorm * mag
  }

  function niceScale(rawMin, rawMax, targetTicks) {
    let lo = Number.isFinite(rawMin) ? rawMin : 0
    let hi = Number.isFinite(rawMax) ? rawMax : 1
    if (hi <= lo) {
      hi = lo + (Math.abs(lo) > 0 ? Math.abs(lo) * 0.5 : 1)
    }
    const step = pickNiceStep(hi - lo, targetTicks || 5)
    const min = Math.floor(lo / step + 1e-9) * step
    const max = Math.ceil(hi / step - 1e-9) * step
    const ticks = []
    for (let i = 0; i <= 20; i++) {
      const v = min + i * step
      if (v > max + step * 1e-6) break
      ticks.push(Math.abs(v) < step * 1e-9 ? 0 : Number(v.toPrecision(10)))
    }
    return { min, max, step, ticks }
  }

  function niceTicksInRange(min, max, targetTicks) {
    if (!Number.isFinite(min) || !Number.isFinite(max) || max <= min) return [0, 1]
    const step = pickNiceStep(max - min, targetTicks || 5)
    const first = Math.ceil(min / step - 1e-9) * step
    const ticks = []
    for (let i = 0; i <= 20; i++) {
      const v = first + i * step
      if (v > max + step * 1e-6) break
      ticks.push(Math.abs(v) < step * 1e-9 ? 0 : Number(v.toPrecision(10)))
    }
    if (ticks.length >= 2) return ticks
    return Array.from({ length: 5 }, (_, i) => Number((min + (i / 4) * (max - min)).toPrecision(10)))
  }

  function drawTopRoundedBar(ctx, x, y, w, h, r, flipDown) {
    const radius = Math.min(r, w / 2, h / 2)
    if (radius <= 0.5) {
      ctx.fillRect(x, y, w, h)
      return
    }
    ctx.beginPath()
    if (!flipDown) {
      ctx.moveTo(x, y + h)
      ctx.lineTo(x, y + radius)
      ctx.quadraticCurveTo(x, y, x + radius, y)
      ctx.lineTo(x + w - radius, y)
      ctx.quadraticCurveTo(x + w, y, x + w, y + radius)
      ctx.lineTo(x + w, y + h)
    } else {
      ctx.moveTo(x, y)
      ctx.lineTo(x + w, y)
      ctx.lineTo(x + w, y + h - radius)
      ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h)
      ctx.lineTo(x + radius, y + h)
      ctx.quadraticCurveTo(x, y + h, x, y + h - radius)
    }
    ctx.closePath()
    ctx.fill()
  }

  /* ------------------------------------------------------------------------
   * 1. PLOT WIDGET (Cartesian / Waveforms / Bode Log-Axis / Stem Spectra)
   * ------------------------------------------------------------------------ */
  function PlotWidget({ spec, theme, fullHeight }) {
    const params = useMemo(() => normalizeParams(spec.params), [spec.params])
    const [values, setValues] = useState(() => initialParamMap(params))
    const [hiddenSeries, setHiddenSeries] = useState(() => ({}))
    const [hoverX, setHoverX] = useState(null)
    const wrapRef = useRef(null)
    const canvasRef = useRef(null)
    const width = useMeasuredWidth(wrapRef, 560)
    const height = fullHeight ? Math.max(360, Math.min(540, Math.round(width * 0.45))) : 280
    const palette = useMemo(() => seriesPalette(theme), [theme])

    const xSpec = spec.x && typeof spec.x === 'object' ? spec.x : {}
    const isLogX = xSpec.scale === 'log'
    const equalAspect = Boolean(spec.equalAspect) && !isLogX
    const rawXMin = Number.isFinite(Number(xSpec.min)) ? Number(xSpec.min) : (isLogX ? 1 : 0)
    const rawXMax = Number.isFinite(Number(xSpec.max)) && Number(xSpec.max) > rawXMin
      ? Number(xSpec.max)
      : (isLogX ? rawXMin * 1000 : rawXMin + 10)
    const samples = Math.max(60, Math.min(1200, Math.round(Number(xSpec.samples) || 400)))

    const compiledSeries = useMemo(() => {
      const list = Array.isArray(spec.series) ? spec.series : []
      return list.map((s, idx) => {
        let fn = null
        let xFn = null
        let yFn = null
        let pointExprFns = null
        if (typeof s.xExpr === 'string' && s.xExpr.trim() && typeof s.yExpr === 'string' && s.yExpr.trim()) {
          try {
            xFn = compileMathExpression(s.xExpr)
            yFn = compileMathExpression(s.yExpr)
          } catch {
            xFn = null
            yFn = null
          }
        } else if (typeof s.expr === 'string' && s.expr.trim()) {
          try { fn = compileMathExpression(s.expr) } catch { fn = null }
        }
        if (Array.isArray(s.pointExprs)) {
          pointExprFns = s.pointExprs
            .filter((pair) => Array.isArray(pair) && pair.length >= 2)
            .map((pair) => {
              try {
                return [compileMathExpression(pair[0]), compileMathExpression(pair[1])]
              } catch {
                return [() => NaN, () => NaN]
              }
            })
        }
        const tSpec = s.t && typeof s.t === 'object' ? s.t : {}
        const tMin = Number.isFinite(Number(tSpec.min)) ? Number(tSpec.min) : 0
        const tMax = Number.isFinite(Number(tSpec.max)) && Number(tSpec.max) > tMin ? Number(tSpec.max) : Math.PI * 2
        const tSamples = Math.max(40, Math.min(1000, Math.round(Number(tSpec.samples) || 260)))
        return {
          idx,
          label: typeof s.label === 'string' && s.label.trim() ? s.label : `曲线 ${idx + 1}`,
          style: s.style || (pointExprFns ? 'scatter' : 'line'),
          color: typeof s.color === 'string' && s.color.trim() ? s.color : palette[idx % palette.length],
          fn,
          xFn,
          yFn,
          tMin,
          tMax,
          tSamples,
          pointExprFns,
          points: Array.isArray(s.points) ? s.points : null,
          pointLabels: Array.isArray(s.pointLabels) ? s.pointLabels.map(String) : null,
        }
      })
    }, [spec.series, palette])

    const padL = 52
    const padR = 18
    const padT = 16
    const padB = 34
    const plotW = Math.max(80, width - padL - padR)
    const plotH = Math.max(80, height - padT - padB)

    const computed = useMemo(() => {
      const logMin = isLogX ? Math.log10(Math.max(rawXMin, 1e-9)) : 0
      const logMax = isLogX ? Math.log10(Math.max(rawXMax, Math.max(rawXMin, 1e-9) * 10)) : 1

      const allSeriesPts = compiledSeries.map((s) => {
        if (hiddenSeries[s.idx]) return []
        const scope = { ...values }
        if (s.pointExprFns) {
          return s.pointExprFns.map(([fx, fy]) => [fx(scope), fy(scope)])
        }
        if (s.xFn && s.yFn) {
          const pts = []
          for (let i = 0; i <= s.tSamples; i++) {
            const tVal = s.tMin + (i / s.tSamples) * (s.tMax - s.tMin)
            scope.t = tVal
            scope.theta = tVal
            scope.x = tVal
            const px = s.xFn(scope)
            const py = s.yFn(scope)
            pts.push([Number.isFinite(px) ? px : NaN, Number.isFinite(py) ? py : NaN])
          }
          return pts
        }
        if (s.points) {
          return s.points
            .filter((pt) => Array.isArray(pt) && pt.length >= 2 && Number.isFinite(Number(pt[0])) && Number.isFinite(Number(pt[1])))
            .map((pt) => [Number(pt[0]), Number(pt[1])])
        }
        if (!s.fn) return []
        const pts = []
        for (let i = 0; i <= samples; i++) {
          const u = i / samples
          const x = isLogX ? Math.pow(10, logMin + u * (logMax - logMin)) : rawXMin + u * (rawXMax - rawXMin)
          scope.x = x
          scope.t = x
          scope.f = x
          const y = s.fn(scope)
          pts.push([x, Number.isFinite(y) ? y : NaN])
        }
        return pts
      })

      let xMin = rawXMin
      let xMax = rawXMax
      const hasFixedY = Boolean(spec.y && Number.isFinite(Number(spec.y.min)) && Number.isFinite(Number(spec.y.max)) && Number(spec.y.max) > Number(spec.y.min))
      const hasStemSeries = compiledSeries.some((s) => !hiddenSeries[s.idx] && s.style === 'stem')
      let yMin = hasFixedY ? Number(spec.y.min) : Infinity
      let yMax = hasFixedY ? Number(spec.y.max) : -Infinity
      let yTicks = null
      if (!hasFixedY) {
        let lo = Infinity
        let hi = -Infinity
        for (let s = 0; s < allSeriesPts.length; s++) {
          const pts = allSeriesPts[s]
          for (let i = 0; i < pts.length; i++) {
            const y = pts[i][1]
            if (Number.isFinite(y)) {
              if (y < lo) lo = y
              if (y > hi) hi = y
            }
          }
        }
        if (hasStemSeries && Number.isFinite(lo) && Number.isFinite(hi)) {
          if (lo > 0) lo = 0
          if (hi < 0) hi = 0
        }
        if (!Number.isFinite(lo) || !Number.isFinite(hi)) {
          lo = hasStemSeries ? 0 : -1
          hi = 1
        } else if (Math.abs(hi - lo) < 1e-9) {
          if (hasStemSeries && lo === 0) {
            hi = 1
          } else {
            lo -= 1
            hi += 1
          }
        } else if (hasStemSeries && lo === 0) {
          hi += (hi - lo) * 0.14
        } else {
          const pad = (hi - lo) * 0.1
          lo -= pad
          hi += pad
        }
        if (!equalAspect) {
          const ns = niceScale(lo, hi, 5)
          yMin = ns.min
          yMax = ns.max
          yTicks = ns.ticks
        } else {
          yMin = lo
          yMax = hi
        }
      }

      if (equalAspect && plotW > 0 && plotH > 0) {
        const xSpan = xMax - xMin || 1
        const ySpan = yMax - yMin || 1
        const targetRatio = plotW / plotH
        const curRatio = xSpan / ySpan
        if (curRatio < targetRatio) {
          const nextXSpan = ySpan * targetRatio
          const midX = (xMin + xMax) / 2
          xMin = midX - nextXSpan / 2
          xMax = midX + nextXSpan / 2
        } else if (curRatio > targetRatio) {
          const nextYSpan = xSpan / targetRatio
          const midY = (yMin + yMax) / 2
          yMin = midY - nextYSpan / 2
          yMax = midY + nextYSpan / 2
        }
        yTicks = null
      }

      if (!yTicks) {
        yTicks = niceTicksInRange(yMin, yMax, 5)
      }
      const xTicks = isLogX ? null : niceTicksInRange(xMin, xMax, 5)

      return { allSeriesPts, xMin, xMax, yMin, yMax, yTicks, xTicks, logMin, logMax }
    }, [compiledSeries, hiddenSeries, values, samples, isLogX, rawXMin, rawXMax, spec.y, equalAspect, plotW, plotH])

    const mapX = (x) => {
      if (isLogX) {
        const lx = Math.log10(Math.max(x, 1e-12))
        return padL + ((lx - computed.logMin) / (computed.logMax - computed.logMin || 1)) * plotW
      }
      return padL + ((x - computed.xMin) / (computed.xMax - computed.xMin || 1)) * plotW
    }
    const mapY = (y) => padT + (1 - (y - computed.yMin) / (computed.yMax - computed.yMin || 1)) * plotH

    useEffect(() => {
      const canvas = canvasRef.current
      if (!canvas || typeof window === 'undefined') return
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5)
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.scale(dpr, dpr)

      // Solid opaque canvas fill
      ctx.fillStyle = theme.bg
      ctx.fillRect(0, 0, width, height)

      const isDark = theme.scheme === 'dark'
      const gridColor = isDark ? 'rgba(255,255,255,0.09)' : 'rgba(0,0,0,0.08)'
      const zeroColor = isDark ? 'rgba(255,255,255,0.24)' : 'rgba(0,0,0,0.22)'
      const textColor = theme.muted

      ctx.font = `11px ${theme.mono}`
      ctx.fillStyle = textColor

      // Horizontal grid + Y ticks (clean Nice Ticks)
      ctx.textAlign = 'right'
      ctx.textBaseline = 'middle'
      for (let i = 0; i < computed.yTicks.length; i++) {
        const yVal = computed.yTicks[i]
        const py = mapY(yVal)
        ctx.strokeStyle = gridColor
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.moveTo(padL, py)
        ctx.lineTo(padL + plotW, py)
        ctx.stroke()
        ctx.fillText(formatNumber(yVal), padL - 7, py)
      }

      // Vertical grid + X ticks
      ctx.textAlign = 'center'
      ctx.textBaseline = 'top'
      if (isLogX) {
        const dStart = Math.ceil(computed.logMin)
        const dEnd = Math.floor(computed.logMax)
        for (let d = dStart; d <= dEnd; d++) {
          const xv = Math.pow(10, d)
          const px = mapX(xv)
          ctx.strokeStyle = gridColor
          ctx.beginPath()
          ctx.moveTo(px, padT)
          ctx.lineTo(px, padT + plotH)
          ctx.stroke()
          ctx.fillText(d >= 0 && d <= 4 ? String(xv) : `1e${d}`, px, padT + plotH + 6)
        }
      } else {
        for (let i = 0; i < computed.xTicks.length; i++) {
          const xv = computed.xTicks[i]
          const px = mapX(xv)
          ctx.strokeStyle = gridColor
          ctx.beginPath()
          ctx.moveTo(px, padT)
          ctx.lineTo(px, padT + plotH)
          ctx.stroke()
          ctx.fillText(formatNumber(xv), px, padT + plotH + 6)
        }
      }

      // Zero axes highlight (both y=0 and x=0 when in view)
      if (computed.yMin < 0 && computed.yMax > 0) {
        const zy = mapY(0)
        ctx.strokeStyle = zeroColor
        ctx.lineWidth = 1.2
        ctx.beginPath()
        ctx.moveTo(padL, zy)
        ctx.lineTo(padL + plotW, zy)
        ctx.stroke()
      }
      if (!isLogX && computed.xMin < 0 && computed.xMax > 0) {
        const zx = mapX(0)
        ctx.strokeStyle = zeroColor
        ctx.lineWidth = 1.2
        ctx.beginPath()
        ctx.moveTo(zx, padT)
        ctx.lineTo(zx, padT + plotH)
        ctx.stroke()
      }

      // Axis labels
      if (xSpec.label) {
        ctx.textAlign = 'right'
        ctx.textBaseline = 'bottom'
        ctx.fillText(String(xSpec.label), padL + plotW, height - 2)
      }
      if (spec.y && spec.y.label) {
        ctx.save()
        ctx.translate(12, padT + plotH / 2)
        ctx.rotate(-Math.PI / 2)
        ctx.textAlign = 'center'
        ctx.textBaseline = 'top'
        ctx.fillText(String(spec.y.label), 0, 0)
        ctx.restore()
      }

      // Clip to plot area before drawing series
      ctx.save()
      ctx.beginPath()
      ctx.rect(padL, padT, plotW, plotH)
      ctx.clip()

      const baseY = Math.min(padT + plotH, Math.max(padT, mapY(0)))

      for (let sIdx = 0; sIdx < compiledSeries.length; sIdx++) {
        const s = compiledSeries[sIdx]
        const pts = computed.allSeriesPts[sIdx]
        if (!pts || pts.length === 0) continue

        if (s.style === 'scatter') {
          ctx.fillStyle = s.color
          ctx.font = `600 11px ${theme.mono}`
          ctx.textAlign = 'left'
          ctx.textBaseline = 'bottom'
          for (let i = 0; i < pts.length; i++) {
            const [xv, yv] = pts[i]
            if (!Number.isFinite(xv) || !Number.isFinite(yv)) continue
            const px = mapX(xv)
            const py = mapY(yv)
            ctx.fillStyle = s.color
            ctx.beginPath()
            ctx.arc(px, py, 4.5, 0, Math.PI * 2)
            ctx.fill()
            if (s.pointLabels && s.pointLabels[i]) {
              ctx.fillStyle = theme.text
              ctx.fillText(s.pointLabels[i], px + 7, py - 4)
            }
          }
          continue
        }

        if (s.style === 'stem') {
          ctx.strokeStyle = s.color
          ctx.fillStyle = s.color
          ctx.lineWidth = 2.2
          ctx.lineCap = 'round'
          for (let i = 0; i < pts.length; i++) {
            const [xv, yv] = pts[i]
            if (!Number.isFinite(xv) || !Number.isFinite(yv)) continue
            const px = mapX(xv)
            const py = mapY(yv)
            ctx.beginPath()
            ctx.moveTo(px, baseY)
            ctx.lineTo(px, py)
            ctx.stroke()
            ctx.beginPath()
            ctx.arc(px, py, 4, 0, Math.PI * 2)
            ctx.fill()
            if (s.pointLabels && s.pointLabels[i]) {
              ctx.fillStyle = theme.text
              ctx.font = `600 11px ${theme.mono}`
              ctx.textAlign = 'center'
              ctx.textBaseline = 'bottom'
              ctx.fillText(s.pointLabels[i], px, py - 7)
              ctx.fillStyle = s.color
            }
          }
          continue
        }

        if (s.style === 'area') {
          ctx.fillStyle = hexOrColorAlpha(s.color, isDark ? 0.22 : 0.16)
          ctx.beginPath()
          let started = false
          let lastPx = padL
          for (let i = 0; i < pts.length; i++) {
            const [xv, yv] = pts[i]
            if (!Number.isFinite(yv)) {
              if (started) {
                ctx.lineTo(lastPx, baseY)
                ctx.closePath()
                ctx.fill()
                ctx.beginPath()
                started = false
              }
              continue
            }
            const px = mapX(xv)
            const py = mapY(yv)
            if (!started) {
              ctx.moveTo(px, baseY)
              ctx.lineTo(px, py)
              started = true
            } else {
              ctx.lineTo(px, py)
            }
            lastPx = px
          }
          if (started) {
            ctx.lineTo(lastPx, baseY)
            ctx.closePath()
            ctx.fill()
          }
        }

        ctx.strokeStyle = s.color
        ctx.lineWidth = s.style === 'dashed' ? 1.6 : 2
        ctx.setLineDash(s.style === 'dashed' ? [6, 4] : [])
        ctx.beginPath()
        let drawing = false
        for (let i = 0; i < pts.length; i++) {
          const [xv, yv] = pts[i]
          if (!Number.isFinite(xv) || !Number.isFinite(yv)) {
            drawing = false
            continue
          }
          const px = mapX(xv)
          const py = mapY(yv)
          if (!drawing) {
            ctx.moveTo(px, py)
            drawing = true
          } else {
            ctx.lineTo(px, py)
          }
        }
        ctx.stroke()
        ctx.setLineDash([])
      }

      // Hover crosshair (snaps cleanly to nearest discrete point when applicable)
      if (hoverX !== null) {
        const scope = { ...values, x: hoverX, t: hoverX, f: hoverX }
        let crossX = hoverX
        const snappedMarkers = []
        const hasContinuousFn = compiledSeries.some((s) => !hiddenSeries[s.idx] && s.fn)
        for (let sIdx = 0; sIdx < compiledSeries.length; sIdx++) {
          const s = compiledSeries[sIdx]
          if (hiddenSeries[s.idx]) continue
          if (s.fn) {
            const yv = s.fn(scope)
            if (Number.isFinite(yv)) snappedMarkers.push({ x: hoverX, y: yv, color: s.color, halo: false })
            continue
          }
          const pts = computed.allSeriesPts[sIdx]
          if (!pts || pts.length === 0) continue
          let best = null
          let bestDist = Infinity
          for (let i = 0; i < pts.length; i++) {
            const [px, py] = pts[i]
            if (!Number.isFinite(px) || !Number.isFinite(py)) continue
            const d = Math.abs(px - hoverX)
            if (d < bestDist) { bestDist = d; best = pts[i] }
          }
          if (best) {
            if (!hasContinuousFn) crossX = best[0]
            snappedMarkers.push({ x: best[0], y: best[1], color: s.color, halo: true })
          }
        }

        const hx = mapX(crossX)
        ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.28)'
        ctx.lineWidth = 1
        ctx.setLineDash([3, 3])
        ctx.beginPath()
        ctx.moveTo(hx, padT)
        ctx.lineTo(hx, padT + plotH)
        ctx.stroke()
        ctx.setLineDash([])

        for (let i = 0; i < snappedMarkers.length; i++) {
          const m = snappedMarkers[i]
          const mx = mapX(m.x)
          const my = mapY(m.y)
          if (m.halo) {
            ctx.fillStyle = hexOrColorAlpha(m.color, 0.24)
            ctx.beginPath()
            ctx.arc(mx, my, 9.5, 0, Math.PI * 2)
            ctx.fill()
          }
          ctx.fillStyle = m.color
          ctx.beginPath()
          ctx.arc(mx, my, m.halo ? 5.2 : 4, 0, Math.PI * 2)
          ctx.fill()
        }
      }

      ctx.restore()
    }, [width, height, theme, computed, compiledSeries, hiddenSeries, hoverX, values, isLogX, xSpec.label, spec.y])

    const onMouseMove = (e) => {
      const rect = e.currentTarget.getBoundingClientRect()
      const rx = e.clientX - rect.left
      if (rx < padL || rx > padL + plotW) {
        setHoverX(null)
        return
      }
      const u = (rx - padL) / plotW
      const xv = isLogX
        ? Math.pow(10, computed.logMin + u * (computed.logMax - computed.logMin))
        : computed.xMin + u * (computed.xMax - computed.xMin)
      setHoverX(xv)
    }

    const hoverReadout = useMemo(() => {
      if (hoverX === null) return null
      const scope = { ...values, x: hoverX, t: hoverX, f: hoverX }
      const items = []
      let snappedX = hoverX
      for (let sIdx = 0; sIdx < compiledSeries.length; sIdx++) {
        const s = compiledSeries[sIdx]
        if (hiddenSeries[s.idx]) continue
        if (s.fn) {
          items.push({ label: s.label, color: s.color, y: s.fn(scope) })
          continue
        }
        const pts = computed.allSeriesPts[sIdx]
        if (!pts || pts.length === 0) continue
        let best = null
        let bestDist = Infinity
        for (let i = 0; i < pts.length; i++) {
          const [px, py] = pts[i]
          if (!Number.isFinite(px) || !Number.isFinite(py)) continue
          const d = Math.abs(px - hoverX)
          if (d < bestDist) { bestDist = d; best = pts[i] }
        }
        if (best) {
          snappedX = best[0]
          items.push({ label: s.label, color: s.color, y: best[1] })
        }
      }
      return items.length > 0 ? { x: snappedX, items } : null
    }, [hoverX, values, compiledSeries, hiddenSeries, computed.allSeriesPts])

    return h('div', { className: 'dsh-w-body', ref: wrapRef },
      h(ParamSliders, {
        params,
        values,
        onChange: (k, v) => setValues((prev) => ({ ...prev, [k]: v })),
      }),
      h('div', { className: 'dsh-w-canvas-wrap' },
        h('canvas', {
          ref: canvasRef,
          className: 'dsh-w-canvas',
          style: { width: `${width}px`, height: `${height}px` },
          onMouseMove,
          onMouseLeave: () => setHoverX(null),
        }),
        hoverReadout ? h('div', { className: 'dsh-w-tooltip' },
          h('span', { className: 'dsh-w-tooltip-x' }, `x = ${formatNumber(hoverReadout.x)}`),
          hoverReadout.items.map((it, i) => h('span', { key: i, className: 'dsh-w-tooltip-item' },
            h('span', { className: 'dsh-w-legend-swatch', style: { backgroundColor: it.color } }),
            `${it.label}: ${formatNumber(it.y)}`,
          )),
        ) : null,
      ),
      compiledSeries.length > 0 ? h('div', { className: 'dsh-w-legend' },
        compiledSeries.map((s) => h('button', {
          key: s.idx,
          type: 'button',
          className: 'dsh-w-legend-btn',
          'data-hidden': hiddenSeries[s.idx] ? 'true' : 'false',
          onClick: () => setHiddenSeries((prev) => ({ ...prev, [s.idx]: !prev[s.idx] })),
        },
          h('span', { className: 'dsh-w-legend-swatch', style: { backgroundColor: s.color } }),
          s.label,
        )),
      ) : null,
      h(MetricsBar, { metrics: spec.metrics, scope: values }),
    )
  }

  /* ------------------------------------------------------------------------
   * 2. POLAR WIDGET (Polar Curves / Antenna Radiation Patterns / Phasors)
   * ------------------------------------------------------------------------ */
  function PolarWidget({ spec, theme, fullHeight }) {
    const params = useMemo(() => normalizeParams(spec.params), [spec.params])
    const [values, setValues] = useState(() => initialParamMap(params))
    const [hiddenSeries, setHiddenSeries] = useState(() => ({}))
    const [hoverPolar, setHoverPolar] = useState(null)
    const wrapRef = useRef(null)
    const canvasRef = useRef(null)
    const width = useMeasuredWidth(wrapRef, 560)
    const size = fullHeight ? Math.min(460, width - 24) : Math.min(340, Math.max(260, width - 24))
    const palette = useMemo(() => seriesPalette(theme), [theme])

    const thetaSpec = spec.theta && typeof spec.theta === 'object' ? spec.theta : {}
    const tMin = Number.isFinite(Number(thetaSpec.min)) ? Number(thetaSpec.min) : 0
    const tMax = Number.isFinite(Number(thetaSpec.max)) && Number(thetaSpec.max) > tMin
      ? Number(thetaSpec.max)
      : Math.PI * 2
    const samples = Math.max(72, Math.min(1080, Math.round(Number(thetaSpec.samples) || 360)))
    const dbScale = Boolean(spec.dbScale)
    const dbFloor = -40

    const compiledSeries = useMemo(() => {
      const list = Array.isArray(spec.series) ? spec.series : []
      return list.map((s, idx) => {
        let fn = null
        if (typeof s.expr === 'string' && s.expr.trim()) {
          try { fn = compileMathExpression(s.expr) } catch { fn = null }
        }
        return {
          idx,
          label: typeof s.label === 'string' && s.label.trim() ? s.label : `极坐标 ${idx + 1}`,
          style: s.style || 'area',
          color: typeof s.color === 'string' && s.color.trim() ? s.color : palette[idx % palette.length],
          fn,
        }
      })
    }, [spec.series, palette])

    const compiledVectors = useMemo(() => {
      const list = Array.isArray(spec.vectors) ? spec.vectors : []
      return list.map((v, idx) => {
        let magFn = () => 1
        let angFn = () => 0
        try { magFn = compileMathExpression(v.mag !== undefined ? v.mag : 1) } catch {}
        try { angFn = compileMathExpression(v.angle !== undefined ? v.angle : 0) } catch {}
        return {
          idx,
          label: typeof v.label === 'string' ? v.label : `V${idx + 1}`,
          unit: v.unit === 'rad' ? 'rad' : 'deg',
          color: typeof v.color === 'string' && v.color.trim() ? v.color : palette[(compiledSeries.length + idx) % palette.length],
          magFn,
          angFn,
        }
      })
    }, [spec.vectors, palette, compiledSeries.length])

    const computed = useMemo(() => {
      const scope = { ...values }
      const rawCurves = compiledSeries.map((s) => {
        if (hiddenSeries[s.idx] || !s.fn) return []
        const pts = []
        for (let i = 0; i <= samples; i++) {
          const theta = tMin + (i / samples) * (tMax - tMin)
          scope.theta = theta
          scope.phi = theta
          scope.x = theta
          const r = s.fn(scope)
          pts.push([theta, Number.isFinite(r) ? r : NaN])
        }
        return pts
      })

      const vectors = compiledVectors.map((v) => {
        const mag = v.magFn(scope)
        const angRaw = v.angFn(scope)
        const rad = v.unit === 'deg' ? (angRaw * Math.PI) / 180 : angRaw
        return { ...v, mag: Number.isFinite(mag) ? mag : 0, rad: Number.isFinite(rad) ? rad : 0, deg: v.unit === 'deg' ? angRaw : (angRaw * 180) / Math.PI }
      })

      let rMax = Number.isFinite(Number(spec.rMax)) && Number(spec.rMax) > 0 ? Number(spec.rMax) : 0
      if (!rMax) {
        let peak = 0
        for (let c = 0; c < rawCurves.length; c++) {
          for (let i = 0; i < rawCurves[c].length; i++) {
            const rv = Math.abs(rawCurves[c][i][1])
            if (Number.isFinite(rv) && rv > peak) peak = rv
          }
        }
        for (let i = 0; i < vectors.length; i++) {
          const mv = Math.abs(vectors[i].mag)
          if (Number.isFinite(mv) && mv > peak) peak = mv
        }
        rMax = peak > 1e-9 ? peak * 1.08 : 1
      }
      return { rawCurves, vectors, rMax }
    }, [compiledSeries, compiledVectors, hiddenSeries, values, samples, tMin, tMax, spec.rMax])

    const cx = width / 2
    const cy = size / 2
    const radius = Math.max(60, size / 2 - 32)

    const mapRadius = (r) => {
      if (dbScale) {
        const norm = Math.abs(r) / (computed.rMax || 1)
        const db = 20 * Math.log10(Math.max(norm, 1e-6))
        const clamped = Math.max(dbFloor, Math.min(0, db))
        return ((clamped - dbFloor) / (0 - dbFloor)) * radius
      }
      return Math.min(radius * 1.05, (Math.max(0, r) / (computed.rMax || 1)) * radius)
    }

    useEffect(() => {
      const canvas = canvasRef.current
      if (!canvas || typeof window === 'undefined') return
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5)
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(size * dpr)
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.scale(dpr, dpr)

      ctx.fillStyle = theme.bg
      ctx.fillRect(0, 0, width, size)

      const isDark = theme.scheme === 'dark'
      const ringColor = isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.1)'
      const spokeColor = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.07)'
      ctx.font = `11px ${theme.mono}`

      // Concentric rings
      const rings = 4
      for (let i = 1; i <= rings; i++) {
        const rr = (i / rings) * radius
        ctx.strokeStyle = ringColor
        ctx.lineWidth = i === rings ? 1.3 : 1
        ctx.beginPath()
        ctx.arc(cx, cy, rr, 0, Math.PI * 2)
        ctx.stroke()

        const label = dbScale
          ? `${Math.round(dbFloor + (i / rings) * (0 - dbFloor))}dB`
          : formatNumber((i / rings) * computed.rMax)
        ctx.fillStyle = theme.muted
        ctx.textAlign = 'left'
        ctx.textBaseline = 'bottom'
        ctx.fillText(label, cx + 4, cy - rr + 12)
      }

      // Angle spokes every 30 deg
      for (let deg = 0; deg < 360; deg += 30) {
        const rad = (deg * Math.PI) / 180
        const ex = cx + Math.cos(rad) * radius
        const ey = cy - Math.sin(rad) * radius
        ctx.strokeStyle = deg % 90 === 0 ? ringColor : spokeColor
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.moveTo(cx, cy)
        ctx.lineTo(ex, ey)
        ctx.stroke()

        const lx = cx + Math.cos(rad) * (radius + 16)
        const ly = cy - Math.sin(rad) * (radius + 16)
        ctx.fillStyle = theme.muted
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(`${deg}°`, lx, ly)
      }

      // Draw polar curves
      for (let sIdx = 0; sIdx < compiledSeries.length; sIdx++) {
        const s = compiledSeries[sIdx]
        const pts = computed.rawCurves[sIdx]
        if (!pts || pts.length === 0) continue

        const drawPath = () => {
          ctx.beginPath()
          let started = false
          for (let i = 0; i < pts.length; i++) {
            const [theta, rRaw] = pts[i]
            if (!Number.isFinite(rRaw)) {
              started = false
              continue
            }
            // Handle negative r by flipping angle by pi (standard math polar convention)
            const effTheta = rRaw < 0 ? theta + Math.PI : theta
            const rr = mapRadius(Math.abs(rRaw))
            const px = cx + Math.cos(effTheta) * rr
            const py = cy - Math.sin(effTheta) * rr
            if (!started) {
              ctx.moveTo(px, py)
              started = true
            } else {
              ctx.lineTo(px, py)
            }
          }
        }

        if (s.style === 'area') {
          drawPath()
          ctx.fillStyle = hexOrColorAlpha(s.color, isDark ? 0.22 : 0.16)
          ctx.fill()
        }
        drawPath()
        ctx.strokeStyle = s.color
        ctx.lineWidth = s.style === 'dashed' ? 1.6 : 2.1
        ctx.setLineDash(s.style === 'dashed' ? [6, 4] : [])
        ctx.stroke()
        ctx.setLineDash([])
      }

      // Draw phasor vectors
      for (let i = 0; i < computed.vectors.length; i++) {
        const v = computed.vectors[i]
        const rr = mapRadius(Math.abs(v.mag))
        const effRad = v.mag < 0 ? v.rad + Math.PI : v.rad
        const ex = cx + Math.cos(effRad) * rr
        const ey = cy - Math.sin(effRad) * rr
        ctx.strokeStyle = v.color
        ctx.fillStyle = v.color
        ctx.lineWidth = 2.4
        ctx.beginPath()
        ctx.moveTo(cx, cy)
        ctx.lineTo(ex, ey)
        ctx.stroke()

        // Arrow head
        const headLen = 9
        const angle = Math.atan2(ey - cy, ex - cx)
        ctx.beginPath()
        ctx.moveTo(ex, ey)
        ctx.lineTo(ex - headLen * Math.cos(angle - Math.PI / 7), ey - headLen * Math.sin(angle - Math.PI / 7))
        ctx.lineTo(ex - headLen * Math.cos(angle + Math.PI / 7), ey - headLen * Math.sin(angle + Math.PI / 7))
        ctx.closePath()
        ctx.fill()

        ctx.font = `600 11px ${theme.mono}`
        ctx.textAlign = 'left'
        ctx.textBaseline = 'middle'
        ctx.fillText(`${v.label} (${formatNumber(v.mag)}∠${formatNumber(v.deg, 1)}°)`, ex + 6, ey - 6)
      }

      // Hover ray
      if (hoverPolar) {
        const ex = cx + Math.cos(hoverPolar.rad) * radius
        const ey = cy - Math.sin(hoverPolar.rad) * radius
        ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.38)' : 'rgba(0,0,0,0.32)'
        ctx.lineWidth = 1
        ctx.setLineDash([4, 3])
        ctx.beginPath()
        ctx.moveTo(cx, cy)
        ctx.lineTo(ex, ey)
        ctx.stroke()
        ctx.setLineDash([])
      }
    }, [width, size, theme, computed, compiledSeries, hoverPolar, dbScale, cx, cy, radius])

    const onMouseMove = (e) => {
      const rect = e.currentTarget.getBoundingClientRect()
      const dx = e.clientX - rect.left - cx
      const dy = cy - (e.clientY - rect.top)
      const dist = Math.hypot(dx, dy)
      if (dist > radius + 10) {
        setHoverPolar(null)
        return
      }
      let rad = Math.atan2(dy, dx)
      if (rad < 0) rad += Math.PI * 2
      const deg = (rad * 180) / Math.PI
      const rVal = (dist / radius) * computed.rMax
      setHoverPolar({ rad, deg, rVal })
    }

    return h('div', { className: 'dsh-w-body', ref: wrapRef },
      h(ParamSliders, {
        params,
        values,
        onChange: (k, v) => setValues((prev) => ({ ...prev, [k]: v })),
      }),
      h('div', { className: 'dsh-w-canvas-wrap' },
        h('canvas', {
          ref: canvasRef,
          className: 'dsh-w-canvas',
          style: { width: `${width}px`, height: `${size}px` },
          onMouseMove,
          onMouseLeave: () => setHoverPolar(null),
        }),
        hoverPolar ? h('div', { className: 'dsh-w-tooltip' },
          h('span', { className: 'dsh-w-tooltip-x' }, `θ = ${formatNumber(hoverPolar.deg, 1)}°`),
          h('span', { className: 'dsh-w-tooltip-item' }, `r = ${formatNumber(hoverPolar.rVal)}`),
        ) : null,
      ),
      compiledSeries.length > 0 ? h('div', { className: 'dsh-w-legend' },
        compiledSeries.map((s) => h('button', {
          key: s.idx,
          type: 'button',
          className: 'dsh-w-legend-btn',
          'data-hidden': hiddenSeries[s.idx] ? 'true' : 'false',
          onClick: () => setHiddenSeries((prev) => ({ ...prev, [s.idx]: !prev[s.idx] })),
        },
          h('span', { className: 'dsh-w-legend-swatch', style: { backgroundColor: s.color } }),
          s.label,
        )),
      ) : null,
      h(MetricsBar, { metrics: spec.metrics, scope: values }),
    )
  }

  /* ------------------------------------------------------------------------
   * 3. CHART WIDGET (Bar / Line / Pie-Donut / Scatter, slider-reactive)
   * ------------------------------------------------------------------------ */
  function ChartWidget({ spec, theme, fullHeight }) {
    const params = useMemo(() => normalizeParams(spec.params), [spec.params])
    const [values, setValues] = useState(() => initialParamMap(params))
    const [hoverIdx, setHoverIdx] = useState(null)
    const wrapRef = useRef(null)
    const canvasRef = useRef(null)
    const width = useMeasuredWidth(wrapRef, 560)
    const height = fullHeight ? 380 : 270
    const palette = useMemo(() => seriesPalette(theme), [theme])
    const chartType = spec.chartType || 'bar'
    const labels = Array.isArray(spec.labels) ? spec.labels.map(String) : []

    const datasets = useMemo(() => {
      const list = Array.isArray(spec.datasets) ? spec.datasets : []
      return list.map((ds, idx) => {
        let vals = []
        if (Array.isArray(ds.valueExprs)) {
          vals = ds.valueExprs.map((ex) => {
            try { return compileMathExpression(ex)(values) } catch { return 0 }
          })
        } else if (Array.isArray(ds.values)) {
          vals = ds.values.map((v) => Number(v) || 0)
        }
        return {
          label: typeof ds.label === 'string' ? ds.label : `系列 ${idx + 1}`,
          color: typeof ds.color === 'string' && ds.color.trim() ? ds.color : palette[idx % palette.length],
          values: vals,
          points: Array.isArray(ds.points) ? ds.points : null,
        }
      })
    }, [spec.datasets, values, palette])

    useEffect(() => {
      const canvas = canvasRef.current
      if (!canvas || typeof window === 'undefined') return
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5)
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.scale(dpr, dpr)

      ctx.fillStyle = theme.bg
      ctx.fillRect(0, 0, width, height)

      const isDark = theme.scheme === 'dark'
      const gridColor = isDark ? 'rgba(255,255,255,0.09)' : 'rgba(0,0,0,0.08)'
      ctx.font = `11px ${theme.mono}`

      if (chartType === 'pie') {
        const vals = datasets[0] ? datasets[0].values : []
        const total = vals.reduce((acc, v) => acc + Math.max(0, v), 0) || 1
        const cx = width * 0.36
        const cy = height / 2
        const outerR = Math.min(cx - 20, cy - 18)
        const innerR = outerR * 0.54
        let start = -Math.PI / 2

        for (let i = 0; i < vals.length; i++) {
          const slice = (Math.max(0, vals[i]) / total) * Math.PI * 2
          const end = start + slice
          ctx.fillStyle = palette[i % palette.length]
          ctx.beginPath()
          ctx.arc(cx, cy, hoverIdx === i ? outerR + 5 : outerR, start, end)
          ctx.arc(cx, cy, innerR, end, start, true)
          ctx.closePath()
          ctx.fill()
          start = end
        }

        ctx.fillStyle = theme.text
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.font = `600 14px ${theme.mono}`
        const centerMain = hoverIdx !== null && vals[hoverIdx] !== undefined
          ? `${formatNumber((vals[hoverIdx] / total) * 100, 1)}%`
          : formatNumber(total)
        ctx.fillText(centerMain, cx, cy - 6)
        ctx.fillStyle = theme.muted
        ctx.font = `11px ${theme.font}`
        ctx.fillText(hoverIdx !== null ? (labels[hoverIdx] || '') : '总计', cx, cy + 12)

        // Right-hand legend list
        const lx = width * 0.64
        let ly = Math.max(24, cy - (vals.length * 22) / 2)
        ctx.textAlign = 'left'
        for (let i = 0; i < vals.length; i++) {
          const pct = (Math.max(0, vals[i]) / total) * 100
          ctx.fillStyle = palette[i % palette.length]
          ctx.fillRect(lx, ly - 5, 10, 10)
          ctx.fillStyle = theme.text
          ctx.fillText(`${labels[i] || `项 ${i + 1}`}  ${formatNumber(vals[i])} (${formatNumber(pct, 1)}%)`, lx + 16, ly)
          ly += 22
        }
        return
      }

      const padL = 52
      const padR = 18
      const padT = 18
      const padB = 34
      const plotW = Math.max(80, width - padL - padR)
      const plotH = Math.max(80, height - padT - padB)

      if (chartType === 'scatter') {
        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity
        for (let d = 0; d < datasets.length; d++) {
          const pts = datasets[d].points || []
          for (let i = 0; i < pts.length; i++) {
            const x = Number(pts[i][0])
            const y = Number(pts[i][1])
            if (Number.isFinite(x) && Number.isFinite(y)) {
              if (x < minX) minX = x
              if (x > maxX) maxX = x
              if (y < minY) minY = y
              if (y > maxY) maxY = y
            }
          }
        }
        if (!Number.isFinite(minX)) { minX = 0; maxX = 10; minY = 0; maxY = 10 }
        const dx = (maxX - minX) || 1
        const dy = (maxY - minY) || 1
        minX -= dx * 0.08; maxX += dx * 0.08
        minY -= dy * 0.1; maxY += dy * 0.1

        for (let i = 0; i <= 4; i++) {
          const py = padT + (i / 4) * plotH
          ctx.strokeStyle = gridColor
          ctx.beginPath(); ctx.moveTo(padL, py); ctx.lineTo(padL + plotW, py); ctx.stroke()
          ctx.fillStyle = theme.muted; ctx.textAlign = 'right'; ctx.textBaseline = 'middle'
          ctx.fillText(formatNumber(maxY - (i / 4) * (maxY - minY)), padL - 7, py)
        }
        for (let d = 0; d < datasets.length; d++) {
          ctx.fillStyle = datasets[d].color
          const pts = datasets[d].points || []
          for (let i = 0; i < pts.length; i++) {
            const px = padL + ((Number(pts[i][0]) - minX) / (maxX - minX)) * plotW
            const py = padT + (1 - (Number(pts[i][1]) - minY) / (maxY - minY)) * plotH
            ctx.beginPath(); ctx.arc(px, py, 4.5, 0, Math.PI * 2); ctx.fill()
          }
        }
        return
      }

      // Bar, Stem (spectrum / discrete), & Line charts
      const hasFixedY = Boolean(spec.y && Number.isFinite(Number(spec.y.min)) && Number.isFinite(Number(spec.y.max)) && Number(spec.y.max) > Number(spec.y.min))
      let rawLo = hasFixedY ? Number(spec.y.min) : 0
      let rawHi = hasFixedY ? Number(spec.y.max) : -Infinity
      if (!hasFixedY) {
        for (let d = 0; d < datasets.length; d++) {
          for (let i = 0; i < datasets[d].values.length; i++) {
            const v = datasets[d].values[i]
            if (v < rawLo) rawLo = v
            if (v > rawHi) rawHi = v
          }
        }
        if (!Number.isFinite(rawHi) || rawHi <= rawLo) rawHi = rawLo + 1
        // Give stem/bar tops breathing room for markers & value labels without breaking clean ticks
        rawHi += (rawHi - rawLo) * 0.14
        if (rawLo < 0) rawLo -= (rawHi - rawLo) * 0.08
      }

      const yScale = hasFixedY
        ? {
          min: rawLo,
          max: rawHi,
          ticks: niceTicksInRange(rawLo, rawHi, 5),
        }
        : niceScale(rawLo, rawHi, 5)

      const lo = yScale.min
      const hi = yScale.max
      const mapY = (v) => padT + (1 - (v - lo) / (hi - lo || 1)) * plotH
      const count = Math.max(labels.length, ...datasets.map((d) => d.values.length), 1)
      const zeroColor = isDark ? 'rgba(255,255,255,0.28)' : 'rgba(0,0,0,0.24)'

      // Horizontal grid with clean ticks
      ctx.textAlign = 'right'
      ctx.textBaseline = 'middle'
      for (let i = 0; i < yScale.ticks.length; i++) {
        const yv = yScale.ticks[i]
        const py = mapY(yv)
        const isZero = Math.abs(yv) < 1e-9
        ctx.strokeStyle = isZero ? zeroColor : gridColor
        ctx.lineWidth = isZero ? 1.3 : 1
        ctx.beginPath(); ctx.moveTo(padL, py); ctx.lineTo(padL + plotW, py); ctx.stroke()
        ctx.fillStyle = theme.muted
        ctx.fillText(formatNumber(yv), padL - 8, py)
      }

      // X labels & subtle vertical stems guide for spectrum
      const slotW = plotW / count
      ctx.textAlign = 'center'
      ctx.textBaseline = 'top'
      ctx.fillStyle = theme.muted
      for (let i = 0; i < count; i++) {
        const cx = padL + (i + 0.5) * slotW
        if (chartType === 'stem') {
          ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.04)'
          ctx.lineWidth = 1
          ctx.beginPath(); ctx.moveTo(cx, padT); ctx.lineTo(cx, padT + plotH); ctx.stroke()
        }
        if (labels[i]) ctx.fillText(labels[i].slice(0, 14), cx, padT + plotH + 8)
      }

      // Optional Y axis label
      if (spec.y && spec.y.label) {
        ctx.save()
        ctx.translate(12, padT + plotH / 2)
        ctx.rotate(-Math.PI / 2)
        ctx.fillStyle = theme.muted
        ctx.textAlign = 'center'
        ctx.textBaseline = 'top'
        ctx.fillText(String(spec.y.label), 0, 0)
        ctx.restore()
      }

      const zeroY = Math.min(padT + plotH, Math.max(padT, mapY(0)))

      if (chartType === 'stem') {
        const dsCount = Math.max(datasets.length, 1)
        const offsetStep = dsCount > 1 ? Math.min(14, (slotW * 0.4) / dsCount) : 0
        const showValueLabels = count * dsCount <= 16

        for (let i = 0; i < count; i++) {
          const slotCenter = padL + (i + 0.5) * slotW
          if (hoverIdx === i) {
            ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.18)'
            ctx.lineWidth = 1
            ctx.setLineDash([3, 3])
            ctx.beginPath(); ctx.moveTo(slotCenter, padT); ctx.lineTo(slotCenter, padT + plotH); ctx.stroke()
            ctx.setLineDash([])
          }
          for (let d = 0; d < datasets.length; d++) {
            const ds = datasets[d]
            const v = ds.values[i]
            if (!Number.isFinite(v)) continue
            const px = slotCenter + (d - (dsCount - 1) / 2) * offsetStep
            const py = mapY(v)
            const hovered = hoverIdx === i

            // Crisp vertical spectral line
            ctx.strokeStyle = ds.color
            ctx.lineWidth = hovered ? 3 : 2.2
            ctx.lineCap = 'round'
            ctx.beginPath()
            ctx.moveTo(px, zeroY)
            ctx.lineTo(px, py)
            ctx.stroke()

            // Soft halo on hover
            if (hovered) {
              ctx.fillStyle = hexOrColorAlpha(ds.color, 0.24)
              ctx.beginPath()
              ctx.arc(px, py, 10, 0, Math.PI * 2)
              ctx.fill()
            }

            // Spectral impulse dot
            ctx.fillStyle = ds.color
            ctx.beginPath()
            ctx.arc(px, py, hovered ? 5.5 : 4.2, 0, Math.PI * 2)
            ctx.fill()

            // Direct readout above each impulse when sparse enough
            if (showValueLabels) {
              ctx.fillStyle = hovered ? theme.text : theme.muted
              ctx.font = `${hovered ? '600 ' : ''}11px ${theme.mono}`
              ctx.textAlign = 'center'
              ctx.textBaseline = v >= 0 ? 'bottom' : 'top'
              ctx.fillText(formatNumber(v), px, v >= 0 ? py - 8 : py + 8)
            }
          }
        }
      } else if (chartType === 'bar') {
        const dsCount = Math.max(datasets.length, 1)
        const maxBarW = dsCount === 1 ? 44 : 30
        const gap = dsCount > 1 ? 4 : 0
        const rawBarW = (slotW * 0.68 - gap * (dsCount - 1)) / dsCount
        const barW = Math.max(6, Math.min(maxBarW, rawBarW))
        const totalGroupW = barW * dsCount + gap * (dsCount - 1)
        for (let i = 0; i < count; i++) {
          const groupLeft = padL + (i + 0.5) * slotW - totalGroupW / 2
          for (let d = 0; d < datasets.length; d++) {
            const v = datasets[d].values[i] || 0
            const bx = groupLeft + d * (barW + gap)
            const by = mapY(v)
            ctx.fillStyle = hoverIdx === i ? datasets[d].color : hexOrColorAlpha(datasets[d].color, 0.85)
            const top = Math.min(by, zeroY)
            const hBar = Math.max(2, Math.abs(zeroY - by))
            drawTopRoundedBar(ctx, bx, top, barW, hBar, 5, v < 0)
          }
        }
      } else {
        for (let d = 0; d < datasets.length; d++) {
          const ds = datasets[d]
          ctx.strokeStyle = ds.color
          ctx.lineWidth = 2.2
          ctx.beginPath()
          for (let i = 0; i < ds.values.length; i++) {
            const px = padL + (i + 0.5) * slotW
            const py = mapY(ds.values[i])
            if (i === 0) ctx.moveTo(px, py)
            else ctx.lineTo(px, py)
          }
          ctx.stroke()
          ctx.fillStyle = ds.color
          for (let i = 0; i < ds.values.length; i++) {
            const px = padL + (i + 0.5) * slotW
            const py = mapY(ds.values[i])
            ctx.beginPath(); ctx.arc(px, py, hoverIdx === i ? 5 : 3.5, 0, Math.PI * 2); ctx.fill()
          }
        }
      }
    }, [width, height, theme, chartType, datasets, labels, palette, hoverIdx, spec.y])

    const onMouseMove = (e) => {
      const rect = e.currentTarget.getBoundingClientRect()
      const rx = e.clientX - rect.left
      const ry = e.clientY - rect.top
      if (chartType === 'pie') {
        const vals = datasets[0] ? datasets[0].values : []
        const total = vals.reduce((a, b) => a + Math.max(0, b), 0) || 1
        const cx = width * 0.36
        const cy = height / 2
        const dist = Math.hypot(rx - cx, ry - cy)
        const outerR = Math.min(cx - 20, cy - 18)
        if (dist > outerR + 8 || dist < outerR * 0.45) { setHoverIdx(null); return }
        let ang = Math.atan2(ry - cy, rx - cx) + Math.PI / 2
        if (ang < 0) ang += Math.PI * 2
        let acc = 0
        for (let i = 0; i < vals.length; i++) {
          acc += (Math.max(0, vals[i]) / total) * Math.PI * 2
          if (ang <= acc) { setHoverIdx(i); return }
        }
        return
      }
      const padL = 52
      const plotW = Math.max(80, width - padL - 18)
      const count = Math.max(labels.length, ...datasets.map((d) => d.values.length), 1)
      if (rx < padL || rx > padL + plotW) { setHoverIdx(null); return }
      const idx = Math.floor(((rx - padL) / plotW) * count)
      setHoverIdx(idx >= 0 && idx < count ? idx : null)
    }

    return h('div', { className: 'dsh-w-body', ref: wrapRef },
      h(ParamSliders, {
        params,
        values,
        onChange: (k, v) => setValues((prev) => ({ ...prev, [k]: v })),
      }),
      h('div', { className: 'dsh-w-canvas-wrap' },
        h('canvas', {
          ref: canvasRef,
          className: 'dsh-w-canvas',
          style: { width: `${width}px`, height: `${height}px` },
          onMouseMove,
          onMouseLeave: () => setHoverIdx(null),
        }),
        hoverIdx !== null && chartType !== 'pie' && chartType !== 'scatter' ? h('div', { className: 'dsh-w-tooltip' },
          h('span', { className: 'dsh-w-tooltip-x' }, labels[hoverIdx] || `#${hoverIdx + 1}`),
          datasets.map((ds, i) => h('span', { key: i, className: 'dsh-w-tooltip-item' },
            h('span', { className: 'dsh-w-legend-swatch', style: { backgroundColor: ds.color } }),
            `${ds.label}: ${formatNumber(ds.values[hoverIdx])}`,
          )),
        ) : null,
      ),
      datasets.length > 1 && chartType !== 'pie' ? h('div', { className: 'dsh-w-legend' },
        datasets.map((ds, i) => h('span', { key: i, className: 'dsh-w-legend-static' },
          h('span', { className: 'dsh-w-legend-swatch', style: { backgroundColor: ds.color } }),
          ds.label,
        )),
      ) : null,
      h(MetricsBar, { metrics: spec.metrics, scope: values }),
    )
  }

  /* ------------------------------------------------------------------------
   * 4. CALCULATOR WIDGET (Interactive Formula Calculator & KPI Cards)
   * ------------------------------------------------------------------------ */
  function CalculatorWidget({ spec }) {
    const params = useMemo(() => normalizeParams(spec.params), [spec.params])
    const [values, setValues] = useState(() => initialParamMap(params))

    const outputs = useMemo(() => {
      const list = Array.isArray(spec.outputs) ? spec.outputs : []
      return list.map((o, idx) => {
        let fn = () => NaN
        try { fn = compileMathExpression(o.expr !== undefined ? o.expr : o.value) } catch {}
        return {
          idx,
          label: typeof o.label === 'string' ? o.label : `结果 ${idx + 1}`,
          unit: typeof o.unit === 'string' ? o.unit : '',
          precision: typeof o.precision === 'number' ? o.precision : undefined,
          highlight: Boolean(o.highlight),
          note: typeof o.note === 'string' ? o.note : '',
          fn,
        }
      })
    }, [spec.outputs])

    return h('div', { className: 'dsh-w-body' },
      h(ParamSliders, {
        params,
        values,
        editable: true,
        onChange: (k, v) => setValues((prev) => ({ ...prev, [k]: v })),
      }),
      h('div', { className: 'dsh-w-kpi-grid' },
        outputs.map((o) => {
          const val = o.fn(values)
          return h('div', {
            key: o.idx,
            className: 'dsh-w-kpi-card',
            'data-highlight': o.highlight ? 'true' : 'false',
          },
            h('div', { className: 'dsh-w-kpi-label' }, o.label),
            h('div', { className: 'dsh-w-kpi-value' },
              formatNumber(val, o.precision),
              o.unit ? h('span', { className: 'dsh-w-kpi-unit' }, ` ${o.unit}`) : null,
            ),
            o.note ? h('div', { className: 'dsh-w-kpi-note' }, o.note) : null,
          )
        }),
      ),
    )
  }

  /* ------------------------------------------------------------------------
   * 5. QUIZ WIDGET (Interactive Study Quiz with Instant Feedback)
   * ------------------------------------------------------------------------ */
  function QuizWidget({ spec }) {
    const questions = Array.isArray(spec.questions) ? spec.questions : []
    const [answers, setAnswers] = useState(() => ({}))

    const answeredCount = Object.keys(answers).length
    const correctCount = questions.reduce((acc, q, idx) => (answers[idx] === q.answer ? acc + 1 : acc), 0)

    return h('div', { className: 'dsh-w-body' },
      h('div', { className: 'dsh-w-quiz-bar' },
        h('span', null, `进度 ${answeredCount} / ${questions.length}`),
        h('span', { className: 'dsh-w-quiz-score' }, `正确 ${correctCount} / ${answeredCount}`),
      ),
      h('div', { className: 'dsh-w-quiz-list' },
        questions.map((q, qIdx) => {
          const picked = answers[qIdx]
          const hasPicked = picked !== undefined
          const opts = Array.isArray(q.options) ? q.options : []
          return h('div', { key: qIdx, className: 'dsh-w-quiz-item' },
            h('div', { className: 'dsh-w-quiz-q' }, `${qIdx + 1}. ${q.question}`),
            h('div', { className: 'dsh-w-quiz-opts' },
              opts.map((opt, oIdx) => {
                let state = 'idle'
                if (hasPicked) {
                  if (oIdx === q.answer) state = 'correct'
                  else if (oIdx === picked) state = 'wrong'
                }
                return h('button', {
                  key: oIdx,
                  type: 'button',
                  className: 'dsh-w-quiz-opt',
                  'data-state': state,
                  disabled: hasPicked,
                  onClick: () => setAnswers((prev) => ({ ...prev, [qIdx]: oIdx })),
                }, `${String.fromCharCode(65 + oIdx)}. ${opt}`)
              }),
            ),
            hasPicked && q.explanation ? h('div', {
              className: 'dsh-w-quiz-exp',
              'data-correct': picked === q.answer ? 'true' : 'false',
            }, q.explanation) : null,
          )
        }),
      ),
    )
  }

  /* ------------------------------------------------------------------------
   * 6. FLASHCARDS WIDGET (Flip Deck + Mastery Tracking)
   * ------------------------------------------------------------------------ */
  function FlashcardsWidget({ spec }) {
    const initialCards = Array.isArray(spec.cards) ? spec.cards : []
    const [order, setOrder] = useState(() => initialCards.map((_, i) => i))
    const [pos, setPos] = useState(0)
    const [flipped, setFlipped] = useState(false)
    const [mastered, setMastered] = useState(() => ({}))

    if (initialCards.length === 0) return h('div', { className: 'dsh-w-body' }, '暂无卡片内容')
    const cardIdx = order[pos] !== undefined ? order[pos] : 0
    const card = initialCards[cardIdx] || {}
    const masteredCount = Object.values(mastered).filter(Boolean).length

    const go = (delta) => {
      setFlipped(false)
      setPos((p) => (p + delta + order.length) % order.length)
    }

    const shuffle = () => {
      const next = [...order]
      for (let i = next.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1))
        const tmp = next[i]; next[i] = next[j]; next[j] = tmp
      }
      setOrder(next)
      setPos(0)
      setFlipped(false)
    }

    return h('div', { className: 'dsh-w-body' },
      h('div', { className: 'dsh-w-quiz-bar' },
        h('span', null, `卡片 ${pos + 1} / ${order.length}${card.tag ? ` · ${card.tag}` : ''}`),
        h('span', { className: 'dsh-w-quiz-score' }, `已掌握 ${masteredCount} / ${initialCards.length}`),
      ),
      h('div', {
        className: 'dsh-w-flashcard',
        'data-flipped': flipped ? 'true' : 'false',
        onClick: () => setFlipped((f) => !f),
        role: 'button',
        tabIndex: 0,
      },
        h('div', { className: 'dsh-w-flashcard-side' }, flipped ? '答案 / 解析（点击翻回）' : '问题 / 概念（点击翻转）'),
        h('div', { className: 'dsh-w-flashcard-text' }, flipped ? (card.back || '') : (card.front || '')),
      ),
      h('div', { className: 'dsh-w-flash-controls' },
        h('button', { type: 'button', className: 'dsh-widget-btn', onClick: () => go(-1) }, '← 上一张'),
        h('button', { type: 'button', className: 'dsh-widget-btn', onClick: () => setFlipped((f) => !f) }, '翻转'),
        h('button', {
          type: 'button',
          className: 'dsh-widget-btn',
          'data-active': mastered[cardIdx] ? 'true' : 'false',
          onClick: () => setMastered((prev) => ({ ...prev, [cardIdx]: !prev[cardIdx] })),
        }, mastered[cardIdx] ? '✓ 已掌握' : '标记已掌握'),
        h('button', { type: 'button', className: 'dsh-widget-btn', onClick: shuffle }, '洗牌'),
        h('button', { type: 'button', className: 'dsh-widget-btn', onClick: () => go(1) }, '下一张 →'),
      ),
    )
  }

  /* ------------------------------------------------------------------------
   * 7. TIMELINE WIDGET (Interactive Chronological / Protocol Stepper)
   * ------------------------------------------------------------------------ */
  function TimelineWidget({ spec }) {
    const items = Array.isArray(spec.items) ? spec.items : []
    const [active, setActive] = useState(0)

    if (items.length === 0) return h('div', { className: 'dsh-w-body' }, '暂无时间线节点')
    const cur = items[Math.min(active, items.length - 1)]

    return h('div', { className: 'dsh-w-body' },
      h('div', { className: 'dsh-w-timeline-rail' },
        items.map((it, idx) => h('button', {
          key: idx,
          type: 'button',
          className: 'dsh-w-timeline-node',
          'data-active': idx === active ? 'true' : 'false',
          onClick: () => setActive(idx),
        },
          h('span', { className: 'dsh-w-timeline-time' }, it.time || `#${idx + 1}`),
          h('span', { className: 'dsh-w-timeline-title' }, it.title || ''),
        )),
      ),
      h('div', { className: 'dsh-w-timeline-detail' },
        h('div', { className: 'dsh-w-timeline-detail-head' },
          h('strong', null, `${cur.time ? cur.time + ' · ' : ''}${cur.title || ''}`),
          cur.tag ? h('span', { className: 'dsh-widget-badge' }, cur.tag) : null,
        ),
        cur.summary ? h('div', { className: 'dsh-w-timeline-summary' }, cur.summary) : null,
        cur.detail ? h('div', { className: 'dsh-w-timeline-text' }, cur.detail) : null,
        h('div', { className: 'dsh-w-flash-controls' },
          h('button', {
            type: 'button',
            className: 'dsh-widget-btn',
            disabled: active <= 0,
            onClick: () => setActive((i) => Math.max(0, i - 1)),
          }, '← 上一步'),
          h('span', { className: 'dsh-widget-trace-hint' }, `${active + 1} / ${items.length}`),
          h('button', {
            type: 'button',
            className: 'dsh-widget-btn',
            disabled: active >= items.length - 1,
            onClick: () => setActive((i) => Math.min(items.length - 1, i + 1)),
          }, '下一步 →'),
        ),
      ),
    )
  }

  /* ------------------------------------------------------------------------
   * 8. COMPARE WIDGET (Searchable, Sortable Comparison Matrix)
   * ------------------------------------------------------------------------ */
  function CompareWidget({ spec }) {
    const columns = Array.isArray(spec.columns) ? spec.columns.map(String) : []
    const rawRows = Array.isArray(spec.rows) ? spec.rows : []
    const highlightCol = typeof spec.highlightCol === 'number' ? spec.highlightCol : -1
    const [query, setQuery] = useState('')
    const [sortCol, setSortCol] = useState(-1)
    const [sortAsc, setSortAsc] = useState(true)

    const visibleRows = useMemo(() => {
      const q = query.trim().toLowerCase()
      const filtered = q
        ? rawRows.filter((r) => Array.isArray(r) && r.some((cell) => String(cell).toLowerCase().includes(q)))
        : rawRows
      if (sortCol < 0) return filtered
      return [...filtered].sort((a, b) => {
        const av = a[sortCol] !== undefined ? String(a[sortCol]) : ''
        const bv = b[sortCol] !== undefined ? String(b[sortCol]) : ''
        const an = Number(av.replace(/[^\d.+-]/g, ''))
        const bn = Number(bv.replace(/[^\d.+-]/g, ''))
        const cmp = (Number.isFinite(an) && Number.isFinite(bn) && av.match(/\d/) && bv.match(/\d/))
          ? an - bn
          : av.localeCompare(bv, 'zh-CN')
        return sortAsc ? cmp : -cmp
      })
    }, [rawRows, query, sortCol, sortAsc])

    const toggleSort = (colIdx) => {
      if (sortCol === colIdx) setSortAsc((v) => !v)
      else { setSortCol(colIdx); setSortAsc(true) }
    }

    return h('div', { className: 'dsh-w-body' },
      rawRows.length > 3 ? h('div', { className: 'dsh-w-compare-bar' },
        h('input', {
          type: 'search',
          className: 'dsh-w-search',
          placeholder: '按关键词筛选对比项…',
          value: query,
          onChange: (e) => setQuery(e.target.value),
        }),
      ) : null,
      h('div', { className: 'dsh-w-table-wrap' },
        h('table', { className: 'dsh-w-table' },
          h('thead', null,
            h('tr', null,
              columns.map((col, cIdx) => h('th', {
                key: cIdx,
                'data-highlight': cIdx === highlightCol ? 'true' : 'false',
                onClick: () => toggleSort(cIdx),
                title: '点击按此列排序',
              }, `${col}${sortCol === cIdx ? (sortAsc ? ' ↑' : ' ↓') : ''}`)),
            ),
          ),
          h('tbody', null,
            visibleRows.map((row, rIdx) => h('tr', { key: rIdx },
              columns.map((_, cIdx) => h('td', {
                key: cIdx,
                'data-highlight': cIdx === highlightCol ? 'true' : 'false',
              }, row && row[cIdx] !== undefined ? String(row[cIdx]) : '')),
            )),
          ),
        ),
      ),
      spec.notes ? h('div', { className: 'dsh-w-compare-notes' }, String(spec.notes)) : null,
    )
  }

  /* ------------------------------------------------------------------------
   * 9. DIAGRAM WIDGET (Flowcharts / Architectures / State Machines / Concept Maps)
   * ------------------------------------------------------------------------ */
  const DIAGRAM_KIND_LABELS = {
    start: '起点',
    process: '步骤',
    state: '状态',
    decision: '分支判断',
    data: '数据 / 存储',
    store: '数据 / 存储',
    end: '终点',
  }

  function measureTextPx(str, scale) {
    const s = String(str || '')
    const k = scale || 1
    let px = 0
    for (let i = 0; i < s.length; i++) {
      px += s.charCodeAt(i) > 255 ? 12.6 * k : 7.1 * k
    }
    return px
  }

  function wrapDiagramText(text, maxPx, maxLines, scale) {
    const clean = String(text || '').trim().replace(/\s+/g, ' ')
    if (!clean) return []
    const limit = Math.max(1, maxLines || 2)
    if (measureTextPx(clean, scale) <= maxPx) return [clean]

    const lines = []
    let rest = clean
    for (let lineIdx = 0; lineIdx < limit && rest.length > 0; lineIdx++) {
      if (lineIdx === limit - 1) {
        if (measureTextPx(rest, scale) <= maxPx) {
          lines.push(rest)
        } else {
          let cut = rest.length
          while (cut > 1 && measureTextPx(`${rest.slice(0, cut)}…`, scale) > maxPx) cut -= 1
          lines.push(`${rest.slice(0, cut).trimEnd()}…`)
        }
        break
      }
      let cut = 0
      let widthAcc = 0
      let lastSpace = -1
      while (cut < rest.length) {
        const ch = rest[cut]
        const cw = ch.charCodeAt(0) > 255 ? 12.6 * (scale || 1) : 7.1 * (scale || 1)
        if (widthAcc + cw > maxPx && cut > 0) break
        if (ch === ' ' || ch === '/' || ch === '、' || ch === '，') lastSpace = cut
        widthAcc += cw
        cut += 1
      }
      const splitAt = lastSpace > Math.floor(cut * 0.45) ? lastSpace + 1 : cut
      lines.push(rest.slice(0, splitAt).trim())
      rest = rest.slice(splitAt).trim()
    }
    return lines
  }

  function computeDiagramLayout(spec, palette, dirOverride) {
    const pal = Array.isArray(palette) && palette.length > 0 ? palette : FALLBACK_PALETTE
    const rawNodes = Array.isArray(spec && spec.nodes) ? spec.nodes : []
    const rawEdges = Array.isArray(spec && spec.edges) ? spec.edges : []

    const nodeMap = new Map()
    const nodes = []
    const addNode = (raw, origIdx) => {
      if (!raw || typeof raw !== 'object') return
      const id = String(raw.id !== undefined ? raw.id : '').trim()
      if (!id || nodeMap.has(id)) return
      const kindRaw = typeof raw.kind === 'string' ? raw.kind.trim().toLowerCase() : 'process'
      const node = {
        id,
        label: typeof raw.label === 'string' && raw.label.trim() ? raw.label.trim() : id,
        sub: typeof raw.sub === 'string' && raw.sub.trim() ? raw.sub.trim() : '',
        group: typeof raw.group === 'string' && raw.group.trim() ? raw.group.trim() : '',
        kind: kindRaw || 'process',
        detail: typeof raw.detail === 'string' && raw.detail.trim() ? raw.detail.trim() : '',
        explicitColor: typeof raw.color === 'string' && raw.color.trim() ? raw.color.trim() : '',
        origIdx,
      }
      nodeMap.set(id, node)
      nodes.push(node)
    }

    for (let i = 0; i < rawNodes.length; i++) addNode(rawNodes[i], i)

    const edges = []
    for (let i = 0; i < rawEdges.length; i++) {
      const e = rawEdges[i]
      if (!e || typeof e !== 'object') continue
      const from = String(e.from !== undefined ? e.from : (e.source !== undefined ? e.source : '')).trim()
      const to = String(e.to !== undefined ? e.to : (e.target !== undefined ? e.target : '')).trim()
      if (!from || !to) continue
      if (!nodeMap.has(from)) addNode({ id: from, label: from }, nodes.length)
      if (!nodeMap.has(to)) addNode({ id: to, label: to }, nodes.length)
      edges.push({
        idx: edges.length,
        from,
        to,
        label: typeof e.label === 'string' && e.label.trim() ? e.label.trim() : '',
        style: e.style === 'dashed' ? 'dashed' : 'solid',
      })
    }

    if (nodes.length === 0) {
      return {
        direction: 'LR',
        nodes: [],
        edges: [],
        groups: [],
        groupColors: {},
        topoOrder: [],
        incomingMap: {},
        outgoingMap: {},
        viewBox: '0 0 320 120',
        svgW: 320,
        svgH: 120,
      }
    }

    // Group & semantic color assignment
    const groups = []
    const groupColors = {}
    for (let i = 0; i < nodes.length; i++) {
      const g = nodes[i].group
      if (g && !groups.includes(g)) {
        groupColors[g] = pal[groups.length % pal.length]
        groups.push(g)
      }
    }

    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i]
      if (n.explicitColor) {
        n.color = n.explicitColor
      } else if (n.group && groupColors[n.group]) {
        n.color = groupColors[n.group]
      } else if (n.kind === 'start') {
        n.color = pal[2 % pal.length]
      } else if (n.kind === 'end') {
        n.color = pal[4 % pal.length]
      } else if (n.kind === 'decision') {
        n.color = pal[1 % pal.length]
      } else if (n.kind === 'data' || n.kind === 'store') {
        n.color = pal[3 % pal.length]
      } else {
        n.color = pal[0]
      }

      n.labelLines = wrapDiagramText(n.label, 152, 2, 1)
      n.subLines = n.sub ? wrapDiagramText(n.sub, 156, 1, 0.85) : []
      const labelW = n.labelLines.reduce((m, ln) => Math.max(m, measureTextPx(ln, 1)), 0)
      const subW = n.subLines.reduce((m, ln) => Math.max(m, measureTextPx(ln, 0.85)), 0)
      const padW = n.kind === 'decision' ? 40 : 28
      n.w = Math.max(106, Math.min(198, Math.ceil(Math.max(labelW, subW) + padW)))
      n.h = n.labelLines.length * 17 + (n.subLines.length ? 15 : 0) + 22
    }

    // Build adjacency and detect feedback/back edges via 3-color DFS
    const outEdgesByNode = new Map(nodes.map((n) => [n.id, []]))
    const inDegRaw = new Map(nodes.map((n) => [n.id, 0]))
    for (let i = 0; i < edges.length; i++) {
      const e = edges[i]
      outEdgesByNode.get(e.from).push(e)
      if (e.from !== e.to) inDegRaw.set(e.to, (inDegRaw.get(e.to) || 0) + 1)
    }

    const dfsColor = new Map(nodes.map((n) => [n.id, 0]))
    const dfsVisit = (id) => {
      dfsColor.set(id, 1)
      const outs = outEdgesByNode.get(id) || []
      for (let i = 0; i < outs.length; i++) {
        const e = outs[i]
        if (e.from === e.to) {
          e.isSelfLoop = true
          e.isBackEdge = true
          continue
        }
        const st = dfsColor.get(e.to)
        if (st === 1) {
          e.isBackEdge = true
        } else if (st === 0) {
          e.isBackEdge = false
          dfsVisit(e.to)
        } else {
          e.isBackEdge = false
        }
      }
      dfsColor.set(id, 2)
    }

    for (let i = 0; i < nodes.length; i++) {
      if (inDegRaw.get(nodes[i].id) === 0 && dfsColor.get(nodes[i].id) === 0) dfsVisit(nodes[i].id)
    }
    for (let i = 0; i < nodes.length; i++) {
      if (dfsColor.get(nodes[i].id) === 0) dfsVisit(nodes[i].id)
    }

    // Longest-path layer assignment on guaranteed forward DAG
    const fwdInDeg = new Map(nodes.map((n) => [n.id, 0]))
    const fwdOut = new Map(nodes.map((n) => [n.id, []]))
    const fwdIn = new Map(nodes.map((n) => [n.id, []]))
    for (let i = 0; i < edges.length; i++) {
      const e = edges[i]
      if (e.isBackEdge) continue
      fwdOut.get(e.from).push(e.to)
      fwdIn.get(e.to).push(e.from)
      fwdInDeg.set(e.to, (fwdInDeg.get(e.to) || 0) + 1)
    }

    const layerOf = new Map(nodes.map((n) => [n.id, 0]))
    const queue = []
    for (let i = 0; i < nodes.length; i++) {
      if (fwdInDeg.get(nodes[i].id) === 0) queue.push(nodes[i].id)
    }
    let head = 0
    while (head < queue.length) {
      const u = queue[head++]
      const lu = layerOf.get(u) || 0
      const nexts = fwdOut.get(u) || []
      for (let i = 0; i < nexts.length; i++) {
        const v = nexts[i]
        if (lu + 1 > (layerOf.get(v) || 0)) layerOf.set(v, lu + 1)
        const rem = (fwdInDeg.get(v) || 1) - 1
        fwdInDeg.set(v, rem)
        if (rem === 0) queue.push(v)
      }
    }

    let maxLayer = 0
    for (let i = 0; i < nodes.length; i++) {
      const l = layerOf.get(nodes[i].id) || 0
      nodes[i].layer = l
      if (l > maxLayer) maxLayer = l
    }
    const layers = Array.from({ length: maxLayer + 1 }, () => [])
    for (let i = 0; i < nodes.length; i++) layers[nodes[i].layer].push(nodes[i])

    // 2-pass barycenter ordering to reduce edge crossings
    const orderIdx = new Map()
    const refreshOrder = () => {
      for (let l = 0; l < layers.length; l++) {
        for (let j = 0; j < layers[l].length; j++) orderIdx.set(layers[l][j].id, j)
      }
    }
    refreshOrder()

    const sortLayerByNeighbors = (layerIdx, neighborMap) => {
      const arr = layers[layerIdx]
      if (arr.length <= 1) return
      arr.sort((a, b) => {
        const score = (node) => {
          const nb = neighborMap.get(node.id) || []
          if (nb.length === 0) return orderIdx.get(node.id) || 0
          let sum = 0
          for (let k = 0; k < nb.length; k++) sum += orderIdx.get(nb[k]) || 0
          return sum / nb.length
        }
        const diff = score(a) - score(b)
        return Math.abs(diff) > 1e-6 ? diff : a.origIdx - b.origIdx
      })
      refreshOrder()
    }

    for (let pass = 0; pass < 2; pass++) {
      for (let l = 1; l < layers.length; l++) sortLayerByNeighbors(l, fwdIn)
      for (let l = layers.length - 2; l >= 0; l--) sortLayerByNeighbors(l, fwdOut)
    }

    // Resolve direction (explicit or adaptive)
    const rawDir = String(dirOverride || (spec && spec.direction) || '').trim().toUpperCase()
    const maxPerLayer = layers.reduce((m, arr) => Math.max(m, arr.length), 1)
    const direction = (rawDir === 'LR' || rawDir === 'RL')
      ? 'LR'
      : (rawDir === 'TD' || rawDir === 'TB')
        ? 'TD'
        : (layers.length <= 4 && maxPerLayer <= 3 ? 'LR' : 'TD')

    const hasEdgeLabels = edges.some((e) => Boolean(e.label))
    const layerGap = direction === 'LR' ? (hasEdgeLabels ? 82 : 56) : (hasEdgeLabels ? 62 : 44)
    const nodeGap = direction === 'LR' ? 24 : 26

    if (direction === 'LR') {
      const colWidths = layers.map((arr) => arr.reduce((m, n) => Math.max(m, n.w), 106))
      const colHeights = layers.map((arr) => arr.reduce((s, n) => s + n.h, 0) + Math.max(0, arr.length - 1) * nodeGap)
      const maxH = colHeights.reduce((m, v) => Math.max(m, v), 80)
      let curX = 0
      for (let l = 0; l < layers.length; l++) {
        const arr = layers[l]
        let curY = (maxH - colHeights[l]) / 2
        for (let j = 0; j < arr.length; j++) {
          const n = arr[j]
          n.x = curX + (colWidths[l] - n.w) / 2
          n.y = curY
          n.cx = n.x + n.w / 2
          n.cy = n.y + n.h / 2
          curY += n.h + nodeGap
        }
        curX += colWidths[l] + layerGap
      }
    } else {
      const rowHeights = layers.map((arr) => arr.reduce((m, n) => Math.max(m, n.h), 42))
      const rowWidths = layers.map((arr) => arr.reduce((s, n) => s + n.w, 0) + Math.max(0, arr.length - 1) * nodeGap)
      const maxW = rowWidths.reduce((m, v) => Math.max(m, v), 140)
      let curY = 0
      for (let l = 0; l < layers.length; l++) {
        const arr = layers[l]
        let curX = (maxW - rowWidths[l]) / 2
        for (let j = 0; j < arr.length; j++) {
          const n = arr[j]
          n.x = curX
          n.y = curY + (rowHeights[l] - n.h) / 2
          n.cx = n.x + n.w / 2
          n.cy = n.y + n.h / 2
          curX += n.w + nodeGap
        }
        curY += rowHeights[l] + layerGap
      }
    }

    // Track bounding box across all nodes + routed edges/labels so viewBox never clips
    let minX = Infinity
    let minY = Infinity
    let maxX = -Infinity
    let maxY = -Infinity
    const includePoint = (px, py, padX, padY) => {
      const dx = padX || 0
      const dy = padY || 0
      if (px - dx < minX) minX = px - dx
      if (px + dx > maxX) maxX = px + dx
      if (py - dy < minY) minY = py - dy
      if (py + dy > maxY) maxY = py + dy
    }
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i]
      includePoint(n.x, n.y)
      includePoint(n.x + n.w, n.y + n.h)
    }

    const overallMinX = minX
    const overallMaxX = maxX
    const overallMinY = minY
    const overallMaxY = maxY

    // Pairwise slot index so parallel / reciprocal edges never overlap
    const pairBuckets = new Map()
    for (let i = 0; i < edges.length; i++) {
      const e = edges[i]
      if (e.isSelfLoop) continue
      const key = e.from < e.to ? `${e.from}\0${e.to}` : `${e.to}\0${e.from}`
      if (!pairBuckets.has(key)) pairBuckets.set(key, [])
      pairBuckets.get(key).push(e)
    }

    let backCounter = 0
    let skipCounter = 0

    for (let i = 0; i < edges.length; i++) {
      const e = edges[i]
      const u = nodeMap.get(e.from)
      const v = nodeMap.get(e.to)
      const labelHalfW = e.label ? Math.min(82, measureTextPx(e.label, 0.85) / 2 + 10) : 0

      if (e.isSelfLoop) {
        if (direction === 'LR') {
          const sx = u.cx - 14
          const sy = u.y
          const tx = u.cx + 14
          const ty = u.y
          const topY = u.y - 40
          e.path = `M ${sx} ${sy} C ${sx - 16} ${topY}, ${tx + 16} ${topY}, ${tx} ${ty}`
          e.labelX = u.cx
          e.labelY = topY + 4
        } else {
          const sx = u.x + u.w
          const sy = u.cy - 11
          const tx = u.x + u.w
          const ty = u.cy + 11
          const rightX = u.x + u.w + 46
          e.path = `M ${sx} ${sy} C ${rightX} ${sy - 14}, ${rightX} ${ty + 14}, ${tx} ${ty}`
          e.labelX = rightX + Math.max(6, labelHalfW * 0.5)
          e.labelY = u.cy
        }
        includePoint(e.labelX, e.labelY, labelHalfW + 8, 16)
        continue
      }

      const key = e.from < e.to ? `${e.from}\0${e.to}` : `${e.to}\0${e.from}`
      const bucket = pairBuckets.get(key) || [e]
      const slotPos = bucket.indexOf(e) - (bucket.length - 1) / 2
      const pairOffset = bucket.length > 1 ? slotPos * 16 : 0

      if (e.isBackEdge || u.layer >= v.layer) {
        const tier = Math.floor(backCounter / 2)
        const side = backCounter % 2 === 0 ? -1 : 1
        backCounter += 1

        if (direction === 'LR') {
          if (side === -1) {
            const sy = u.y
            const ty = v.y
            const arcY = overallMinY - 34 - tier * 24
            e.path = `M ${u.cx} ${sy} C ${u.cx} ${arcY}, ${v.cx} ${arcY}, ${v.cx} ${ty}`
            e.labelX = (u.cx + v.cx) / 2
            e.labelY = 0.25 * ((sy + ty) / 2) + 0.75 * arcY
            includePoint(e.labelX, arcY, labelHalfW + 8, 16)
          } else {
            const sy = u.y + u.h
            const ty = v.y + v.h
            const arcY = overallMaxY + 34 + tier * 24
            e.path = `M ${u.cx} ${sy} C ${u.cx} ${arcY}, ${v.cx} ${arcY}, ${v.cx} ${ty}`
            e.labelX = (u.cx + v.cx) / 2
            e.labelY = 0.25 * ((sy + ty) / 2) + 0.75 * arcY
            includePoint(e.labelX, arcY, labelHalfW + 8, 16)
          }
        } else {
          if (side === -1) {
            const sx = u.x + u.w
            const tx = v.x + v.w
            const arcX = overallMaxX + 42 + tier * 28
            e.path = `M ${sx} ${u.cy} C ${arcX} ${u.cy}, ${arcX} ${v.cy}, ${tx} ${v.cy}`
            e.labelX = 0.25 * ((sx + tx) / 2) + 0.75 * arcX
            e.labelY = (u.cy + v.cy) / 2
            includePoint(arcX, e.labelY, labelHalfW + 10, 14)
          } else {
            const sx = u.x
            const tx = v.x
            const arcX = overallMinX - 42 - tier * 28
            e.path = `M ${sx} ${u.cy} C ${arcX} ${u.cy}, ${arcX} ${v.cy}, ${tx} ${v.cy}`
            e.labelX = 0.25 * ((sx + tx) / 2) + 0.75 * arcX
            e.labelY = (u.cy + v.cy) / 2
            includePoint(arcX, e.labelY, labelHalfW + 10, 14)
          }
        }
        continue
      }

      const layerSpan = v.layer - u.layer
      if (direction === 'LR') {
        const sx = u.x + u.w
        const sy = u.cy + pairOffset
        const tx = v.x
        const ty = v.cy + pairOffset
        if (layerSpan > 1) {
          const midY = (sy + ty) / 2
          const centerY = (overallMinY + overallMaxY) / 2
          const bulgeDir = midY <= centerY ? -1 : 1
          const tier = skipCounter++
          const ctrlY = bulgeDir < 0
            ? Math.min(sy, ty, overallMinY) - 22 - (tier % 2) * 18
            : Math.max(sy, ty, overallMaxY) + 22 + (tier % 2) * 18
          const mx = (sx + tx) / 2
          e.path = `M ${sx} ${sy} Q ${mx} ${ctrlY} ${tx} ${ty}`
          e.labelX = mx
          e.labelY = 0.25 * sy + 0.5 * ctrlY + 0.25 * ty
          includePoint(e.labelX, e.labelY, labelHalfW + 8, 14)
        } else {
          const mx = (sx + tx) / 2
          e.path = `M ${sx} ${sy} C ${mx} ${sy}, ${mx} ${ty}, ${tx} ${ty}`
          e.labelX = mx
          e.labelY = (sy + ty) / 2 + (pairOffset ? pairOffset * 0.45 : 0)
          includePoint(e.labelX, e.labelY, labelHalfW + 6, 12)
        }
      } else {
        const sx = u.cx + pairOffset
        const sy = u.y + u.h
        const tx = v.cx + pairOffset
        const ty = v.y
        if (layerSpan > 1) {
          const midX = (sx + tx) / 2
          const centerX = (overallMinX + overallMaxX) / 2
          const bulgeDir = midX >= centerX ? 1 : -1
          const tier = skipCounter++
          const ctrlX = bulgeDir > 0
            ? Math.max(sx, tx, overallMaxX) + 26 + (tier % 2) * 20
            : Math.min(sx, tx, overallMinX) - 26 - (tier % 2) * 20
          const my = (sy + ty) / 2
          e.path = `M ${sx} ${sy} Q ${ctrlX} ${my} ${tx} ${ty}`
          e.labelX = 0.25 * sx + 0.5 * ctrlX + 0.25 * tx
          e.labelY = my
          includePoint(e.labelX, e.labelY, labelHalfW + 8, 12)
        } else {
          const my = (sy + ty) / 2
          e.path = `M ${sx} ${sy} C ${sx} ${my}, ${tx} ${my}, ${tx} ${ty}`
          e.labelX = (sx + tx) / 2 + (pairOffset ? pairOffset * 0.5 : 0)
          e.labelY = my
          includePoint(e.labelX, e.labelY, labelHalfW + 6, 12)
        }
      }
    }

    const topoOrder = []
    for (let l = 0; l < layers.length; l++) {
      for (let j = 0; j < layers[l].length; j++) topoOrder.push(layers[l][j].id)
    }

    const incomingMap = {}
    const outgoingMap = {}
    for (let i = 0; i < nodes.length; i++) {
      incomingMap[nodes[i].id] = []
      outgoingMap[nodes[i].id] = []
    }
    for (let i = 0; i < edges.length; i++) {
      const e = edges[i]
      outgoingMap[e.from].push(e)
      incomingMap[e.to].push(e)
    }

    const pad = 20
    const vbX = Math.floor(minX - pad)
    const vbY = Math.floor(minY - pad)
    const svgW = Math.max(240, Math.ceil(maxX - minX + pad * 2))
    const svgH = Math.max(120, Math.ceil(maxY - minY + pad * 2))

    return {
      direction,
      nodes,
      edges,
      groups,
      groupColors,
      topoOrder,
      incomingMap,
      outgoingMap,
      viewBox: `${vbX} ${vbY} ${svgW} ${svgH}`,
      svgW,
      svgH,
    }
  }

  function DiagramWidget({ spec, theme, fullHeight }) {
    const palette = useMemo(() => seriesPalette(theme), [theme])
    const [dirOverride, setDirOverride] = useState('')
    const [selectedId, setSelectedId] = useState(null)
    const [hoverId, setHoverId] = useState(null)
    const [activeGroup, setActiveGroup] = useState('')
    const wrapRef = useRef(null)
    const containerW = useMeasuredWidth(wrapRef, 560)
    const markerPrefix = useMemo(() => `dgm-${Math.random().toString(36).slice(2, 8)}`, [])

    const layout = useMemo(
      () => computeDiagramLayout(spec, palette, dirOverride),
      [spec, palette, dirOverride],
    )

    const nodeById = useMemo(() => {
      const m = new Map()
      for (let i = 0; i < layout.nodes.length; i++) m.set(layout.nodes[i].id, layout.nodes[i])
      return m
    }, [layout.nodes])

    const focusId = hoverId || selectedId
    const connectedIds = useMemo(() => {
      if (focusId) {
        const set = new Set([focusId])
        const inc = layout.incomingMap[focusId] || []
        const out = layout.outgoingMap[focusId] || []
        for (let i = 0; i < inc.length; i++) set.add(inc[i].from)
        for (let i = 0; i < out.length; i++) set.add(out[i].to)
        return set
      }
      if (activeGroup) {
        const set = new Set()
        for (let i = 0; i < layout.nodes.length; i++) {
          if (layout.nodes[i].group === activeGroup) set.add(layout.nodes[i].id)
        }
        return set
      }
      return null
    }, [focusId, activeGroup, layout])

    if (layout.nodes.length === 0) {
      return h('div', { className: 'dsh-w-body' }, '暂无图节点')
    }

    const isDark = theme.scheme === 'dark'
    const edgeBaseColor = isDark ? 'rgba(225, 225, 220, 0.42)' : 'rgba(40, 45, 55, 0.36)'
    const edgeHighlightColor = theme.accent || '#4d6bfe'
    const markerNormalId = `${markerPrefix}-norm`
    const markerActiveId = `${markerPrefix}-act`

    // Fit nicely to container width without making text illegible
    const innerW = Math.max(240, containerW - 24)
    const maxScale = fullHeight ? 1.15 : 1.0
    const minScale = 0.72
    const naturalScale = Math.min(maxScale, Math.max(minScale, innerW / layout.svgW))
    const renderW = Math.round(layout.svgW * naturalScale)
    const renderH = Math.round(layout.svgH * naturalScale)

    const inspectedNode = focusId ? nodeById.get(focusId) : null
    const topoIdx = selectedId ? layout.topoOrder.indexOf(selectedId) : -1
    const stepSelect = (delta) => {
      if (layout.topoOrder.length === 0) return
      const nextIdx = topoIdx < 0
        ? (delta > 0 ? 0 : layout.topoOrder.length - 1)
        : (topoIdx + delta + layout.topoOrder.length) % layout.topoOrder.length
      setActiveGroup('')
      setSelectedId(layout.topoOrder[nextIdx])
    }

    const renderNodeShape = (n, isFocused, isDimmed) => {
      const fillTint = hexOrColorAlpha(n.color, isFocused ? (isDark ? 0.24 : 0.17) : (isDark ? 0.13 : 0.09))
      const strokeColor = isFocused ? n.color : hexOrColorAlpha(n.color, isDark ? 0.72 : 0.65)
      const strokeW = isFocused ? 2.2 : 1.4
      if (n.kind === 'decision') {
        const cut = Math.min(16, n.h * 0.36)
        const d = `M ${n.x + cut} ${n.y} L ${n.x + n.w - cut} ${n.y} L ${n.x + n.w} ${n.cy} L ${n.x + n.w - cut} ${n.y + n.h} L ${n.x + cut} ${n.y + n.h} L ${n.x} ${n.cy} Z`
        return [
          h('path', { key: 'bg', d, fill: theme.surface }),
          h('path', { key: 'tint', d, fill: fillTint, stroke: strokeColor, strokeWidth: strokeW }),
        ]
      }
      const rx = (n.kind === 'start' || n.kind === 'end') ? Math.round(n.h / 2) : 10
      const shapes = [
        h('rect', {
          key: 'bg',
          x: n.x,
          y: n.y,
          width: n.w,
          height: n.h,
          rx,
          ry: rx,
          fill: theme.surface,
        }),
        h('rect', {
          key: 'tint',
          x: n.x,
          y: n.y,
          width: n.w,
          height: n.h,
          rx,
          ry: rx,
          fill: fillTint,
          stroke: strokeColor,
          strokeWidth: strokeW,
          strokeDasharray: (n.kind === 'data' || n.kind === 'store') ? '5 3' : undefined,
        }),
      ]
      if (n.kind !== 'start' && n.kind !== 'end' && !isDimmed) {
        shapes.push(h('rect', {
          key: 'bar',
          x: n.x + 1,
          y: n.y + 8,
          width: 3.5,
          height: Math.max(8, n.h - 16),
          rx: 2,
          fill: n.color,
        }))
      }
      return shapes
    }

    return h('div', { className: 'dsh-w-body', ref: wrapRef },
      h('div', { className: 'dsh-w-diagram-bar' },
        h('div', { className: 'dsh-w-diagram-groups' },
          layout.groups.length > 1
            ? layout.groups.map((g) => h('button', {
              key: g,
              type: 'button',
              className: 'dsh-w-legend-btn',
              'data-active': activeGroup === g ? 'true' : 'false',
              onClick: () => {
                setSelectedId(null)
                setActiveGroup((prev) => (prev === g ? '' : g))
              },
            },
              h('span', { className: 'dsh-w-legend-swatch', style: { backgroundColor: layout.groupColors[g] } }),
              g,
            ))
            : h('span', { className: 'dsh-w-diagram-hint' },
              `${layout.nodes.length} 节点 · ${layout.edges.length} 连线 · 点击节点查看关联`,
            ),
        ),
        h('div', { className: 'dsh-w-diagram-tools' },
          layout.nodes.length >= 2 ? h('button', {
            type: 'button',
            className: 'dsh-widget-btn',
            onClick: () => stepSelect(-1),
            title: '高亮上一节点',
          }, '←') : null,
          layout.nodes.length >= 2 ? h('button', {
            type: 'button',
            className: 'dsh-widget-btn',
            onClick: () => stepSelect(1),
            title: '按拓扑顺序步进高亮',
          }, selectedId ? `${topoIdx + 1}/${layout.nodes.length} →` : '步进 →') : null,
          h('button', {
            type: 'button',
            className: 'dsh-widget-btn',
            onClick: () => setDirOverride(layout.direction === 'LR' ? 'TD' : 'LR'),
            title: '切换横向 / 纵向布局',
          }, layout.direction === 'LR' ? '纵向' : '横向'),
        ),
      ),
      h('div', {
        className: 'dsh-w-diagram-stage',
        onClick: (e) => {
          if (e.target === e.currentTarget || e.target.tagName === 'svg') {
            setSelectedId(null)
            setActiveGroup('')
          }
        },
      },
        h('svg', {
          className: 'dsh-w-diagram-svg',
          viewBox: layout.viewBox,
          width: renderW,
          height: renderH,
          role: 'img',
          'aria-label': spec.title || '流程图',
        },
          h('defs', null,
            h('marker', {
              id: markerNormalId,
              viewBox: '0 0 10 10',
              refX: 8.5,
              refY: 5,
              markerWidth: 6.5,
              markerHeight: 6.5,
              orient: 'auto-start-reverse',
            }, h('path', { d: 'M 0 1.2 L 9.2 5 L 0 8.8 z', fill: edgeBaseColor })),
            h('marker', {
              id: markerActiveId,
              viewBox: '0 0 10 10',
              refX: 8.5,
              refY: 5,
              markerWidth: 7,
              markerHeight: 7,
              orient: 'auto-start-reverse',
            }, h('path', { d: 'M 0 1.2 L 9.2 5 L 0 8.8 z', fill: edgeHighlightColor })),
          ),
          // Edges layer
          layout.edges.map((e) => {
            const isHighlighted = focusId
              ? (e.from === focusId || e.to === focusId)
              : (connectedIds ? (connectedIds.has(e.from) && connectedIds.has(e.to)) : false)
            const isDimmed = Boolean(connectedIds && !isHighlighted)
            const strokeColor = isHighlighted ? edgeHighlightColor : edgeBaseColor
            const labelW = e.label ? Math.min(168, Math.ceil(measureTextPx(e.label, 0.85) + 14)) : 0
            return h('g', {
              key: `e-${e.idx}`,
              style: { opacity: isDimmed ? 0.2 : 1, transition: 'opacity 140ms ease' },
            },
              h('path', {
                d: e.path,
                fill: 'none',
                stroke: strokeColor,
                strokeWidth: isHighlighted ? 2.2 : 1.5,
                strokeDasharray: e.style === 'dashed' ? '5 4' : undefined,
                strokeLinecap: 'round',
                markerEnd: `url(#${isHighlighted ? markerActiveId : markerNormalId})`,
              }),
              e.label ? h('g', { pointerEvents: 'none' },
                h('rect', {
                  x: e.labelX - labelW / 2,
                  y: e.labelY - 10,
                  width: labelW,
                  height: 20,
                  rx: 6,
                  fill: theme.bg,
                  stroke: isHighlighted ? hexOrColorAlpha(edgeHighlightColor, 0.55) : (isDark ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.12)'),
                  strokeWidth: 1,
                }),
                h('text', {
                  x: e.labelX,
                  y: e.labelY + 0.5,
                  textAnchor: 'middle',
                  dominantBaseline: 'central',
                  fill: isHighlighted ? theme.text : theme.muted,
                  fontSize: 11,
                  fontFamily: theme.font,
                  fontWeight: isHighlighted ? 600 : 500,
                }, e.label),
              ) : null,
            )
          }),
          // Nodes layer
          layout.nodes.map((n) => {
            const isFocused = focusId === n.id
            const isDimmed = Boolean(connectedIds && !connectedIds.has(n.id))
            const lineCount = n.labelLines.length
            const totalTextH = lineCount * 17 + (n.subLines.length ? 15 : 0)
            const firstLineY = n.cy - totalTextH / 2 + 9
            return h('g', {
              key: `n-${n.id}`,
              className: 'dsh-w-diagram-node',
              style: { opacity: isDimmed ? 0.26 : 1 },
              onMouseEnter: () => setHoverId(n.id),
              onMouseLeave: () => setHoverId((cur) => (cur === n.id ? null : cur)),
              onClick: (ev) => {
                ev.stopPropagation()
                setActiveGroup('')
                setSelectedId((prev) => (prev === n.id ? null : n.id))
              },
            },
              isFocused ? (
                n.kind === 'decision'
                  ? h('path', {
                    d: (() => {
                      const cut = Math.min(16, n.h * 0.36)
                      return `M ${n.x + cut - 2} ${n.y - 3} L ${n.x + n.w - cut + 2} ${n.y - 3} L ${n.x + n.w + 4} ${n.cy} L ${n.x + n.w - cut + 2} ${n.y + n.h + 3} L ${n.x + cut - 2} ${n.y + n.h + 3} L ${n.x - 4} ${n.cy} Z`
                    })(),
                    fill: 'none',
                    stroke: hexOrColorAlpha(n.color, 0.42),
                    strokeWidth: 2,
                  })
                  : h('rect', {
                    x: n.x - 3,
                    y: n.y - 3,
                    width: n.w + 6,
                    height: n.h + 6,
                    rx: (n.kind === 'start' || n.kind === 'end') ? Math.round((n.h + 6) / 2) : 13,
                    fill: 'none',
                    stroke: hexOrColorAlpha(n.color, 0.42),
                    strokeWidth: 2,
                  })
              ) : null,
              renderNodeShape(n, isFocused, isDimmed),
              n.labelLines.map((ln, idx) => h('text', {
                key: `l-${idx}`,
                x: n.cx,
                y: firstLineY + idx * 17,
                textAnchor: 'middle',
                dominantBaseline: 'central',
                fill: theme.text,
                fontSize: 12.5,
                fontWeight: 600,
                fontFamily: theme.font,
                pointerEvents: 'none',
              }, ln)),
              n.subLines.length > 0 ? h('text', {
                x: n.cx,
                y: firstLineY + lineCount * 17,
                textAnchor: 'middle',
                dominantBaseline: 'central',
                fill: theme.muted,
                fontSize: 10.5,
                fontFamily: theme.font,
                pointerEvents: 'none',
              }, n.subLines[0]) : null,
            )
          }),
        ),
      ),
      inspectedNode ? h('div', { className: 'dsh-w-diagram-inspector' },
        h('div', { className: 'dsh-w-diagram-inspector-head' },
          h('span', { className: 'dsh-w-legend-swatch', style: { backgroundColor: inspectedNode.color } }),
          h('strong', null, inspectedNode.label),
          inspectedNode.sub ? h('span', { className: 'dsh-w-diagram-sub' }, inspectedNode.sub) : null,
          inspectedNode.group ? h('span', { className: 'dsh-widget-badge' }, inspectedNode.group) : null,
          h('span', { className: 'dsh-widget-badge' }, DIAGRAM_KIND_LABELS[inspectedNode.kind] || inspectedNode.kind),
        ),
        inspectedNode.detail ? h('div', { className: 'dsh-w-diagram-detail' }, inspectedNode.detail) : null,
        ((layout.incomingMap[inspectedNode.id] || []).length > 0 || (layout.outgoingMap[inspectedNode.id] || []).length > 0)
          ? h('div', { className: 'dsh-w-diagram-links' },
            (layout.incomingMap[inspectedNode.id] || []).map((e) => {
              const src = nodeById.get(e.from)
              if (!src) return null
              return h('button', {
                key: `in-${e.idx}`,
                type: 'button',
                className: 'dsh-w-diagram-link-pill',
                onClick: () => setSelectedId(src.id),
              }, `← ${src.label}${e.label ? ` (${e.label})` : ''}`)
            }),
            (layout.outgoingMap[inspectedNode.id] || []).map((e) => {
              const dst = nodeById.get(e.to)
              if (!dst) return null
              return h('button', {
                key: `out-${e.idx}`,
                type: 'button',
                className: 'dsh-w-diagram-link-pill',
                'data-dir': 'out',
                onClick: () => setSelectedId(dst.id),
              }, `→ ${dst.label}${e.label ? ` (${e.label})` : ''}`)
            }),
          )
          : null,
      ) : null,
    )
  }

  function renderDeclarativeBody(spec, theme, resetKey, fullHeight) {
    if (!spec || typeof spec !== 'object') return null
    const props = { key: resetKey, spec, theme, fullHeight }
    switch (spec.type) {
      case 'plot': return h(PlotWidget, props)
      case 'polar': return h(PolarWidget, props)
      case 'chart': return h(ChartWidget, props)
      case 'calculator': return h(CalculatorWidget, props)
      case 'quiz': return h(QuizWidget, props)
      case 'flashcards': return h(FlashcardsWidget, props)
      case 'timeline': return h(TimelineWidget, props)
      case 'compare': return h(CompareWidget, props)
      case 'diagram': return h(DiagramWidget, props)
      default: return null
    }
  }

  return { renderDeclarativeBody, SUPPORTED_WIDGET_TYPES, niceScale, niceTicksInRange, computeDiagramLayout }
}

    const { renderDeclarativeBody, niceScale, niceTicksInRange, computeDiagramLayout } = createDeclarativeWidgets(React, {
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
      diagram: '流程 / 关系图',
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
        const chartTypeKey = typeKey === 'chart' ? extractStreamingField(code, 'chartType') : ''
        const badge = chartTypeKey === 'stem' ? '频谱 / 离散图' : (TYPE_BADGES[typeKey] || 'Widget')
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
      const isStemChart = spec.type === 'chart' && spec.chartType === 'stem'
      const isStemPlot = spec.type === 'plot'
        && Array.isArray(spec.series) && spec.series.length > 0
        && spec.series.every((s) => s && s.style === 'stem')
      const badge = (isStemChart || isStemPlot)
        ? '频谱 / 离散图'
        : (TYPE_BADGES[spec.type] || 'Widget')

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
     * Chat-Mode-exclusive composer toggle chip (hidden in non-chat presets)
     * ---------------------------------------------------------------------- */
    function WidgetChipIcon({ size }) {
      const s = size || 13
      return h('svg', {
        width: s,
        height: s,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.9,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': 'true',
      },
        h('rect', { x: 3, y: 3, width: 7, height: 7, rx: 1.5 }),
        h('rect', { x: 14, y: 3, width: 7, height: 7, rx: 1.5 }),
        h('rect', { x: 3, y: 14, width: 7, height: 7, rx: 1.5 }),
        h('path', { d: 'M14 17.5h7M17.5 14v7' }),
      )
    }

    function ComposerWidgetChip({ sessionId, useProjection, useSessions, toggleSessionWidgets }) {
      const presetFromProjection = typeof useProjection === 'function' ? useProjection('agentPreset') : undefined
      const presetFromSummary = typeof useSessions === 'function'
        ? useSessions((state) => {
          const row = state && state.byId && state.byId[sessionId]
          const val = row && row.projectionValues && row.projectionValues.agentPreset
          return typeof val === 'string' ? val : undefined
        })
        : undefined
      const activePreset = typeof presetFromProjection === 'string'
        ? presetFromProjection
        : presetFromSummary

      const widgetProj = typeof useProjection === 'function' ? useProjection(WIDGET_PROJECTION_KEY) : undefined
      const enabled = widgetProj && typeof widgetProj.enabled === 'boolean' ? widgetProj.enabled : true

      const [busy, setBusy] = useState(false)
      const [errorTip, setErrorTip] = useState('')

      // Strictly exclusive to Chat Mode: render nothing in Standard/PTC/Minimal/etc.
      if (activePreset !== CHAT_PRESET_ID) return null

      const onClick = () => {
        if (busy) return
        setBusy(true)
        setErrorTip('')
        Promise.resolve(toggleSessionWidgets(enabled))
          .then((err) => {
            if (typeof err === 'string' && err) setErrorTip(err)
          })
          .catch((err) => {
            setErrorTip(err && err.message ? err.message : '切换小组件失败')
          })
          .finally(() => {
            setBusy(false)
          })
      }

      const tip = errorTip || (enabled
        ? '聊天模式交互小组件已开启（点击可在当前会话暂时关闭）'
        : '当前聊天会话已关闭交互小组件（点击重新开启）')

      return h('button', {
        type: 'button',
        className: 'dsh-widget-composer-chip',
        'data-active': enabled ? 'true' : 'false',
        'aria-pressed': enabled ? 'true' : 'false',
        title: tip,
        disabled: busy,
        onClick,
      },
        h(WidgetChipIcon, { size: 13 }),
        h('span', null, enabled ? '小组件' : '小组件已关'),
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

      // Inline Markdown fences stay mounted globally so historical widgets always render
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

      // Chat-Mode-only composer toggle chip
      const mountChatWidgetChip = (modeCtx) => {
        const execWidgetToggle = async (sessionId, targetEnabled) => {
          const cmd = targetEnabled ? '/widget on' : '/widget off'
          const res = await modeCtx.remote.commands.execute(sessionId, cmd, [])
          if (!res || !res.ok) {
            return res && res.error ? `${res.error.message} (${res.error.code})` : 'Failed to toggle widgets'
          }
          return null
        }

        modeCtx.slots.inject('conversation.input.left', () =>
          modeCtx.slots.register({
            name: 'conversation.input.left',
            id: `${PKG}/composer/chat-widgets`,
            inject: (sessionId) => ({
              toggleSessionWidgets: (currentEnabled) => execWidgetToggle(sessionId, !currentEnabled),
            }),
          }, ComposerWidgetChip)
        )
      }

      if (typeof ctx.inject === 'function') {
        ctx.inject(['remote', 'remote.commands'], mountChatWidgetChip)
      } else if (ctx.remote && ctx.remote.commands) {
        mountChatWidgetChip(ctx)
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
    exports.ComposerWidgetChip = ComposerWidgetChip
    exports.legacyWidgetTurnDefinition = legacyWidgetTurnDefinition
    exports.LegacyTurnTail = LegacyTurnTail
    exports.ensureOpaqueColor = ensureOpaqueColor
    exports.compileMathExpression = compileMathExpression
    exports.evaluateMathExpression = evaluateMathExpression
    exports.buildSandboxDocument = buildSandboxDocument
    exports.SUPPORTED_WIDGET_TYPES = SUPPORTED_WIDGET_TYPES
    exports.niceScale = niceScale
    exports.niceTicksInRange = niceTicksInRange
    exports.computeDiagramLayout = computeDiagramLayout
    return module.exports
  },
})
