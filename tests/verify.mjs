import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import vm from 'node:vm'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const hostMod = await import(pathToFileURL(join(root, 'lib/index.js')).href)
const validateMod = await import(pathToFileURL(join(root, 'src/host/validate.js')).href)
const bridgeMod = await import(pathToFileURL(join(root, 'src/bridge/iframe-doc.js')).href)

const results = []
async function test(label, fn) {
  try {
    await fn()
    results.push({ label, ok: true })
    console.log(`PASS  ${label}`)
  } catch (err) {
    results.push({ label, ok: false, err })
    console.error(`FAIL  ${label}`)
    console.error(err)
  }
}

// DSH enforced JSON Schema subset (from @deepseek-ai/dsh-tools/src/json-schema.ts)
const ALLOWED_SCHEMA_KEYS = new Set([
  'type', 'oneOf', 'properties', 'required', 'additionalProperties', 'items', 'enum', 'const',
  'description', 'title', 'default', 'examples',
])
const ALLOWED_TYPES = new Set(['object', 'array', 'string', 'number', 'integer', 'boolean', 'null'])

function assertDshJsonSchema(node, path = '$') {
  assert.equal(typeof node, 'object', `${path}: schema must be object`)
  assert.notEqual(node, null, `${path}: schema must not be null`)
  for (const key of Object.keys(node)) {
    assert.ok(ALLOWED_SCHEMA_KEYS.has(key), `${path}: unsupported DSH JSON Schema keyword "${key}"`)
  }
  if (node.type !== undefined) {
    assert.ok(ALLOWED_TYPES.has(node.type), `${path}: unsupported type "${node.type}"`)
  }
  if (node.properties) {
    assert.equal(node.type, 'object', `${path}: properties requires type object`)
    for (const [prop, sub] of Object.entries(node.properties)) {
      assertDshJsonSchema(sub, `${path}.properties.${prop}`)
    }
  }
  if (node.required) {
    assert.ok(Array.isArray(node.required), `${path}: required must be array`)
    for (const reqKey of node.required) {
      assert.ok(node.properties && reqKey in node.properties, `${path}: required "${reqKey}" missing from properties`)
    }
  }
  if (node.items) {
    assert.equal(node.type, 'array', `${path}: items requires type array`)
    assertDshJsonSchema(node.items, `${path}.items`)
  }
}

await test('package.json and cordis.patch.yml declare valid DSH bundle metadata', () => {
  const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
  assert.equal(pkg.name, 'dsh-interactive-widget')
  assert.equal(pkg.main, 'lib/index.js')
  assert.equal(pkg.exports['./client'], './lib/client.js')
  assert.equal(pkg.dsh?.client?.platform, 'web')
  assert.equal(pkg.dsh?.client?.immediately, true)
  assert.equal(pkg.dsh?.bundle?.patch, './cordis.patch.yml')

  const patch = readFileSync(join(root, 'cordis.patch.yml'), 'utf8')
  assert.match(patch, /name:\s*dsh-interactive-widget/)
})

await test('Host plugin exports Cordis contract and registers render_widget', () => {
  assert.equal(hostMod.name, 'dsh-interactive-widget')
  assert.deepEqual(hostMod.inject, ['tools'])
  assert.equal(typeof hostMod.apply, 'function')

  const registered = []
  const fakeCtx = {
    tools: {
      register(def) {
        registered.push(def)
        return () => {}
      },
    },
  }
  hostMod.apply(fakeCtx)
  assert.equal(registered.length, 1)
  const tool = registered[0]
  assert.equal(tool.name, 'render_widget')
  assertDshJsonSchema(tool.parameters, 'parameters')
  assertDshJsonSchema(tool.output.schema, 'output.schema')
  assert.equal(tool.isConcurrencySafe(), true)
})

await test('Host execute returns compact summary to model and full HTML only in presentationMeta', async () => {
  const tool = hostMod.createRenderWidgetTool()
  const sampleHtml = '<div id="app"><input type="range" min="1" max="10"><script>console.log(1)</script></div>'
  const args = {
    title: 'Ohm Law Demo',
    html: sampleHtml,
    summary: 'Interactive slider for V = I * R.',
    height: 280,
  }
  const value = await tool.execute(args, { signal: new AbortController().signal })
  assert.equal(value.rendered, true)
  assert.equal(value.title, 'Ohm Law Demo')
  assert.equal(value.height, 280)
  assert.equal(value.htmlBytes, Buffer.byteLength(sampleHtml, 'utf8'))

  const renderedBlocks = tool.output.render(args, value)
  assert.equal(renderedBlocks.length, 1)
  assert.equal(renderedBlocks[0].type, 'text')
  assert.ok(renderedBlocks[0].text.includes('Ohm Law Demo'))
  assert.ok(renderedBlocks[0].text.includes('Interactive slider for V = I * R.'))
  assert.ok(!renderedBlocks[0].text.includes('<script>'), 'model-facing render must not echo raw HTML')

  const meta = tool.output.presentationMeta(args, value)
  assert.equal(meta.version, 1)
  assert.equal(meta.html, sampleHtml)
  assert.equal(meta.title, 'Ohm Law Demo')
  assert.equal(meta.height, 280)
})

