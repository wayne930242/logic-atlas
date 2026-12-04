import { arrowHead } from '../../../components/graph/signal-shapes.ts'
import { textWidth } from '../../../components/text/text-measure.ts'
import type { GroundingStructureDoc } from '../data/schema.ts'
import { nodeSymbol, placeLayered } from './layered-layout.ts'

/**
 * Where a grounding structure's pieces sit, in its source's notation. Grounded nodes are above their
 * grounds. `lines` (Dixon, Fig. 16.2): dots with their names to the right, a line down from a node to
 * each node that grounds it — solid (full), dashed (partial), dotted (properly partial) — and a solid
 * line to a box around the members of a joint full ground. `arrows` (Bevan, Figs 1–2): the names are
 * the nodes and an arrow runs up from a ground to what it grounds; priority orders are dashed or dotted
 * ties. A tail is an ellipsis continuing the line into it; its self-reference is not drawn.
 */

export interface PlacedNode {
  readonly id: string
  readonly row: number
  readonly x: number
  readonly y: number
  readonly tail: boolean
  readonly symbol: ReturnType<typeof nodeSymbol>
  /** In Dixon's notation the name sits left of a dot whose lines run up to the right (his b, b₀, b₁). */
  readonly labelLeft: boolean
  /** In Dixon's notation, how far the name's near edge sits from the dot: past the box ends for a box member. */
  readonly labelGap: number
}

export interface PlacedLink {
  readonly key: string
  readonly kind: 'full' | 'partial' | 'proper' | 'arrow'
  /** The grounded node. */
  readonly from: string
  /** The ground. */
  readonly to: string
  readonly path: string
  readonly head?: string
}

export interface PlacedBox {
  readonly key: string
  readonly grounded: string
  readonly members: readonly string[]
  /** The box outline. */
  readonly path: string
  /** The solid line from the grounded node to the box. */
  readonly link: string
}

export interface PlacedTie {
  readonly key: string
  readonly order: string
  readonly style: 'dashed' | 'dotted'
  readonly a: string
  readonly b: string
  readonly path: string
}

export interface PlacedTail {
  readonly id: string
  readonly dots: readonly { readonly x: number; readonly y: number }[]
}

export interface GroundingLayout {
  readonly width: number
  readonly viewBox: string
  readonly nodes: readonly PlacedNode[]
  readonly links: readonly PlacedLink[]
  readonly boxes: readonly PlacedBox[]
  readonly ties: readonly PlacedTie[]
  readonly tails: readonly PlacedTail[]
}

export const DOT_R = 3.5
const FONT = 15
const BOX = 9
const LABEL_GAP = 7
/** Clears a box's corners (at most BOX·√2 from a member) with a little room. */
const BOXED_LABEL_GAP = Math.ceil(BOX * Math.SQRT2) + 5
const SPACING = { lines: { col: 56, row: 44 }, arrows: { col: 72, row: 54 } } as const

type Point = { readonly x: number; readonly y: number }

const f = (n: number) => Number(n.toFixed(1))
const line = (a: Point, b: Point) => `M${f(a.x)} ${f(a.y)}L${f(b.x)} ${f(b.y)}`

/** `a` moved `d` towards `b`. */
function toward(a: Point, b: Point, d: number): Point {
  const len = Math.hypot(b.x - a.x, b.y - a.y) || 1
  return { x: a.x + ((b.x - a.x) / len) * d, y: a.y + ((b.y - a.y) / len) * d }
}

