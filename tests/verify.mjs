import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import vm from 'node:vm'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const hostMod = await import(pathToFileURL(join(root, 'lib/index.js')).href)
const mathMod = await import(pathToFileURL(join(root, 'src/engine/math-expr.js')).href)
const bridgeMod = await import(pathToFileURL(join(root, 'src/bridge/iframe-doc.js')).href)
const validateMod = await import(pathToFileURL(join(root, 'src/host/validate.js')).href)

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

await test('package.json and cordis.patch.yml declare valid DSH bundle metadata', () => {
  const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
  assert.equal(pkg.name, 'dsh-interactive-widget')
  assert.equal(pkg.version, '0.4.0')
  assert.equal(pkg.main, 'lib/index.js')
  assert.equal(pkg.exports['./client'], './lib/client.js')
  assert.equal(pkg.dsh?.client?.platform, 'web')
  assert.equal(pkg.dsh?.client?.immediately, true)
  assert.ok(!pkg.dsh?.client?.inject?.includes('@deepseek-ai/dsh-client-ui-sidebar'), 'sidebar injection should be removed')
  assert.ok(pkg.dsh?.client?.inject?.includes('@deepseek-ai/dsh-client-ui-chat'))
  assert.equal(pkg.dsh?.bundle?.patch, './cordis.patch.yml')

  const patch = readFileSync(join(root, 'cordis.patch.yml'), 'utf8')
  assert.match(patch, /name:\s*dsh-interactive-widget/)
})

