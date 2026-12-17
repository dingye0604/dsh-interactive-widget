/**
 * Safe recursive-descent math expression compiler and evaluator.
 *
 * Strictly zero `eval` / `new Function` / dynamic property lookup on arbitrary
 * objects, so declarative widgets can evaluate formulas directly inside the
 * host React client at 60fps with zero XSS surface.
 */

export const MATH_CONSTANTS = Object.freeze({
  pi: Math.PI,
  PI: Math.PI,
  e: Math.E,
  E: Math.E,
  tau: Math.PI * 2,
  TAU: Math.PI * 2,
})

export const MATH_FUNCTIONS = Object.freeze({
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
export function compileMathExpression(source) {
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
export function evaluateMathExpression(expr, scope) {
  try {
    return compileMathExpression(expr)(scope || {})
  } catch {
    return NaN
  }
}