export function groundingLayout(doc: GroundingStructureDoc): GroundingLayout {
  const ids = [...doc.nodes.map((n) => n.id), ...doc.tails]
  const tails = new Set(doc.tails)
  const links: [string, string][] = []
  for (const g of doc.full) for (const m of g.by) if (m !== g.grounded) links.push([g.grounded, m])
  for (const p of doc.partial) if (p.by !== p.grounded) links.push([p.grounded, p.by])
  const { row, col } = placeLayered({ nodes: ids, links, columns: doc.columns, rows: doc.rows })
  const space = SPACING[doc.notation]
  const symbolOf = new Map(doc.nodes.map((n) => [n.id, nodeSymbol(n.symbol ?? n.id)]))
  const nodes: PlacedNode[] = ids.map((id) => ({
    id,
    row: row.get(id) ?? 0,
    x: (col.get(id) ?? 0) * space.col,
    y: (row.get(id) ?? 0) * space.row,
    tail: tails.has(id),
    symbol: symbolOf.get(id) ?? nodeSymbol(''),
    labelLeft: false,
    labelGap: LABEL_GAP,
  }))
  const arrows = doc.notation === 'arrows'
  if (!arrows) {
    for (const n of nodes) {
      const ups = links.filter(([, lower]) => lower === n.id).map(([upper]) => nodes.find((m) => m.id === upper)?.x ?? n.x)
      if (ups.length > 0 && ups.reduce((a, b) => a + b, 0) / ups.length > n.x + 1) (n as { labelLeft: boolean }).labelLeft = true
    }
    // A box around a joint ground runs past its members; their names move out beyond its corners (Dixon's b in S₂).
    const boxed = new Set(doc.full.filter((g) => g.by.length > 1 && !g.by.includes(g.grounded)).flatMap((g) => g.by))
    for (const n of nodes) if (boxed.has(n.id)) (n as { labelGap: number }).labelGap = BOXED_LABEL_GAP
  }
  const at = new Map(nodes.map((n) => [n.id, n]))
  // How far a line stops short of a node: a dot in Dixon's notation, a name in Bevan's, an ellipsis for a tail.
  const clearance = (id: string) => (tails.has(id) ? 10 : arrows ? 12 : 0)
  const segment = (upper: string, lower: string): [Point, Point] => {
    const a = at.get(upper) as Point
    const b = at.get(lower) as Point
    return [toward(a, b, clearance(upper)), toward(b, a, clearance(lower))]
  }
  const out: PlacedLink[] = []
  const boxes: PlacedBox[] = []
  doc.full.forEach((g, k) => {
    const by = g.by.filter((m) => m !== g.grounded)
    if (by.length !== g.by.length) return
    if (by.length === 1) {
      const lower = by[0] as string
      // Between two tails the ground stands for the pattern (each a_n by its b_n): no line, like a tail's self-reference.
      if (tails.has(g.grounded) && tails.has(lower)) return
      // Dixon draws no line from a ground to the ellipsis of a sequence it grounds (b in S₁); Bevan's arrows do reach it.
      if (!arrows && tails.has(g.grounded)) return
      const [top, bottom] = segment(g.grounded, lower)
      if (arrows) out.push({ key: `full${k}`, kind: 'arrow', from: g.grounded, to: lower, path: line(bottom, top), head: arrowHead(top, top.x - bottom.x, top.y - bottom.y) })
      else out.push({ key: `full${k}`, kind: 'full', from: g.grounded, to: lower, path: line(top, bottom) })
      return
    }
    boxes.push(jointBox(`box${k}`, g.grounded, by, at))
  })
  doc.partial.forEach((p, k) => {
    if (p.by === p.grounded) return
    const [top, bottom] = segment(p.grounded, p.by)
    out.push({ key: `partial${k}`, kind: p.proper ? 'proper' : 'partial', from: p.grounded, to: p.by, path: line(top, bottom) })
  })
  const ties: PlacedTie[] = doc.priorities.flatMap((o) =>
    o.ties.map(([a, b], k) => {
      const pa = at.get(a) as Point
      const pb = at.get(b) as Point
      return { key: `${o.id}-${k}`, order: o.id, style: o.style, a, b, path: line(toward(pa, pb, 14), toward(pb, pa, 14)) }
    }),
  )
  const placedTails: PlacedTail[] = doc.tails.map((id) => {
    const p = at.get(id) as Point
    // The ellipsis continues the line from its first drawn neighbour above; under a tail, the diagonal down to the right.
    const parent = links.find(([upper, lower]) => lower === id && !tails.has(upper))?.[0]
    const from = parent === undefined ? { x: p.x - 1, y: p.y - 1 } : (at.get(parent) as Point)
    const len = Math.hypot(p.x - from.x, p.y - from.y) || 1
    const u = { x: (p.x - from.x) / len, y: (p.y - from.y) / len }
    return { id, dots: [-5, 0, 5].map((d) => ({ x: f(p.x + u.x * d), y: f(p.y + u.y * d) })) }
  })
  const labelBox = (n: PlacedNode) => {
    const w = textWidth(n.symbol.text, FONT)
    if (arrows) return [n.x - w / 2, n.x + w / 2, n.y - 12, n.y + 8]
    return n.labelLeft ? [n.x - n.labelGap - 1 - w, n.x + DOT_R, n.y - 22, n.y + DOT_R] : [n.x - DOT_R, n.x + n.labelGap + 1 + w, n.y - 22, n.y + DOT_R]
  }
  const boxes4 = nodes.filter((n) => !n.tail).map(labelBox)
  const xs = [...boxes4.flatMap((b) => [b[0] as number, b[1] as number]), ...placedTails.flatMap((t) => t.dots.map((d) => d.x))]
  const ys = [...boxes4.flatMap((b) => [b[2] as number, b[3] as number]), ...placedTails.flatMap((t) => t.dots.map((d) => d.y))]
  const pad = 14
  const minX = Math.min(...xs) - pad
  const minY = Math.min(...ys) - pad
  const width = Math.max(...xs) + pad - minX
  const height = Math.max(...ys) + pad - minY
  return { width: Math.round(width), viewBox: `${f(minX)} ${f(minY)} ${f(width)} ${f(height)}`, nodes, links: out, boxes, ties, tails: placedTails }
}

