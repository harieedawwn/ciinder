// Safe expression parser for `plot` (docs/spec/embeds.md §5): recursive descent, no eval/Function.
// Tolerates the LaTeX an AI may write (\frac, \dfrac, \sqrt[3]{}, \sin, \cdot, \left( \right), {} grouping, ² ³).
export type Fn = (v: number) => number

type Tok = { k: 'num' | 'id' | 'op' | 'end'; s: string; n?: number }

const FUNCS: Record<string, (a: number[]) => number> = {
  sqrt: ([a]) => Math.sqrt(a),
  cbrt: ([a]) => Math.cbrt(a),
  abs: ([a]) => Math.abs(a),
  sin: ([a]) => Math.sin(a),
  cos: ([a]) => Math.cos(a),
  tan: ([a]) => Math.tan(a),
  cot: ([a]) => 1 / Math.tan(a),
  ln: ([a]) => Math.log(a),
  exp: ([a]) => Math.exp(a),
  log: (a) => (a.length > 1 ? Math.log(a[1]) / Math.log(a[0]) : Math.log10(a[0])),
}
const FUNC_NAMES = Object.keys(FUNCS).sort((a, b) => b.length - a.length)
const SUP: Record<string, string> = { '²': '2', '³': '3', '⁴': '4' }

function tokenize(src: string): Tok[] {
  const out: Tok[] = []
  const s = src
    .replace(/\\(?:left|right|,|;|!)/g, '')
    .replace(/\\(?:cdot|times)/g, '*')
    .replace(/[−–]/g, '-')
    .replace(/[×·]/g, '*')
    .replace(/÷/g, '/')
  for (let i = 0; i < s.length; ) {
    const c = s[i]
    const rest = s.slice(i)
    let m: RegExpExecArray | null
    if (/\s/.test(c)) i++
    else if ((m = /^(?:\d+(?:[.,]\d+)?|\.\d+)/.exec(rest))) {
      out.push({ k: 'num', s: m[0], n: +m[0].replace(',', '.') })
      i += m[0].length
    } else if (c in SUP) {
      out.push({ k: 'op', s: '^' }, { k: 'num', s: SUP[c], n: +SUP[c] })
      i++
    } else if (c === '\\') {
      if ((m = /^\\([A-Za-z]+)/.exec(rest))) {
        out.push({ k: 'id', s: /^[dt]frac$/.test(m[1]) ? 'frac' : m[1] })
        i += m[0].length
      } else {
        out.push({ k: 'op', s: rest[1] ?? '' })
        i += 2
      }
    } else if (/\p{L}/u.test(c)) {
      const word = FUNC_NAMES.find((f) => rest.startsWith(f)) ?? (rest.startsWith('pi') ? 'pi' : c)
      out.push({ k: 'id', s: word })
      i += word.length
    } else {
      out.push({ k: 'op', s: c })
      i++
    }
  }
  out.push({ k: 'end', s: '' })
  return out
}

type Node = (v: number) => number
class Parser {
  i = 0
  constructor(private t: Tok[], private vars: string[]) {}
  get cur() { return this.t[this.i] }
  isOp(s: string) { return this.cur.k === 'op' && this.cur.s === s }
  eat(s: string) { if (!this.isOp(s)) throw new Error(`Thiếu "${s}"`); this.i++ }
  /** Closing for a group opened by `(` or `{` (accepts either). */
  close(open: string) { if (this.isOp(open === '(' ? ')' : '}')) this.i++; else throw new Error(`Thiếu "${open === '(' ? ')' : '}'}"`) }

  expr(): Node {
    let l = this.term()
    while (this.isOp('+') || this.isOp('-')) {
      const sub = this.cur.s === '-'
      this.i++
      const a = l, b = this.term()
      l = sub ? (v) => a(v) - b(v) : (v) => a(v) + b(v)
    }
    return l
  }

  private startsPrimary(): boolean {
    const c = this.cur
    return c.k === 'num' || c.k === 'id' || (c.k === 'op' && (c.s === '(' || c.s === '{'))
  }

