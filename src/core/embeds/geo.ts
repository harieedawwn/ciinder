// `geo` embed parser (docs/spec/embeds.md §4): one command per line → points, solids, drawing items. Pure, never throws.
import { makeIssue, type Issue } from '../issues'
import type { Flags, GeoModel, Item, View } from './geoTypes'
import { construct, circumcenter, OPS } from './geoPoints'
import { buildSolid, splitNames } from './geoSolids'
import { len, sub, type V3 } from './geoVec'
import { lineAt, type EmbedParse } from './types'

export type { GeoModel } from './geoTypes'

const NAME = String.raw`[\p{L}][\p{L}\d]*'*(?:_[\p{L}\d]+)?`
const POINT_FREE = new RegExp(String.raw`^(${NAME})\s*=?\s*\((.*)\)$`, 'u')
const POINT_OP = new RegExp(String.raw`^(${NAME})\s*=\s*([a-z]+)\b\s*(.*)$`, 'iu')
const KEYWORDS = new Set(['solid', 'seg', 'line', 'ray', 'poly', 'circle', 'angle', 'right', 'tick', 'axes', 'caption', 'hide', 'view'])
const FLAGS = ['dash', 'solid', 'thick', 'accent']

/** "1/3", "0.25", "2,5", "-1" → number, else null. */
export function num(s: string): number | null {
  const t = s.trim().replace(',', '.')
  const f = /^([+-]?\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)$/.exec(t)
  if (f) return +f[2] === 0 ? null : +f[1] / +f[2]
  return /^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(t) ? +t : null
}

