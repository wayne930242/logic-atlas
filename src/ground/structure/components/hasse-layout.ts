import { textWidth } from '../../../components/text/text-measure.ts'
import type { ParthoodModelDoc } from '../data/schema.ts'
import type { ParthoodReport } from '../engine/parthood.ts'
import { nodeSymbol, placeLayered } from './layered-layout.ts'

/**
 * A parthood model as Varzi draws it (SEP "Mereology", Fig. 2 caption): dots, straight lines for the
 * covers of transitive parthood with the part below the whole, a horizontal line for mutual parthood
 * (Fig. 3 left), and an ellipsis under an individual whose branching repeats (Fig. 6). Reflexive and
 * implied lines are left out (the transitive reduction).
 */

export interface HasseNode {
  readonly id: string
  readonly x: number
  readonly y: number
  /** A symbol (italic, a₀) or a word label. */
  readonly symbol?: ReturnType<typeof nodeSymbol>
  readonly word?: string
  readonly width: number
  /** The name sits left of a dot whose lines run up to the right (Varzi's atoms in Fig. 6). */
  readonly labelLeft: boolean
}

export interface HasseLine {
  readonly key: string
  readonly kind: 'cover' | 'mutual'
  /** The part (for a cover) and the whole. */
  readonly lower: string
  readonly upper: string
  readonly path: string
}

export interface HasseLayout {
  readonly width: number
  readonly viewBox: string
  readonly nodes: readonly HasseNode[]
  readonly lines: readonly HasseLine[]
  readonly ellipses: readonly { readonly id: string; readonly dots: readonly { readonly x: number; readonly y: number }[] }[]
}

export const HASSE_DOT = 4
const COL = 64
const ROW = 64
const FONT = 15

const f = (n: number) => Number(n.toFixed(1))

export function hasseLayout(doc: ParthoodModelDoc, report: ParthoodReport, word: (id: string) => string | undefined): HasseLayout {
  const ids = doc.individuals.map((o) => o.id)
  const { covers, mutual } = report.reduction
  const { row, col } = placeLayered({ nodes: ids, links: covers.map(([part, whole]) => [whole, part] as const), same: mutual, columns: doc.columns })
  const nodes: HasseNode[] = doc.individuals.map((o) => {
    const w = word(o.id)
    const symbol = w === undefined ? nodeSymbol(o.symbol ?? o.id) : undefined
    const x = (col.get(o.id) ?? 0) * COL
    const ups = covers.filter(([part]) => part === o.id).map(([, whole]) => (col.get(whole) ?? 0) * COL)
    const labelLeft = ups.length > 0 && ups.reduce((a, b) => a + b, 0) / ups.length > x + 1
    return { id: o.id, x, y: (row.get(o.id) ?? 0) * ROW, ...(symbol ? { symbol } : { word: w }), width: textWidth(w ?? symbol?.text ?? '', FONT), labelLeft }
  })
  const at = new Map(nodes.map((n) => [n.id, n]))
  const path = (a: string, b: string) => {
    const p = at.get(a) as HasseNode
    const q = at.get(b) as HasseNode
    return `M${f(p.x)} ${f(p.y)}L${f(q.x)} ${f(q.y)}`
  }
  const lines: HasseLine[] = [
    ...covers.map(([part, whole]) => ({ key: `c-${part}-${whole}`, kind: 'cover' as const, lower: part, upper: whole, path: path(part, whole) })),
    ...mutual.map(([a, b]) => ({ key: `m-${a}-${b}`, kind: 'mutual' as const, lower: a, upper: b, path: path(a, b) })),
  ]
  const ellipses = doc.continues.map((id) => {
    const n = at.get(id) as HasseNode
    return { id, dots: [18, 24, 30].map((d) => ({ x: f(n.x + d * 0.7), y: f(n.y + d * 0.7) })) }
  })
  const xs = [...nodes.flatMap((n) => (n.labelLeft ? [n.x - 13 - n.width, n.x + HASSE_DOT] : [n.x - HASSE_DOT, n.x + 13 + n.width])), ...ellipses.flatMap((e) => e.dots.map((d) => d.x))]
  const ys = [...nodes.flatMap((n) => [n.y - 16, n.y + HASSE_DOT + 6]), ...ellipses.flatMap((e) => e.dots.map((d) => d.y))]
  const pad = 12
  const minX = Math.min(...xs) - pad
  const minY = Math.min(...ys) - pad
  const width = Math.max(...xs) + pad - minX
  const height = Math.max(...ys) + pad - minY
  return { width: Math.round(width), viewBox: `${f(minX)} ${f(minY)} ${f(width)} ${f(height)}`, nodes, lines, ellipses }
}
