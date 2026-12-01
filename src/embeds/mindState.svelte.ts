// Shared state of one mind map (inline view and its fullscreen view use the same instance).
import { SvelteSet } from 'svelte/reactivity'
import type { MindNode, MindmapModel } from '../core/embeds/mindmap'
import type { LayoutNode } from '../core/embeds/mindmapLayout'

const ALL_OPEN_MAX = 25
const MASK_FROM_DEPTH = 2

function walk(node: MindNode, fn: (n: MindNode) => void) {
  fn(node)
  node.children.forEach((c) => walk(c, fn))
}

export class MindState {
  collapsed = new SvelteSet<string>()
  revealed = new SvelteSet<string>()
  mask = $state(false)
  /** Time of the last Mở hết / Thu gọn: the map view re-centres its root while the layout settles. */
  recentre = $state(0)
  readonly byId = new Map<string, MindNode>()
  readonly maskable: string[] = []

  constructor(readonly model: MindmapModel) {
    walk(model.root, (n) => {
      this.byId.set(n.id, n)
      if (n.depth >= MASK_FROM_DEPTH) this.maskable.push(n.id)
    })
    // Expanded to depth 2 (everything when small).
    if (model.count > ALL_OPEN_MAX) this.collapseFrom(2)
  }

  /** Collapses every node at `depth` or deeper that has children. */
  collapseFrom(depth: number) {
    this.recentre = performance.now()
    this.collapsed.clear()
    walk(this.model.root, (n) => n.depth >= depth && n.children.length && this.collapsed.add(n.id))
  }

  expandAll = () => {
    this.recentre = performance.now()
    this.collapsed.clear()
  }

  toggle(id: string): boolean {
    const open = this.collapsed.has(id)
    if (open) this.collapsed.delete(id)
    else this.collapsed.add(id)
    return open
  }

  isMasked = (n: MindNode): boolean => this.mask && n.depth >= MASK_FROM_DEPTH && !this.revealed.has(n.id)

  setMask(on: boolean) {
    this.mask = on
    this.revealed.clear()
  }

  /** Number of descendants hidden under a collapsed node. */
  hiddenCount(n: MindNode): number {
    let k = -1
    walk(n, () => k++)
    return k
  }

  /** Visible tree for the layout (collapsed nodes keep no children). */
  visible(n: MindNode = this.model.root): LayoutNode {
    return { id: n.id, children: this.collapsed.has(n.id) ? [] : n.children.map((c) => this.visible(c)) }
  }
}