export const parse: EmbedParse<GeoModel> = (lines, attrs, line0) => {
  const issues: Issue[] = []
  const pts: Record<string, V3> = {}
  const order: string[] = []
  const m: GeoModel = {
    is3d: false, view: { k: 0.5, angle: 45 }, points: pts, order, hidden: [], solids: [], items: [], caption: '', nodot: !!attrs.nodot,
  }
  let explicitView = false
  let saw3d = false
  let first2d = -1
  let cur = 0
  const bad = (detail: string) => {
    if (issues.length < 30) issues.push(makeIssue('W_EMBED_BODY', lineAt(line0, cur), detail))
  }
  const setPoint = (n: string, p: V3) => {
    if (!(n in pts)) order.push(n)
    pts[n] = p
  }
  /** Names → known point names (also "AB" → A, B); null + issue when something is undefined. */
  const names = (toks: string[]): string[] | null => {
    const out: string[] = []
    for (const t of toks) {
      if (t in pts) out.push(t)
      else {
        const parts = splitNames(t, order)
        if (!parts.length) return (bad(`Điểm ${t} chưa được định nghĩa.`), null)
        out.push(...parts)
      }
    }
    return out
  }
  const flagsOf = (toks: string[]): { rest: string[]; f: Flags } => {
    const f: Flags = {}
    const rest = toks.filter((t) => {
      const k = t.toLowerCase()
      if (!FLAGS.includes(k)) return true
      f[k as keyof Flags] = true
      return false
    })
    return { rest, f }
  }
  const items = m.items

  const doSolid = (toks: string[]) => {
    const kind = (toks[0] ?? '').toLowerCase()
    const opts: Record<string, string> = {}
    const bare: string[] = []
    const nm: string[] = []
    for (const t of toks.slice(1)) {
      const kv = /^([a-z]+)=(.+)$/i.exec(t)
      if (kv) opts[kv[1].toLowerCase()] = kv[2]
      else if (['oblique', 'cube'].includes(t.toLowerCase())) bare.push(t.toLowerCase())
      else nm.push(t)
    }
    let r: number | null = null
    if (['cone', 'cylinder', 'sphere'].includes(kind) && nm.length) {
      r = num(nm[nm.length - 1])
      if (r !== null) nm.pop()
    }
    const b = buildSolid(kind, nm, bare, opts, r)
    if (typeof b === 'string') return bad(b)
    for (const n of Object.keys(b.pts)) setPoint(n, b.pts[n])
    m.solids.push(b.solid)
  }

  const doCircle = (toks: string[]) => {
    const { rest, f } = flagsOf(toks)
    const last = rest[rest.length - 1]
    if (rest.length === 2 && last !== undefined && num(last) !== null && !(last in pts)) {
      const o = names([rest[0]])
      const r = num(last)!
      if (o && r > 0) items.push({ t: 'circle', c: pts[o[0]], r, f })
      else if (o) bad('Bán kính phải lớn hơn 0.')
      return
    }
    const n = names(rest)
    if (!n) return
    if (n.length === 2) items.push({ t: 'circle', c: pts[n[0]], r: len(sub(pts[n[1]], pts[n[0]])), f })
    else if (n.length === 3) {
      const o = circumcenter(pts[n[0]], pts[n[1]], pts[n[2]])
      if (!o) return bad('Ba điểm thẳng hàng, không có đường tròn ngoại tiếp.')
      items.push({ t: 'circle', c: o, r: len(sub(pts[n[0]], o)), f })
    } else bad('"circle" dùng: circle O r, circle O A hoặc circle A B C.')
  }

  const doCommand = (kw: string, toks: string[], text: string) => {
    switch (kw) {
      case 'solid':
        return doSolid(toks)
      case 'caption':
        m.caption = text.trim()
        return
      case 'axes':
        items.push({ t: 'axes', f: flagsOf(toks).f })
        return
      case 'view': {
        const v: View = { k: 0.5, angle: 45 }
        for (const t of toks) {
          const kv = /^(k|angle)=(.+)$/i.exec(t)
          const x = kv ? num(kv[2]) : null
          if (kv && x !== null) v[kv[1].toLowerCase() as 'k'] = x
          else bad(`Không hiểu "${t}" trong view, dùng view k=0.5 angle=45.`)
        }
        m.view = { k: Math.min(1.5, Math.max(0.1, v.k)), angle: v.angle }
        explicitView = true
        return
      }
      case 'hide': {
        const n = names(toks)
        if (n) m.hidden.push(...n)
        return
      }
      case 'seg': {
        const { rest, f } = flagsOf(toks)
        for (const group of rest.join(' ').split(',')) {
          const g = group.trim()
          if (!g) continue
          const n = names(g.split(/\s+/))
          if (!n) continue
          if (n.length < 2) bad('"seg" cần ít nhất 2 điểm.')
          for (let i = 0; i + 1 < n.length; i++) items.push({ t: 'seg', a: n[i], b: n[i + 1], f })
        }
        return
      }
      case 'line':
      case 'ray': {
        const { rest, f } = flagsOf(toks)
        const n = names(rest)
        if (!n) return
        if (n.length !== 2) return bad(`"${kw}" cần đúng 2 điểm.`)
        items.push({ t: kw, a: n[0], b: n[1], f })
        return
      }
      case 'poly': {
        const { rest, f } = flagsOf(toks)
        const fillTok = rest.find((t) => /^fill(=.*)?$/i.test(t))
        const n = names(rest.filter((t) => t !== fillTok))
        if (!n) return
        if (n.length < 3) return bad('"poly" cần ít nhất 3 điểm.')
        const fill = fillTok ? (/=mark$/i.test(fillTok) ? 'mark' : 'soft') : ''
        items.push({ t: 'poly', pts: n, fill, f })
        return
      }
      case 'circle':
        return doCircle(toks)
      case 'angle':
      case 'tick':
      case 'right': {
        const { rest, f } = flagsOf(toks)
        const need = kw === 'tick' ? 2 : 3
        const nTok = rest.length > need ? num(rest[need]) : null
        const n = names(rest.slice(0, need))
        if (!n) return
        if (n.length !== need) return bad(`"${kw}" cần đúng ${need} điểm.`)
        const cnt = Math.min(3, Math.max(1, Math.round(nTok ?? 1)))
        const it: Item =
          kw === 'angle' ? { t: 'angle', a: n[0], b: n[1], c: n[2], n: cnt, f }
          : kw === 'right' ? { t: 'right', a: n[0], h: n[1], b: n[2], f }
          : { t: 'tick', a: n[0], b: n[1], n: cnt, f }
        items.push(it)
        return
      }
    }
  }

  const doPoint = (s: string): boolean => {
    const free = POINT_FREE.exec(s)
    if (free) {
      const parts = (free[2].includes(';') ? free[2].split(';') : free[2].trim().split(/[,\s]+/)).map(num)
      if ((parts.length !== 2 && parts.length !== 3) || parts.some((x) => x === null)) {
        bad(`Toạ độ điểm ${free[1]} chưa đúng, viết ${free[1]} (x, y) hoặc ${free[1]} (x, y, z).`)
        return true
      }
      if (parts.length === 3) saw3d = true
      else if (first2d < 0) first2d = cur
      setPoint(free[1], [parts[0]!, parts[1]!, parts[2] ?? 0])
      return true
    }
    const op = POINT_OP.exec(s)
    if (!op) return false
    const kind = op[2].toLowerCase()
    if (!(kind in OPS)) return false
    const toks = op[3].trim().split(/\s+/).filter(Boolean)
    const need = OPS[kind]
    const t = kind === 'on' ? num(toks[toks.length - 1] ?? '') : 0
    if (kind === 'on' && (t === null || toks.length < 3)) {
      bad(`"on" dùng dạng ${op[1]} = on A B 1/3.`)
      return true
    }
    const n = names(kind === 'on' ? toks.slice(0, -1) : toks)
    if (!n) return true
    if (n.length !== need) {
      bad(`"${kind}" cần đúng ${need} điểm.`)
      return true
    }
    const r = construct(kind, n.map((x) => pts[x]), t ?? 0)
    if ('error' in r) bad(r.error)
    else {
      if (r.warn) bad(r.warn)
      setPoint(op[1], r.p)
    }
    return true
  }

  lines.forEach((raw, i) => {
    cur = i
    const trimmed = raw.trim()
    if (!trimmed || trimmed.startsWith('//')) return
    const kw = (/^[a-z]+/i.exec(trimmed)?.[0] ?? '').toLowerCase()
    const afterKw = trimmed.slice(kw.length)
    if (KEYWORDS.has(kw) && !/^\s*[=(]/.test(afterKw) && (afterKw === '' || /^\s/.test(afterKw))) {
      const body = kw === 'caption' ? afterKw : afterKw.replace(/\/\/.*$/, '')
      doCommand(kw, body.trim().replace(/[’′]/g, "'").split(/\s+/).filter(Boolean), body)
      return
    }
    const s = trimmed.replace(/\/\/.*$/, '').trim().replace(/[’′]/g, "'")
    if (!doPoint(s)) bad(`Không hiểu dòng "${trimmed.slice(0, 40)}".`)
  })

  m.is3d = saw3d || m.solids.length > 0
  if (m.is3d && first2d >= 0) {
    cur = first2d
    bad('Hình có cả điểm 2D và 3D, điểm 2D được coi là z = 0.')
  }
  if (!explicitView && m.solids.some((s) => s.round)) m.view = { k: 0.3, angle: 90 }
  if (!order.length && !issues.length) bad('Khối hình chưa có điểm nào.')
  return { model: m, issues }
}
