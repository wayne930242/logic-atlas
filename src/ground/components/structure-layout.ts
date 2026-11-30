import { arrowHead } from '../../components/graph/signal-shapes.ts'
import { textWidth } from '../../components/text/text-measure.ts'

/**
 * Where a structure's pieces sit: individuals as discs in a row (a circle past four), each with its
 * name and the properties it has listed under it, and relations as edges between them, labelled on the
 * edge. A symmetric pair is one edge without heads; a pair R holds of one way only has a head; a
 * reflexive pair is a loop above the disc, marked with the relation's symbol. Several relations between the same two individuals bow apart.
 */

export interface LayoutInput {
  readonly individuals: readonly { readonly id: string; readonly symbol: string; readonly name: string; readonly properties: readonly { readonly label: string; readonly qualitative: boolean }[] }[]
  readonly relations: readonly { readonly id: string; readonly symbol: string; readonly label: string; readonly pairs: readonly (readonly [string, string])[] }[]
}

export interface PlacedIndividual {
  readonly id: string
  readonly cx: number
  readonly cy: number
  readonly symbol: string
  readonly name: string
  readonly lines: readonly { readonly text: string; readonly qualitative: boolean; readonly y: number; readonly w: number }[]
}

export interface PlacedEdge {
  readonly key: string
  readonly relation: string
  readonly from: string
  readonly to: string
  readonly path: string
  readonly heads: readonly string[]
  readonly label: { readonly x: number; readonly y: number; readonly text: string; readonly w: number }
}

export interface StructureLayout {
  readonly width: number
  readonly height: number
  readonly viewBox: string
  readonly individuals: readonly PlacedIndividual[]
  readonly edges: readonly PlacedEdge[]
}

export const DISC_R = 20
const FONT = 13
const LINE = 17
const SPACING = 200
const LOOP = 34

function centres(n: number, spacing: number): { x: number; y: number }[] {
  if (n <= 4) return Array.from({ length: n }, (_, k) => ({ x: k * spacing, y: 0 }))
  const r = (spacing * n) / (2 * Math.PI)
  return Array.from({ length: n }, (_, k) => ({ x: r * Math.cos((2 * Math.PI * k) / n - Math.PI / 2), y: r * Math.sin((2 * Math.PI * k) / n - Math.PI / 2) }))
}

export function layoutStructure(input: LayoutInput): StructureLayout {
  const spacing = Math.max(SPACING, ...input.relations.map(r => textWidth(r.label, FONT - 1) + 2 * DISC_R + 34), ...input.individuals.flatMap(o => o.properties.map(p => textWidth(p.label, FONT - 1) + 24)))
  const pos = centres(input.individuals.length, spacing)
  const at = new Map(input.individuals.map((o, k) => [o.id, pos[k] as { x: number; y: number }]))
  const individuals: PlacedIndividual[] = input.individuals.map((o, k) => {
    const c = pos[k] as { x: number; y: number }
    const lines = o.properties.map((p, j) => ({ text: p.label, qualitative: p.qualitative, y: c.y + DISC_R + 2 * LINE + j * LINE, w: textWidth(p.label, FONT - 1) + 10 }))
    return { id: o.id, cx: c.x, cy: c.y, symbol: o.symbol, name: o.name, lines }
  })
  // One edge per relation and unordered pair; bows are numbered per unordered pair.
  const bows = new Map<string, number>()
  const edges: PlacedEdge[] = []
  for (const r of input.relations) {
    const has = new Set(r.pairs.map(([a, b]) => `${a}\u0000${b}`))
    const done = new Set<string>()
    for (const [a, b] of r.pairs) {
      const pa = at.get(a)
      const pb = at.get(b)
      if (pa === undefined || pb === undefined) continue
      const w = textWidth(r.label, FONT - 1) + 12
      if (a === b) {
        const key = `${r.id}:${a}`
        if (done.has(key)) continue
        done.add(key)
        const n = bows.get(`${a}\u0000${a}`) ?? 0
        bows.set(`${a}\u0000${a}`, n + 1)
        const h = LOOP + n * 22
        const path = `M${pa.x - 8} ${pa.y - DISC_R + 2}C${pa.x - 26} ${pa.y - DISC_R - h} ${pa.x + 26} ${pa.y - DISC_R - h} ${pa.x + 8} ${pa.y - DISC_R + 2}`
        // A loop carries the symbol only: the full label is on the relation's other edges or in the legend.
        const lw = textWidth(r.symbol, FONT - 1) + 12
        edges.push({ key, relation: r.id, from: a, to: a, path, heads: [arrowHead({ x: pa.x + 8, y: pa.y - DISC_R + 2 }, -6, 14)], label: { x: pa.x, y: pa.y - DISC_R - h * 0.75, text: r.symbol, w: lw } })
        continue
      }
      const pair = a < b ? `${a}\u0000${b}` : `${b}\u0000${a}`
      const key = `${r.id}:${pair}`
      if (done.has(key)) continue
      done.add(key)
      const both = has.has(`${b}\u0000${a}`)
      const n = bows.get(pair) ?? 0
      bows.set(pair, n + 1)
      const dx = pb.x - pa.x
      const dy = pb.y - pa.y
      const d = Math.hypot(dx, dy) || 1
      const ux = dx / d
      const uy = dy / d
      const bend = n === 0 ? 0 : (n % 2 === 1 ? -1 : 1) * Math.ceil(n / 2) * 30
      const start = { x: pa.x + ux * DISC_R, y: pa.y + uy * DISC_R }
      const end = { x: pb.x - ux * (DISC_R + 1), y: pb.y - uy * (DISC_R + 1) }
      const mid = { x: (start.x + end.x) / 2 - uy * bend, y: (start.y + end.y) / 2 + ux * bend }
      const path = bend === 0 ? `M${start.x} ${start.y}L${end.x} ${end.y}` : `M${start.x} ${start.y}Q${2 * mid.x - (start.x + end.x) / 2} ${2 * mid.y - (start.y + end.y) / 2} ${end.x} ${end.y}`
      const heads = both ? [] : [arrowHead(end, end.x - mid.x, end.y - mid.y)]
      edges.push({ key, relation: r.id, from: a, to: b, path, heads, label: { x: mid.x, y: mid.y, text: r.label, w } })
    }
  }
  const xs = [...individuals.flatMap((o) => [o.cx - DISC_R, o.cx + DISC_R, ...o.lines.map((l) => o.cx - l.w / 2), ...o.lines.map((l) => o.cx + l.w / 2), o.cx - textWidth(o.name, FONT) / 2, o.cx + textWidth(o.name, FONT) / 2]), ...edges.flatMap((e) => [e.label.x - e.label.w / 2, e.label.x + e.label.w / 2])]
  const ys = [...individuals.flatMap((o) => [o.cy - DISC_R, o.cy + DISC_R + LINE + 4, ...o.lines.map((l) => l.y + 5)]), ...edges.flatMap((e) => [e.label.y - 10, e.label.y + 10])]
  const pad = 8
  const minX = Math.min(...xs) - pad
  const minY = Math.min(...ys) - pad
  const width = Math.max(...xs) + pad - minX
  const height = Math.max(...ys) + pad - minY
  return { width: Math.round(width), height: Math.round(height), viewBox: `${minX.toFixed(1)} ${minY.toFixed(1)} ${width.toFixed(1)} ${height.toFixed(1)}`, individuals, edges }
}
