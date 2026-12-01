// Tidy horizontal tree layout for the mind map's map view (docs/spec/embeds.md §3). Pure; tested.
// Root on the left, children to the right of their parent; leaves stack top→bottom; a parent is centred on its
// children (first/last child centres), and a parent taller than its children pushes them apart instead of overlapping.

export interface LayoutNode {
  id: string
  /** Only the visible (expanded) children. */
  children: LayoutNode[]
}

export interface Size {
  w: number
  h: number
}

export interface Placed extends Size {
  id: string
  x: number
  y: number
}

export interface Edge {
  from: string
  to: string
  /** Start (parent's right edge, vertical centre) and end (child's left edge, vertical centre). */
  x1: number
  y1: number
  x2: number
  y2: number
}

export interface Layout {
  nodes: Placed[]
  edges: Edge[]
  width: number
  height: number
}

export interface LayoutOptions {
  colGap: number
  rowGap: number
}

const DEFAULT_SIZE: Size = { w: 120, h: 36 }

export function layoutTree(
  root: LayoutNode,
  sizes: ReadonlyMap<string, Size>,
  opts: LayoutOptions = { colGap: 56, rowGap: 10 },
): Layout {
  const size = (id: string) => sizes.get(id) ?? DEFAULT_SIZE
  const nodes: Placed[] = []
  const edges: Edge[] = []
  const byId = new Map<string, Placed>()

  // Returns the subtree's height. `top` = top edge of the band the subtree may occupy.
  function place(node: LayoutNode, x: number, top: number): number {
    const { w, h } = size(node.id)
    const p: Placed = { id: node.id, x, y: 0, w, h }
    nodes.push(p)
    byId.set(node.id, p)
    if (!node.children.length) {
      p.y = top
      return h
    }
    const cx = x + w + opts.colGap
    let cursor = top
    const first = nodes.length
    node.children.forEach((c, i) => {
      if (i) cursor += opts.rowGap
      cursor += place(c, cx, cursor)
    })
    let band = cursor - top
    const kids = node.children.map((c) => byId.get(c.id)!)
    const mid = (kids[0].y + kids[0].h / 2 + kids[kids.length - 1].y + kids[kids.length - 1].h / 2) / 2
    p.y = mid - h / 2
    // Parent taller than its children's band or sticking out above it: shift the children down.
    const shift = Math.max(0, top - p.y)
    if (shift) {
      for (let i = first; i < nodes.length; i++) nodes[i].y += shift
      p.y += shift
      band += shift
    }
    band = Math.max(band, p.y + h - top)
    for (const k of kids) edges.push({ from: node.id, to: k.id, x1: x + w, y1: p.y + h / 2, x2: k.x, y2: k.y + k.h / 2 })
    return band
  }

  const height = place(root, 0, 0)
  const width = Math.max(...nodes.map((n) => n.x + n.w))
  // Edges were recorded before later shifts of ancestors' subtrees; recompute from final positions.
  for (const e of edges) {
    const a = byId.get(e.from)!
    const b = byId.get(e.to)!
    Object.assign(e, { x1: a.x + a.w, y1: a.y + a.h / 2, x2: b.x, y2: b.y + b.h / 2 })
  }
  return { nodes, edges, width, height }
}

/** Cubic connector from (x1,y1) to (x2,y2), horizontal tangents at both ends. */
export function connector(e: Pick<Edge, 'x1' | 'y1' | 'x2' | 'y2'>): string {
  const dx = (e.x2 - e.x1) / 2
  return `M${e.x1} ${e.y1}C${e.x1 + dx} ${e.y1} ${e.x2 - dx} ${e.y2} ${e.x2} ${e.y2}`
}