await test('Host binds exclusively to Chat preset (required:true context), defaults ON in chat, writes ignorable plugin records only, 0-token in non-chat', async () => {
  assert.equal(hostMod.name, 'dsh-interactive-widget')
  assert.deepEqual(hostMod.inject, ['systemPrompt', 'sessionProjections', 'agentPresets'])
  assert.equal(typeof hostMod.apply, 'function')

  const PLUGIN_RECORD_TYPE = /^plugin:[a-z0-9][a-z0-9._-]*(?:\/[a-z0-9][a-z0-9._-]*)*$/u
  assert.match(hostMod.WIDGET_TOGGLE_EVENT, PLUGIN_RECORD_TYPE, 'toggle event must follow DSH plugin: record grammar')

  const contexts = []
  const projections = []
  const commands = []
  const pluginRecordWrites = []
  const projStates = new WeakMap()
  const presetBySession = new WeakMap()
  const presetByCtx = new WeakMap()

  const commitPluginRecord = (session, type, data) => {
    assert.match(type, PLUGIN_RECORD_TYPE, 'appendPluginRecord type must follow plugin: grammar')
    const ev = { type, seq: session.events.length, time: Date.now(), data, ignorable: true }
    session.events.push(ev)
    pluginRecordWrites.push({ session, ev })
    for (const def of projections) {
      const cur = projStates.get(session) ?? def.init()
      const next = def.apply(cur, ev)
      def.stateSchema.parse(next)
      def.wire.viewSchema.parse(def.wire.view(next))
      projStates.set(session, next)
    }
    return ev.seq
  }

  const makeAgent = (presetId) => {
    const events = []
    const session = {
      header: { agentPreset: presetId },
      events,
      append(type) {
        throw new Error(`Forbidden direct session.append("${type}") — must use appendPluginRecord with ignorable: true`)
      },
    }
    const agentCtx = {}
    presetBySession.set(session, presetId)
    presetByCtx.set(agentCtx, presetId)
    return { ctx: agentCtx, session }
  }

  const fakeLoader = {
    *entries() {
      yield {
        options: { name: '@deepseek-ai/dsh-session-store' },
        moduleNamespace: { appendPluginRecord: commitPluginRecord },
      }
    },
  }

  hostMod.apply({
    systemPrompt: {
      context(entry) {
        contexts.push(entry)
        return () => {}
      },
    },
    sessionProjections: {
      async register(def) {
        projections.push(def)
        return {
          stateOf(session) {
            return projStates.get(session) ?? def.init()
          },
          dispose: async () => {},
        }
      },
    },
    agentPresets: {
      composedPreset(agentCtx) { return presetByCtx.get(agentCtx) },
      presetForSession(session) { return presetBySession.get(session) ?? null },
    },
    inject(deps, fn) {
      if (deps.includes('loader')) {
        fn({ loader: fakeLoader })
      }
      if (deps.includes('commands')) {
        fn({
          commands: {
            register(def) {
              commands.push(def)
              return () => {}
            },
          },
        })
      }
    },
  })

  await Promise.resolve()

  assert.equal(contexts.length, 1)
  assert.equal(contexts[0].name, 'dsh-interactive-widget:guidance')
  assert.equal(contexts[0].required, true, 'must set required:true to pass through Chat mode persona complete/suppressRuntimeContext')
  assert.equal(contexts[0].interpolate, false)
  assert.equal(typeof contexts[0].text, 'function')

  assert.equal(projections.length, 1)
  assert.equal(projections[0].key, 'chatWidgets')
  assert.equal(projections[0].stateVersion, 2)
  assert.equal(projections[0].wire.summary, true)
  assert.deepEqual(projections[0].init(), { enabled: true })

  assert.equal(commands.length, 1)
  assert.equal(commands[0].name, 'widget')

  const stdAgent = makeAgent('standard')
  const ptcAgent = makeAgent('ptc')
  const chatAgent = makeAgent('chat')
  const chatAgent2 = makeAgent('chat')

  // Non-chat modes: strictly 0-token empty string
  assert.equal(contexts[0].text({ agent: stdAgent, session: stdAgent.session }), '')
  assert.equal(contexts[0].text({ agent: ptcAgent, session: ptcAgent.session }), '')

  // Chat mode: enabled by default on turn 1
  const chatText = contexts[0].text({ agent: chatAgent, session: chatAgent.session })
  assert.ok(chatText.includes('Inline Interactive Widgets (Chat Mode)'))
  assert.ok(chatText.includes('```widget'))
  assert.ok(chatText.includes('NEVER proactively output'))
  assert.ok(chatText.includes('equalAspect'))
  assert.ok(chatText.includes('"stem"'), 'prompt must document stem chartType for spectra')
  assert.ok(chatText.includes('NEVER use `"bar"`'), 'prompt must explicitly forbid bar charts for spectra')
  assert.ok(chatText.includes('"diagram"'), 'prompt must document native diagram widget')
  assert.ok(chatText.includes('finance/economics') && chatText.includes('history/humanities'), 'prompt must guide cross-domain widget usage')
  assert.ok(chatText.length < 3600, `chat context prompt should stay compact (got ${chatText.length})`)

  // Running /widget in Standard mode returns clear error and never enables injection
  const stdCmd = commands[0].handler({ agent: stdAgent, rawInput: 'on' })
  assert.equal(stdCmd.kind, 'error')
  assert.equal(contexts[0].text({ agent: stdAgent, session: stdAgent.session }), '')
  assert.equal(pluginRecordWrites.length, 0)

  // Disabling widgets in chatAgent commits an ignorable plugin record and affects ONLY chatAgent
  const offRes = commands[0].handler({ agent: chatAgent, rawInput: 'off' })
  assert.equal(offRes.kind, 'success')
  assert.equal(pluginRecordWrites.length, 1)
  assert.equal(pluginRecordWrites[0].ev.type, 'plugin:dsh-interactive-widget/toggle')
  assert.equal(pluginRecordWrites[0].ev.ignorable, true)
  assert.deepEqual(pluginRecordWrites[0].ev.data, { enabled: false })
  assert.equal(contexts[0].text({ agent: chatAgent, session: chatAgent.session }), '')
  assert.ok(contexts[0].text({ agent: chatAgent2, session: chatAgent2.session }).length > 0)

  // Re-enabling via toggle commits another ignorable plugin record and restores guidance
  const onRes = commands[0].handler({ agent: chatAgent, rawInput: 'toggle' })
  assert.equal(onRes.kind, 'success')
  assert.equal(pluginRecordWrites.length, 2)
  assert.equal(pluginRecordWrites[1].ev.ignorable, true)
  assert.deepEqual(pluginRecordWrites[1].ev.data, { enabled: true })
  assert.ok(contexts[0].text({ agent: chatAgent, session: chatAgent.session }).length > 0)

  // Without loader/appendPluginRecord: still toggles safely in-memory and NEVER calls session.append
  const fallbackCmds = []
  const fallbackCtxs = []
  hostMod.apply({
    systemPrompt: { context(entry) { fallbackCtxs.push(entry); return () => {} } },
    sessionProjections: { async register() { return { stateOf: () => ({ enabled: true }), dispose: async () => {} } } },
    agentPresets: { composedPreset: () => 'chat', presetForSession: () => 'chat' },
    inject(deps, fn) {
      if (deps.includes('commands')) fn({ commands: { register(def) { fallbackCmds.push(def); return () => {} } } })
    },
  })
  const fallbackAgent = makeAgent('chat')
  assert.equal(fallbackCmds[0].handler({ agent: fallbackAgent, rawInput: 'off' }).kind, 'success')
  assert.equal(fallbackCtxs[0].text({ agent: fallbackAgent, session: fallbackAgent.session }), '')
})