await test('Host validation rejects invalid inputs and oversized HTML', async () => {
  const tool = hostMod.createRenderWidgetTool()
  await assert.rejects(() => tool.execute({ title: '', html: '<p>x</p>', summary: 's' }), /title/)
  await assert.rejects(() => tool.execute({ title: 't', html: '   ', summary: 's' }), /html/)
  await assert.rejects(() => tool.execute({ title: 't', html: '<p>x</p>', summary: '' }), /summary/)
  await assert.rejects(() => tool.execute({ title: 't', html: '<p>x</p>', summary: 's', extra: 1 }), /unexpected property/)
  await assert.rejects(() => tool.execute({ title: 't', html: '<p>x</p>', summary: 's', height: -10 }), /height/)

  const huge = 'a'.repeat(validateMod.MAX_HTML_BYTES + 1)
  await assert.rejects(() => tool.execute({ title: 't', html: huge, summary: 's' }), /limit/)

  // Height clamping
  const clamped = await tool.execute({ title: 't', html: '<p>x</p>', summary: 's', height: 99999 })
  assert.equal(clamped.height, validateMod.MAX_WIDGET_HEIGHT)
})

await test('Bridge builds CSP-protected documents for both fragments and full HTML docs', () => {
  const fragDoc = bridgeMod.buildSandboxDocument('<p>Hello</p>', {
    channel: validateMod.MESSAGE_CHANNEL,
    token: 'tok-1',
    minHeight: 80,
    maxHeight: 1600,
    theme: { scheme: 'dark', bg: '#111111', accent: '#cc7d5e' },
  })
  assert.ok(fragDoc.startsWith('<!DOCTYPE html>'))
  assert.ok(fragDoc.includes('Content-Security-Policy'))
  assert.ok(fragDoc.includes("connect-src 'none'"))
  assert.ok(fragDoc.includes('data-theme="dark"'))
  assert.ok(fragDoc.includes('--widget-accent: #cc7d5e;'))
  assert.ok(fragDoc.includes('<p>Hello</p>'))
  assert.ok(fragDoc.includes('ResizeObserver'))

  const fullDoc = bridgeMod.buildSandboxDocument(
    '<!DOCTYPE html><html><head><title>X</title></head><body><canvas id="c"></canvas></body></html>',
    {
      channel: validateMod.MESSAGE_CHANNEL,
      token: 'tok-2',
      minHeight: 80,
      maxHeight: 1600,
    },
  )
  assert.equal((fullDoc.match(/<html/gi) ?? []).length, 1, 'must not double-wrap full HTML documents')
  assert.ok(fullDoc.includes('Content-Security-Policy'))
  assert.ok(fullDoc.includes('<canvas id="c"></canvas>'))
  assert.ok(fullDoc.includes('data-dsh-widget-bridge="true"'))
})