  term(): Node {
    let l = this.unary()
    for (;;) {
      if (this.isOp('*') || this.isOp('/')) {
        const div = this.cur.s === '/'
        this.i++
        const a = l, b = this.unary()
        l = div ? (v) => a(v) / b(v) : (v) => a(v) * b(v)
      } else if (this.startsPrimary()) {
        const a = l, b = this.unary()
        l = (v) => a(v) * b(v)
      } else return l
    }
  }

  unary(): Node {
    if (this.isOp('-')) { this.i++; const a = this.unary(); return (v) => -a(v) }
    if (this.isOp('+')) { this.i++; return this.unary() }
    return this.power()
  }

  power(): Node {
    const base = this.primary()
    if (this.isOp('^')) {
      this.i++
      const e = this.unary()
      return (v) => Math.pow(base(v), e(v))
    }
    return base
  }

  group(): Node {
    const open = this.cur.s
    this.i++
    const e = this.expr()
    this.close(open)
    return e
  }

  /** `{...}` or a single primary (for \frac{a}{b} and \frac12). */
  arg(): Node { return this.isOp('{') || this.isOp('(') ? this.group() : this.primary() }

  primary(): Node {
    const c = this.cur
    if (c.k === 'num') { this.i++; const n = c.n!; return () => n }
    if (c.k === 'op' && (c.s === '(' || c.s === '{')) return this.group()
    if (c.k !== 'id') throw new Error(c.k === 'end' ? 'Biểu thức chưa đầy đủ' : `Không hiểu "${c.s}"`)
    this.i++
    const name = c.s
    if (name === 'frac') { const a = this.arg(), b = this.arg(); return (v) => a(v) / b(v) }
    if (name === 'sqrt' && this.isOp('[')) {
      this.i++
      const n = this.expr()
      this.eat(']')
      const a = this.arg()
      return (v) => { const k = n(v), x = a(v); return x < 0 && Number.isInteger(k) && k % 2 ? -Math.pow(-x, 1 / k) : Math.pow(x, 1 / k) }
    }
    if (name in FUNCS) {
      let powe: Node | null = null
      if (this.isOp('^')) { this.i++; powe = this.unary() }
      let base: Node | null = null
      if (name === 'log' && this.isOp('_')) { this.i++; base = this.arg() }
      const args: Node[] = []
      if (this.isOp('(') || this.isOp('{')) {
        const open = this.cur.s
        this.i++
        args.push(this.expr())
        while (this.isOp(',') || this.isOp(';')) { this.i++; args.push(this.expr()) }
        this.close(open)
      } else args.push(this.power())
      if (base) args.unshift(base)
      const f = FUNCS[name]
      const call: Node = (v) => f(args.map((a) => a(v)))
      return powe ? ((p) => (v) => Math.pow(call(v), p(v)))(powe) : call
    }
    if (name === 'pi') return () => Math.PI
    if (name === 'e') return () => Math.E
    if (this.vars.includes(name)) return (v) => v
    throw new Error(`Chưa biết "${name}"`)
  }
}

/** Compiles `src`; `vars` are the accepted names of the one independent variable. Never throws. */
export function compileExpr(src: string, vars: string[] = ['x']): { fn: Fn; error?: undefined } | { fn?: undefined; error: string } {
  try {
    const t = tokenize(src)
    const p = new Parser(t, vars)
    const f = p.expr()
    if (p.cur.k !== 'end') throw new Error(`Không hiểu "${p.cur.s}"`)
    return { fn: f }
  } catch (e) {
    return { error: e instanceof Error ? e.message : 'Lỗi biểu thức' }
  }
}

/** Evaluates a constant (`pi/2`, `-1,5`, `sqrt(2)`), else null. */
export function constExpr(src: string): number | null {
  const r = compileExpr(src, [])
  if (!r.fn) return null
  const v = r.fn(0)
  return Number.isFinite(v) ? v : null
}
