// Model of a parsed `geo` block (docs/spec/embeds.md §4). Plain data, safe to JSON-serialise.
import type { V3 } from './geoVec'

export interface Flags {
  dash?: boolean
  solid?: boolean
  thick?: boolean
  accent?: boolean
}

export type Item =
  | { t: 'seg'; a: string; b: string; f: Flags }
  | { t: 'line' | 'ray'; a: string; b: string; f: Flags }
  | { t: 'poly'; pts: string[]; fill: '' | 'soft' | 'mark'; f: Flags }
  | { t: 'circle'; c: V3; r: number; f: Flags }
  | { t: 'angle'; a: string; b: string; c: string; n: number; f: Flags }
  | { t: 'right'; a: string; h: string; b: string; f: Flags }
  | { t: 'tick'; a: string; b: string; n: number; f: Flags }
  | { t: 'axes'; f: Flags }

/** Round solids: `c` is the base/centre point; `top` the apex (cone) or top centre (cylinder). */
export interface Round {
  kind: 'cone' | 'cylinder' | 'sphere'
  c: string
  top?: string
  r: number
}

export interface Solid {
  kind: string
  verts: string[]
  /** Edges drawn for polyhedra. */
  edges: [string, string][]
  /** Faces as vertex-name lists (convex, planar). Empty for round solids. */
  faces: string[][]
  round?: Round
}

export interface View {
  /** Depth scale (0.5 = half). */
  k: number
  /** Angle of the depth axis in degrees. */
  angle: number
}

export interface GeoModel {
  is3d: boolean
  view: View
  points: Record<string, V3>
  /** Point names in definition order. */
  order: string[]
  hidden: string[]
  solids: Solid[]
  items: Item[]
  caption: string
  nodot: boolean
}