/**
 * A box around a joint full ground: a rectangle along the two members farthest apart, and the line
 * from the grounded node to it — straight down when the box passes under the node, else to its middle
 * (Dixon's a₀ and a₁ in S₂).
 */
function jointBox(key: string, grounded: string, members: readonly string[], at: ReadonlyMap<string, Point>): PlacedBox {
  const points = members.map((m) => at.get(m) as Point)
  let [p, q] = [points[0] as Point, points[1] as Point]
  for (const a of points) for (const b of points) if (Math.hypot(b.x - a.x, b.y - a.y) > Math.hypot(q.x - p.x, q.y - p.y)) [p, q] = [a, b]
  const len = Math.hypot(q.x - p.x, q.y - p.y) || 1
  const u = { x: (q.x - p.x) / len, y: (q.y - p.y) / len }
  const n = { x: -u.y, y: u.x }
  const corner = (s: number, t: number) => ({ x: p.x + u.x * s + n.x * t, y: p.y + u.y * s + n.y * t })
  const outline = [corner(-BOX, -BOX), corner(len + BOX, -BOX), corner(len + BOX, BOX), corner(-BOX, BOX)]
  const path = `M${outline.map((c) => `${f(c.x)} ${f(c.y)}`).join('L')}Z`
  const g = at.get(grounded) as Point
  const t = Math.abs(q.x - p.x) < 1 ? -1 : (g.x - p.x) / (q.x - p.x)
  const onAxis = t > 0.15 && t < 0.85 ? { x: g.x, y: p.y + (q.y - p.y) * t } : { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }
  // Stop at the box's edge on the node's side.
  const side = (g.x - onAxis.x) * n.x + (g.y - onAxis.y) * n.y >= 0 ? 1 : -1
  const edge = onAxis.x === g.x ? { x: g.x, y: onAxis.y - BOX / Math.abs(u.x || 1) } : { x: onAxis.x + n.x * BOX * side, y: onAxis.y + n.y * BOX * side }
  return { key, grounded, members, path, link: line(g, edge) }
}