await test('Client bundle registers turn collector, turnTail widget renderer, compact toolview row, and cleans up', () => {
  const bundleCode = readFileSync(join(root, 'lib/client.js'), 'utf8')

  let registeredModule = null
  const appendedNodes = []
  const fakeStyleParent = {
    appendChild(node) {
      appendedNodes.push(node)
      node.remove = () => {
        const idx = appendedNodes.indexOf(node)
        if (idx >= 0) appendedNodes.splice(idx, 1)
      }
    },
  }

  // Minimal React mock capturing element trees
  const fakeReact = {
    Fragment: Symbol('Fragment'),
    createElement(type, props, ...children) {
      return { type, props: props || {}, children }
    },
    useState(init) {
      const val = typeof init === 'function' ? init() : init
      return [val, () => {}]
    },
    useEffect() {},
    useMemo(fn) { return fn() },
    useCallback(fn) { return fn },
    useRef(init) { return { current: init } },
  }

  const sandbox = {
    window: {
      __ModuleLoader__: {
        load(entry) {
          registeredModule = entry
        },
      },
      addEventListener() {},
      removeEventListener() {},
    },
    document: {
      head: fakeStyleParent,
      body: {
        hasAttribute: () => true,
      },
      documentElement: {
        getAttribute: () => 'dark',
      },
      createElement(tag) {
        return { tagName: tag, dataset: {}, textContent: '', remove() {} }
      },
    },
    getComputedStyle() {
      return {
        colorScheme: 'dark',
        getPropertyValue(prop) {
          if (prop === '--dsw-alias-bg-base') return 'rgba(45, 45, 43, 0.66)'
          if (prop === '--dsw-alias-bg-layer-2') return 'transparent'
          if (prop === '--dsw-alias-brand-primary') return '#cc7d5e'
          return ''
        },
      }
    },
    console,
    Math,
    Date,
    JSON,
    Object,
    Array,
    String,
    Number,
    Boolean,
    Symbol,
    RegExp,
    Error,
    Map,
    parseInt,
    parseFloat,
    setTimeout,
  }

  vm.runInNewContext(bundleCode, sandbox, { filename: 'lib/client.js' })
  assert.ok(registeredModule, 'client bundle must call window.__ModuleLoader__.load')
  assert.equal(registeredModule.id, 'dsh-interactive-widget')

  const modExports = registeredModule.factory((id) => {
    if (id === 'react') return fakeReact
    throw new Error(`Unexpected client require: ${id}`)
  })

  assert.deepEqual(Array.from(modExports.inject), ['slots', 'uiConversation'])
  assert.equal(typeof modExports.apply, 'function')

  // Verify opaque background guard against translucent glass/wallpaper values
  assert.equal(modExports.ensureOpaqueColor('rgba(45, 45, 43, 0.66)', '#232321'), 'rgb(45, 45, 43)')
  assert.equal(modExports.ensureOpaqueColor('transparent', '#232321'), '#232321')
  assert.equal(modExports.ensureOpaqueColor('rgba(0, 0, 0, 0)', '#232321'), '#232321')
  assert.equal(modExports.ensureOpaqueColor('#2d2d2b88', '#232321'), '#2d2d2b')
  assert.equal(modExports.ensureOpaqueColor('#2d2d2b', '#232321'), '#2d2d2b')

  const cleanups = []
  const slotRegs = []
  const registeredDefs = []
  let eventCollectorDisposed = false
  const fakeCtx = {
    effect(fn) {
      const dispose = fn()
      if (typeof dispose === 'function') cleanups.push(dispose)
    },
    uiConversation: {
      events: {
        register(def) {
          registeredDefs.push(def)
          return () => { eventCollectorDisposed = true }
        },
      },
    },
    slots: {
      inject(_slotName, factory) {
        factory()
      },
      register(spec, component) {
        slotRegs.push({ spec, component })
      },
    },
  }

  modExports.apply(fakeCtx)
  assert.equal(appendedNodes.length, 1)
  assert.equal(appendedNodes[0].dataset.plugin, 'dsh-interactive-widget')
  assert.equal(registeredDefs.length, 1)
  assert.equal(slotRegs.length, 2)

  const turnTailReg = slotRegs.find((r) => r.spec.name === 'conversation.chat.turnTail')
  const toolViewReg = slotRegs.find((r) => r.spec.name === 'tool.call.toolview')
  assert.ok(turnTailReg, 'must register conversation.chat.turnTail slot')
  assert.equal(turnTailReg.spec.id, 'dsh-interactive-widget')
  assert.ok(toolViewReg, 'must register tool.call.toolview slot')
  assert.equal(toolViewReg.spec.key, 'render_widget')

  // Simulate DSH conversation event lifecycle for one Turn
  const def = registeredDefs[0]
  const turnStart = { type: 'turn/start', data: { turn: 3 } }
  assert.deepEqual(Array.from(Object.values(def.match(turnStart))), ['3', 'start'])
  let state = def.start({}, { event: turnStart })

  // A failed widget call should be ignored
  const errResult = {
    type: 'tool/result',
    surfaceOp: 'append',
    data: {
      turn: 3,
      message: { isError: true, source: { callId: 'call_bad' } },
      meta: { version: 1, title: 'Bad', html: '<p>bad</p>', summary: 'bad', height: 200 },
    },
  }
  state = def.update({ state }, { event: errResult })
  assert.equal(state.widgets.length, 0)

  // A successful render_widget result publishes to turn.data
  const okResult = {
    type: 'tool/result',
    surfaceOp: 'append',
    data: {
      turn: 3,
      message: { isError: false, source: { callId: 'call_123' } },
      meta: {
        version: 1,
        title: 'Signal Demo',
        summary: 'Adjust frequency',
        html: '<canvas id="wave"></canvas>',
        height: 300,
      },
    },
  }
  assert.equal(def.match(okResult).role, 'update')
  state = def.update({ state }, { event: okResult })
  const locData = def.buildLocationData({ state }, 'turn', undefined)
  assert.equal(locData.kind, 'turn')
  assert.equal(locData.turn, 3)
  assert.equal(locData.key, 'interactiveWidgets')
  assert.equal(locData.value.widgets.length, 1)

  // Recursively expand function components in mock tree
  function findNodes(node, predicate, out = []) {
    if (!node || typeof node !== 'object') return out
    if (Array.isArray(node)) {
      for (const item of node) findNodes(item, predicate, out)
      return out
    }
    if (typeof node.type === 'function') {
      return findNodes(node.type(node.props), predicate, out)
    }
    if (predicate(node)) out.push(node)
    if (node.children) findNodes(node.children, predicate, out)
    return out
  }

  // Turn with no widgets renders null
  const WidgetTurnTail = turnTailReg.component
  const emptyTail = WidgetTurnTail({ turn: { data: { get: () => undefined } } })
  assert.equal(emptyTail, null)

  // Turn with widget renders full sandboxed iframe in turnTail (outside thinking drawer)
  const tailTree = WidgetTurnTail({
    turn: {
      data: {
        get: (key) => (key === 'interactiveWidgets' ? locData.value : undefined),
      },
    },
  })
  const iframes = findNodes(tailTree, (n) => n.type === 'iframe')
  assert.equal(iframes.length, 1, 'turnTail must render exactly one sandbox iframe')
  assert.equal(iframes[0].props.sandbox, 'allow-scripts', 'iframe sandbox MUST ONLY allow-scripts')
  assert.ok(!iframes[0].props.sandbox.includes('allow-same-origin'), 'allow-same-origin is forbidden')
  assert.equal(iframes[0].props.referrerPolicy, 'no-referrer')
  assert.equal(iframes[0].props.style.backgroundColor, 'rgb(45, 45, 43)', 'translucent theme bg must be upgraded to opaque rgb')
  assert.ok(iframes[0].props.srcDoc.includes('<canvas id="wave"></canvas>'))
  assert.ok(iframes[0].props.srcDoc.includes("connect-src 'none'"))

  // Process-trace toolview row renders compact status WITHOUT mounting an iframe
  const WidgetToolView = toolViewReg.component
  const settledRow = WidgetToolView({
    phase: 'result',
    callId: 'call_123',
    toolName: 'render_widget',
    block: {
      kind: 'tool-result',
      callId: 'call_123',
      name: 'render_widget',
      isError: false,
      content: [{ type: 'text', text: '[Widget Rendered] Signal Demo' }],
      meta: okResult.data.meta,
    },
  })
  assert.equal(findNodes(settledRow, (n) => n.type === 'iframe').length, 0, 'toolview trace row must not mount an iframe')

  const preparingTree = WidgetToolView({
    phase: 'preparing',
    callId: 'call_124',
    toolName: 'render_widget',
    block: {
      phase: 'preparing',
      callId: 'call_124',
      name: 'render_widget',
      argsRaw: '{"title":"FM 调制演示","html":"<div>',
    },
  })
  assert.ok(JSON.stringify(preparingTree).includes('FM 调制演示'), 'preparing state should surface streamed title')

  const errTree = WidgetToolView({
    phase: 'result',
    callId: 'call_125',
    toolName: 'render_widget',
    block: {
      kind: 'tool-result',
      callId: 'call_125',
      name: 'render_widget',
      isError: true,
      content: [{ type: 'text', text: 'render_widget "html" exceeds limit' }],
    },
  })
  assert.equal(findNodes(errTree, (n) => n.type === 'iframe').length, 0, 'error state must not render iframe')

  // Dispose removes injected stylesheet and turn collector
  for (const dispose of cleanups) dispose()
  assert.equal(appendedNodes.length, 0, 'stylesheet must be removed on plugin unmount')
  assert.equal(eventCollectorDisposed, true, 'turn collector must be disposed on unmount')
})

await test('Bridge escapes script-closing sequences in config/theme safely', () => {
  const doc = bridgeMod.buildSandboxDocument('<div>ok</div>', {
    channel: validateMod.MESSAGE_CHANNEL,
    token: '</script><script>alert(1)</script>',
    minHeight: 80,
    maxHeight: 1600,
    theme: { scheme: 'light', font: '</script>' },
  })
  const scriptBlockMatch = /<script data-dsh-widget-bridge="true">([\s\S]*?)<\/script>/.exec(doc)
  assert.ok(scriptBlockMatch, 'bridge script tag must exist')
  assert.ok(!scriptBlockMatch[1].includes('alert(1)') || scriptBlockMatch[1].includes('\\u003c/script\\u003e'), 'closing script tags must be escaped inside JSON config')
  assert.ok(!scriptBlockMatch[1].includes('</script>'), 'raw </script> must not appear inside bridge script')
})

const failed = results.filter((r) => !r.ok)
console.log(`\nSummary: ${results.length - failed.length}/${results.length} passed`)
if (failed.length > 0) process.exit(1)