await test('Safe math expression engine evaluates engineering formulas without eval/Function', () => {
  const mathSrc = readFileSync(join(root, 'src/engine/math-expr.js'), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/.*$/gm, '')
  assert.ok(!/\beval\s*\(/.test(mathSrc), 'math-expr must not use eval()')
  assert.ok(!/\bnew\s+Function\b/.test(mathSrc), 'math-expr must not use new Function')

  const approx = (actual, expected, eps = 1e-6) => {
    assert.ok(Math.abs(actual - expected) <= eps, `expected ${expected}, got ${actual}`)
  }

  approx(mathMod.evaluateMathExpression('2 + 3 * 4'), 14)
  approx(mathMod.evaluateMathExpression('2^3^2'), 512)
  approx(mathMod.evaluateMathExpression('-3^2'), -9)
  approx(mathMod.evaluateMathExpression('(1 + m * cos(2*pi*fm*x)) * cos(2*pi*fc*x)', { m: 0.5, fm: 1, fc: 10, x: 0 }), 1.5)
  approx(mathMod.evaluateMathExpression('sinc(0)'), 1)
  approx(mathMod.evaluateMathExpression('sinc(0.5)'), 2 / Math.PI)
  approx(mathMod.evaluateMathExpression('db(0.1)'), -20)
  approx(mathMod.evaluateMathExpression('db10(100)'), 20)
  approx(mathMod.evaluateMathExpression('x > 0 ? clamp(x, 0, 5) : 0', { x: 8 }), 5)
  approx(mathMod.evaluateMathExpression('32.45 + 20*log10(d) + 20*log10(f)', { d: 10, f: 100 }), 92.45)

  assert.throws(() => mathMod.compileMathExpression('alert(1)'), /Unknown function/)
  assert.throws(() => mathMod.compileMathExpression('constructor(1)'), /Unknown function/)
  assert.throws(() => mathMod.compileMathExpression('constructor("return 1")()'), /Unexpected character/)
  assert.ok(Number.isNaN(mathMod.evaluateMathExpression('__proto__')))
  assert.ok(Number.isNaN(mathMod.evaluateMathExpression('toString')))
})

await test('Bridge builds CSP-protected documents and escapes script-closing sequences', () => {
  const fragDoc = bridgeMod.buildSandboxDocument('<canvas id="c"></canvas>', {
    channel: validateMod.MESSAGE_CHANNEL,
    token: '</script><script>alert(1)</script>',
    minHeight: 80,
    maxHeight: 1600,
    theme: { scheme: 'dark', bg: '#232321', accent: '#cc7d5e' },
  })
  assert.ok(fragDoc.startsWith('<!DOCTYPE html>'))
  assert.ok(fragDoc.includes("connect-src 'none'"))
  assert.ok(fragDoc.includes('--widget-accent: #cc7d5e;'))
  const scriptMatch = /<script data-dsh-widget-bridge="true">([\s\S]*?)<\/script>/.exec(fragDoc)
  assert.ok(scriptMatch)
  assert.ok(!scriptMatch[1].includes('</script>'))
})

await test('Client hides composer chip outside Chat mode, shows default-ON chip in Chat mode, mounts no sidebar button, renders all 9 widgets', async () => {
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

  const hookHandlers = {
    useEffect() {},
  }

  const fakeReact = {
    Fragment: Symbol('Fragment'),
    createElement(type, props, ...children) {
      return { type, props: props || {}, children }
    },
    useState(init) {
      const val = typeof init === 'function' ? init() : init
      return [val, () => {}]
    },
    useEffect(fn, deps) { return hookHandlers.useEffect(fn, deps) },
    useMemo(fn) { return fn() },
    useCallback(fn) { return fn },
    useRef(init) { return { current: init } },
  }

  const sandbox = {
    window: {
      __ModuleLoader__: {
        load(entry) { registeredModule = entry },
      },
      addEventListener() {},
      removeEventListener() {},
    },
    document: {
      head: fakeStyleParent,
      body: { hasAttribute: () => true },
      documentElement: { getAttribute: () => 'dark' },
      createElement(tag) { return { tagName: tag, dataset: {}, textContent: '', remove() {} } },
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
    console, Math, Date, JSON, Object, Array, String, Number, Boolean, Symbol,
    RegExp, Error, Map, Set, Promise, parseInt, parseFloat, setTimeout, clearTimeout, isFinite,
  }

  vm.runInNewContext(bundleCode, sandbox, { filename: 'lib/client.js' })
  assert.ok(registeredModule)
  assert.equal(registeredModule.id, 'dsh-interactive-widget')

  const modExports = registeredModule.factory((id) => {
    if (id === 'react') return fakeReact
    throw new Error(`Unexpected client require: ${id}`)
  })

  assert.deepEqual(Array.from(modExports.inject), ['slots', 'uiConversation'])
  assert.equal(Array.from(modExports.SUPPORTED_WIDGET_TYPES).length, 9)
  assert.ok(Array.from(modExports.SUPPORTED_WIDGET_TYPES).includes('diagram'))
  assert.equal(modExports.ensureOpaqueColor('rgba(45, 45, 43, 0.66)', '#232321'), 'rgb(45, 45, 43)')

  // Verify niceScale eliminates awkward ticks like 0.28 / 0.56 / 0.84 / 1.12
  const spectrumScale = modExports.niceScale(0, 1.14, 5)
  assert.deepEqual(Array.from(spectrumScale.ticks), [0, 0.25, 0.5, 0.75, 1, 1.25])
  const fixedTicks = modExports.niceTicksInRange(0, 1.5, 5)
  assert.deepEqual(Array.from(fixedTicks), [0, 0.5, 1, 1.5])

  // Verify diagram layout engine handles branching, cycles, self-loops, and zero node overlap in both LR and TD
  const cyclicDiagramSpec = {
    type: 'diagram',
    title: 'HTTP 请求与鉴权流程',
    nodes: [
      { id: 'client', label: '浏览器', sub: '发起请求', group: '前端', kind: 'start', detail: '组装 HTTP 请求头' },
      { id: 'cdn', label: 'CDN 边缘缓存', group: '网关', kind: 'decision' },
      { id: 'auth', label: 'Token 校验', group: '后端', kind: 'decision' },
      { id: 'api', label: '业务服务', group: '后端', kind: 'process' },
      { id: 'db', label: '数据库', group: '存储', kind: 'data' },
      { id: 'err', label: '401 重试登录', group: '前端', kind: 'end' },
    ],
    edges: [
      { from: 'client', to: 'cdn', label: 'HTTPS' },
      { from: 'cdn', to: 'client', label: '缓存命中', style: 'dashed' },
      { from: 'cdn', to: 'auth', label: '回源' },
      { from: 'auth', to: 'api', label: '通过' },
      { from: 'auth', to: 'err', label: '失效', style: 'dashed' },
      { from: 'err', to: 'client', label: '刷新令牌', style: 'dashed' },
      { from: 'api', to: 'db', label: '读写' },
      { from: 'api', to: 'api', label: '内部重试', style: 'dashed' },
    ],
  }
  for (const dir of ['LR', 'TD']) {
    const layout = modExports.computeDiagramLayout(cyclicDiagramSpec, ['#4d6bfe', '#e09145', '#2ea885', '#9a6bff', '#e05a6d'], dir)
    assert.equal(layout.direction, dir)
    assert.equal(layout.nodes.length, 6)
    assert.equal(layout.edges.length, 8)
    assert.ok(layout.svgW >= 240 && layout.svgH >= 120)
    for (const e of layout.edges) {
      assert.match(e.path, /^M\s/, `edge ${e.from}->${e.to} must produce valid SVG path`)
      assert.ok(Number.isFinite(e.labelX) && Number.isFinite(e.labelY))
    }
    for (let i = 0; i < layout.nodes.length; i++) {
      for (let j = i + 1; j < layout.nodes.length; j++) {
        const a = layout.nodes[i]
        const b = layout.nodes[j]
        const overlap = a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y
        assert.equal(overlap, false, `${dir} layout nodes ${a.id} and ${b.id} must not overlap`)
      }
    }
  }
  // Alias tolerance: source/target & auto-synthesized missing node
  const aliasLayout = modExports.computeDiagramLayout({
    nodes: [{ id: 'a', label: '起点' }],
    edges: [{ source: 'a', target: 'b', label: '推导' }],
  })
  assert.equal(aliasLayout.nodes.length, 2)
  assert.equal(aliasLayout.edges.length, 1)

  const cleanups = []
  const slotRegs = []
  const executedCommands = []
  let legacyCollectorDisposed = false

  const fakeClientCtx = {
    effect(fn) {
      const dispose = fn()
      if (typeof dispose === 'function') cleanups.push(dispose)
    },
    remote: {
      commands: {
        async execute(sessionId, cmd) {
          executedCommands.push({ sessionId, cmd })
          return { ok: true, value: { kind: 'success' } }
        },
      },
    },
    uiConversation: {
      events: {
        register() { return () => { legacyCollectorDisposed = true } },
      },
    },
    slots: {
      inject(_name, factory) { factory() },
      register(spec, component) { slotRegs.push({ spec, component }) },
    },
    inject(_deps, fn) {
      fn(fakeClientCtx)
    },
  }

  modExports.apply(fakeClientCtx)

  const sidebarReg = slotRegs.find((r) => r.spec.name === 'sidebar.footer.action')
  const composerReg = slotRegs.find((r) => r.spec.name === 'conversation.input.left')
  const widgetFence = slotRegs.find((r) => r.spec.name === 'conversation.chat.markdown.fence' && r.spec.key === 'widget')
  const htmlFence = slotRegs.find((r) => r.spec.name === 'conversation.chat.markdown.fence' && r.spec.key === 'widget-html')
  assert.equal(sidebarReg, undefined, 'sidebar button must NOT be registered in Chat-Mode-exclusive design')
  assert.ok(composerReg, 'must register conversation.input.left chip')
  assert.ok(widgetFence, 'must register markdown fence key=widget')
  assert.ok(htmlFence, 'must register markdown fence key=widget-html')

  const composerInjected = composerReg.spec.inject('sess_chat')

  // In Standard mode: chip returns null (completely invisible)
  const stdChip = composerReg.component({
    sessionId: 'sess_std',
    useProjection: (key) => (key === 'agentPreset' ? 'standard' : undefined),
    useSessions: (sel) => sel({ byId: { sess_std: { projectionValues: { agentPreset: 'standard' } } } }),
    ...composerInjected,
  })
  assert.equal(stdChip, null, 'composer chip must stay hidden in Standard mode')

  // In Chat mode: chip renders active by default and clicking dispatches /widget off
  const chatChip = composerReg.component({
    sessionId: 'sess_chat',
    useProjection: (key) => (key === 'agentPreset' ? 'chat' : undefined),
    useSessions: (sel) => {
      const val = sel({ byId: { sess_chat: { projectionValues: { agentPreset: 'chat' } } } })
      assert.ok(val === undefined || typeof val === 'string', 'useSessions selector must return primitive')
      return val
    },
    ...composerInjected,
  })
  assert.ok(chatChip, 'composer chip must render in Chat mode')
  assert.equal(chatChip.props['data-active'], 'true', 'widgets default ON in Chat mode')
  chatChip.props.onClick()
  await Promise.resolve()
  assert.deepEqual(executedCommands[0], { sessionId: 'sess_chat', cmd: '/widget off' })

  // In Chat mode with chatWidgets.enabled === false: chip shows inactive and clicking dispatches /widget on
  const offChip = composerReg.component({
    sessionId: 'sess_chat',
    useProjection: (key) => (key === 'agentPreset' ? 'chat' : key === 'chatWidgets' ? { enabled: false } : undefined),
    useSessions: () => 'chat',
    ...composerInjected,
  })
  assert.equal(offChip.props['data-active'], 'false')
  offChip.props.onClick()
  await Promise.resolve()
  assert.deepEqual(executedCommands[1], { sessionId: 'sess_chat', cmd: '/widget on' })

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

  // Render all 8 declarative widget types
  const samples = [
    {
      type: 'plot',
      title: 'AM 调幅波与对数波特图',
      params: [{ name: 'm', label: '调制深度', min: 0, max: 1.5, step: 0.1, value: 0.8 }],
      x: { min: 0, max: 4, label: 't (ms)' },
      series: [
        { label: 'AM', expr: '(1+m*cos(2*pi*0.5*x))*cos(2*pi*5*x)', style: 'line' },
        { label: '包络', expr: '1+m*cos(2*pi*0.5*x)', style: 'dashed' },
      ],
      metrics: [{ label: '调制深度', expr: 'm', precision: 2 }],
    },
    {
      type: 'plot',
      title: 'QPSK 星座图与单位圆',
      equalAspect: true,
      params: [{ name: 'phi', label: '相偏(deg)', min: -45, max: 45, step: 1, value: 0 }],
      x: { min: -1.6, max: 1.6, label: 'I' },
      y: { min: -1.6, max: 1.6, label: 'Q' },
      series: [
        { label: '单位圆', xExpr: 'cos(t)', yExpr: 'sin(t)', style: 'dashed' },
        {
          label: 'QPSK 星座点',
          style: 'scatter',
          pointExprs: [
            ['cos(rad(45+phi))', 'sin(rad(45+phi))'],
            ['cos(rad(135+phi))', 'sin(rad(135+phi))'],
            ['cos(rad(225+phi))', 'sin(rad(225+phi))'],
            ['cos(rad(315+phi))', 'sin(rad(315+phi))'],
          ],
          pointLabels: ['00', '01', '11', '10'],
        },
      ],
    },
    {
      type: 'polar',
      title: '均匀线阵天线方向图',
      dbScale: true,
      params: [{ name: 'n', label: '阵元数', min: 2, max: 8, step: 1, value: 4 }],
      series: [{ label: '阵列因子', expr: 'abs(cos(n*theta/2))', style: 'area' }],
      vectors: [{ label: '主瓣', mag: '1', angle: '0', unit: 'deg' }],
    },
    {
      type: 'chart',
      title: '频域：信号的“配料表”',
      chartType: 'stem',
      params: [
        { name: 'a1', label: '1 Hz 振幅', min: 0, max: 1, step: 0.1, value: 1 },
        { name: 'a2', label: '2 Hz 振幅', min: 0, max: 1, step: 0.1, value: 0.5 },
        { name: 'a3', label: '3 Hz 振幅', min: 0, max: 1, step: 0.1, value: 1 },
        { name: 'a4', label: '4 Hz 振幅', min: 0, max: 1, step: 0.1, value: 0.25 },
      ],
      labels: ['1 Hz', '2 Hz', '3 Hz', '4 Hz'],
      datasets: [{ label: '振幅 |F|', valueExprs: ['a1', 'a2', 'a3', 'a4'] }],
      metrics: [{ label: '总幅度和', expr: 'a1+a2+a3+a4', precision: 2 }],
    },
    {
      type: 'chart',
      title: '频段损耗对比',
      chartType: 'bar',
      labels: ['900MHz', '2.4GHz', '5.8GHz'],
      datasets: [{ label: '损耗(dB)', values: [91, 100, 108] }],
    },
    {
      type: 'calculator',
      title: '自由空间路径损耗计算器',
      params: [
        { name: 'd', label: '距离', min: 0.1, max: 50, step: 0.5, value: 5, unit: 'km' },
        { name: 'f', label: '频率', min: 100, max: 6000, step: 50, value: 2400, unit: 'MHz' },
      ],
      outputs: [{ label: 'FSPL', expr: '32.45+20*log10(d)+20*log10(f)', unit: 'dB', precision: 2, highlight: true }],
    },
    {
      type: 'quiz',
      title: '信号与系统小测',
      questions: [{ question: '奈奎斯特采样率至少为最高频率的几倍？', options: ['1 倍', '2 倍', '4 倍'], answer: 1, explanation: 'fs >= 2*fm' }],
    },
    {
      type: 'flashcards',
      title: '调制方式抽认卡',
      cards: [{ front: 'BPSK 的频谱效率？', back: '1 bit/s/Hz', tag: '数字通信' }],
    },
    {
      type: 'timeline',
      title: 'TCP 三次握手',
      items: [
        { time: 'Step 1', title: 'SYN', summary: '客户端发起连接' },
        { time: 'Step 2', title: 'SYN-ACK', summary: '服务端确认并同步' },
      ],
    },
    {
      type: 'compare',
      title: '调制方式对比',
      columns: ['指标', 'AM', 'FM'],
      rows: [['抗噪能力', '弱', '强'], ['带宽占用', '窄', '宽']],
      highlightCol: 2,
    },
    cyclicDiagramSpec,
  ]

  const DeclarativeFence = widgetFence.component
  for (const sample of samples) {
    const tree = DeclarativeFence({
      lang: 'widget',
      code: JSON.stringify(sample),
      streaming: false,
      children: { type: 'pre', props: {}, children: [] },
    })
    assert.equal(findNodes(tree, (n) => n.type === 'iframe').length, 0, `${sample.type} must render natively without iframe`)
    const serialized = JSON.stringify(tree)
    assert.ok(serialized.includes(sample.title), `${sample.type} must include its title`)
    if (sample.type === 'chart' && sample.chartType === 'stem') {
      assert.ok(serialized.includes('频谱 / 离散图'), 'stem chart must display spectrum badge')
    }
    if (sample.type === 'diagram') {
      assert.ok(serialized.includes('流程 / 关系图'), 'diagram must display diagram badge')
      assert.equal(findNodes(tree, (n) => n.type === 'svg').length, 1, 'diagram must render an inline SVG')
      assert.ok(findNodes(tree, (n) => n.type === 'marker').length >= 2, 'diagram must define arrow markers')
      assert.ok(serialized.includes('CDN 边缘缓存') && serialized.includes('回源'), 'diagram must render node and edge labels')
    }
  }

  // Execute actual Canvas 2D draw loops for chart(stem), chart(bar), and plot(stem)
  function runCanvasDraw(specObj) {
    const ops = { texts: [], arcs: 0, quadCurves: 0, lines: 0 }
    const fakeCtx2d = {
      scale() {},
      fillRect() {},
      beginPath() {},
      closePath() {},
      moveTo() {},
      lineTo() { ops.lines += 1 },
      quadraticCurveTo() { ops.quadCurves += 1 },
      arc() { ops.arcs += 1 },
      stroke() {},
      fill() {},
      save() {},
      restore() {},
      translate() {},
      rotate() {},
      rect() {},
      clip() {},
      setLineDash() {},
      fillText(txt) { ops.texts.push(String(txt)) },
    }
    const fakeCanvas = { width: 0, height: 0, getContext: () => fakeCtx2d }
    const effects = []
    const prevUseEffect = hookHandlers.useEffect
    hookHandlers.useEffect = (fn) => { effects.push(fn) }
    try {
      const tree = DeclarativeFence({
        lang: 'widget',
        code: JSON.stringify(specObj),
        streaming: false,
        children: null,
      })
      const canvases = findNodes(tree, (n) => n.type === 'canvas')
      for (const c of canvases) {
        if (c.props && c.props.ref) c.props.ref.current = fakeCanvas
      }
      for (const fn of effects) fn()
    } finally {
      hookHandlers.useEffect = prevUseEffect
    }
    return ops
  }

  const stemOps = runCanvasDraw(samples.find((s) => s.type === 'chart' && s.chartType === 'stem'))
  assert.ok(stemOps.arcs >= 4, 'stem spectrum must draw impulse dots for each frequency bin')
  assert.ok(stemOps.texts.includes('0.25') && stemOps.texts.includes('1.25'), 'stem spectrum must render clean Nice Ticks')
  assert.ok(!stemOps.texts.includes('0.28') && !stemOps.texts.includes('1.12'), 'must not emit awkward 0.28/1.12 ticks')
  assert.ok(stemOps.texts.includes('1 Hz') && stemOps.texts.includes('4 Hz'), 'stem spectrum must draw frequency labels')

  const barOps = runCanvasDraw(samples.find((s) => s.type === 'chart' && s.chartType === 'bar'))
  assert.ok(barOps.quadCurves >= 6, 'bar chart must draw top-rounded bars')
  assert.ok(barOps.texts.includes('25') && barOps.texts.includes('125'), 'bar chart must render clean Nice Ticks')

  const plotStemOps = runCanvasDraw({
    type: 'plot',
    title: '离散幅度谱',
    x: { min: 0, max: 5, label: 'f (Hz)' },
    series: [{ label: '|X(f)|', style: 'stem', points: [[1, 1], [2, 0.5], [3, 1], [4, 0.25]] }],
  })
  assert.ok(plotStemOps.arcs >= 4, 'plot stem mode must draw impulse dots')
  assert.ok(plotStemOps.texts.includes('0') && plotStemOps.texts.includes('0.25'), 'plot stem must include y=0 baseline and nice ticks')

  const HtmlFence = htmlFence.component
  const htmlTree = HtmlFence({
    lang: 'widget-html',
    code: '<!-- title: 弹簧振子仿真; height: 340 -->\n<canvas id="spring"></canvas>',
    streaming: false,
    children: null,
  })
  const iframes = findNodes(htmlTree, (n) => n.type === 'iframe')
  assert.equal(iframes.length, 1)
  assert.equal(iframes[0].props.sandbox, 'allow-scripts')
  assert.ok(!iframes[0].props.sandbox.includes('allow-same-origin'))
  assert.equal(iframes[0].props.style.backgroundColor, 'rgb(45, 45, 43)')

  for (const dispose of cleanups) dispose()
  assert.equal(appendedNodes.length, 0)
  assert.equal(legacyCollectorDisposed, true)
})

const failed = results.filter((r) => !r.ok)
console.log(`\nSummary: ${results.length - failed.length}/${results.length} passed`)
if (failed.length > 0) process.exit(1)
