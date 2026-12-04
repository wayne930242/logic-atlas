import { describe, expect, it } from 'vitest'
import { getStructureCase } from '../cases/index.ts'
import { parseStructureJson } from '../data/load.ts'
import type { GroundingStructureDoc } from '../data/schema.ts'
import { groundingLayout } from './grounding-layout.ts'

function laid(id: string) {
  const r = parseStructureJson(getStructureCase(id), 'grounding-structure')
  if (!r.ok) throw new Error(JSON.stringify(r.errors))
  return groundingLayout(r.doc as GroundingStructureDoc)
}

const kinds = (l: ReturnType<typeof laid>) => l.links.map((e) => `${e.from}-${e.to}:${e.kind}`)
const row = (l: ReturnType<typeof laid>, id: string) => l.nodes.find((n) => n.id === id)?.row

describe('Dixon’s Fig. 16.2 laid out', () => {
  it('S1: solid lines from each a_n down to a_{n+1} and to b; no boxes, no line from b to the ellipsis', () => {
    const l = laid('dixon-s1')
    expect(kinds(l)).toEqual(['a0-a1:full', 'a1-a2:full', 'a2-a3:full', 'a3-at:full', 'a0-b:full', 'a1-b:full', 'a2-b:full', 'a3-b:full'])
    expect(l.boxes).toEqual([])
    expect(row(l, 'a0')).toBe(0)
    expect(row(l, 'at')).toBe(4)
    expect(row(l, 'b')).toBe(5)
    expect(l.tails.map((t) => t.id)).toEqual(['at'])
  })

  it('S2: a box around each joint ground {a_{n+1}, b}, dashed partial and dotted properly partial lines', () => {
    const l = laid('dixon-s2')
    expect(l.boxes.map((b) => `${b.grounded}<${b.members.join(',')}`)).toEqual(['a0<a1,b', 'a1<a2,b', 'a2<a3,b', 'a3<at,b'])
    expect(kinds(l)).toEqual(['a0-a1:partial', 'a1-a2:partial', 'a2-a3:partial', 'a3-at:partial', 'a0-b:proper', 'a1-b:proper'])
    // Each box is linked from the node it grounds, by a solid line ending at the box.
    expect(l.boxes.every((b) => b.link.startsWith('M'))).toBe(true)
  })

  it('S2: the names of box members sit beyond the box corners', () => {
    const l = laid('dixon-s2')
    const corners = l.boxes.flatMap((b) => [...b.path.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map((m) => ({ x: Number(m[1]), y: Number(m[2]) })))
    for (const id of ['b', 'a1']) {
      const n = l.nodes.find((m) => m.id === id) as (typeof l.nodes)[number]
      // The name's near edge, on its baseline 7 above the dot: no corner of a box around n is closer to the dot.
      const near = { x: n.x + (n.labelLeft ? -n.labelGap : n.labelGap), y: n.y - 7 }
      const own = corners.filter((c) => Math.hypot(c.x - n.x, c.y - n.y) < 20)
      expect(own.length).toBeGreaterThan(0)
      for (const c of own) expect(Math.hypot(c.x - n.x, c.y - n.y)).toBeLessThan(Math.hypot(near.x - n.x, near.y - n.y))
    }
  })

  it('S3: a tree of solid lines; each b_n one row below a_n, beside a_{n+1}', () => {
    const l = laid('dixon-s3')
    expect(l.boxes).toEqual([])
    expect(kinds(l).every((k) => k.endsWith(':full'))).toBe(true)
    // The tail's ground by the b tail stands for the pattern and draws no line.
    expect(kinds(l)).toHaveLength(6)
    expect(['a0', 'b0', 'a1', 'b1', 'a2', 'b2'].map((id) => row(l, id))).toEqual([0, 1, 1, 2, 2, 3])
    expect(l.tails.map((t) => t.id)).toEqual(['at', 'bt'])
  })
})

describe('Bevan’s Figs 1–2 laid out', () => {
  it('H: arrows up from each ground, c below both tails, two priority orders as dashed and dotted ties', () => {
    const l = laid('bevan-h')
    expect(l.links.every((e) => e.kind === 'arrow' && e.head !== undefined)).toBe(true)
    expect(l.links).toHaveLength(8)
    expect(row(l, 'c')).toBe(4)
    expect(l.ties.map((t) => `${t.order}:${t.style}`)).toEqual(['R1:dashed', 'R1:dashed', 'R1:dashed', 'R2:dotted', 'R2:dotted', 'R2:dotted'])
  })

  it('J: b sits beside the regress, just above a', () => {
    const l = laid('bevan-j')
    expect(row(l, 'a')).toBe(4)
    expect(row(l, 'b')).toBe(3)
  })
})
