import { describe, expect, it } from 'vitest'
import { getStructureCase } from '../cases/index.ts'
import { parseStructureJson, parthoodModel } from '../data/load.ts'
import type { ParthoodModelDoc } from '../data/schema.ts'
import { analyzeParthood } from '../engine/parthood.ts'
import { hasseLayout } from './hasse-layout.ts'

function laid(id: string) {
  const r = parseStructureJson(getStructureCase(id), 'parthood-model')
  if (!r.ok) throw new Error(JSON.stringify(r.errors))
  const doc = r.doc as ParthoodModelDoc
  return hasseLayout(doc, analyzeParthood(parthoodModel(doc)), () => undefined)
}

const y = (l: ReturnType<typeof laid>, id: string) => l.nodes.find((n) => n.id === id)?.y
const x = (l: ReturnType<typeof laid>, id: string) => l.nodes.find((n) => n.id === id)?.x

describe('Hasse diagrams of the parthood models', () => {
  it('mutual parthood is one horizontal line (Varzi, Fig. 3 left)', () => {
    const l = laid('parthood-mutual')
    expect(l.lines.map((e) => e.kind)).toEqual(['mutual'])
    expect(y(l, 'x')).toBe(y(l, 'y'))
  })

  it('wholes sit above their parts, centred over them; no line between bottle and burger', () => {
    const l = laid('parthood-bottle-burger')
    expect(l.lines.map((e) => `${e.lower}<${e.upper}`)).toEqual(['cap<bottle', 'body<bottle', 'bun<burger', 'patty<burger'])
    expect(y(l, 'bottle')).toBeLessThan(y(l, 'cap') as number)
    expect(x(l, 'bottle')).toBe(((x(l, 'cap') as number) + (x(l, 'body') as number)) / 2)
  })

  it('atoms branch off a descending staircase that ends in an ellipsis (Varzi, Fig. 6)', () => {
    const l = laid('parthood-atoms')
    expect(l.lines).toHaveLength(5)
    expect(['x', 'a', 'y', 'b', 'z', 'c'].map((id) => y(l, id))).toEqual([0, 64, 64, 128, 128, 192])
    expect(l.ellipses.map((e) => e.id)).toEqual(['z'])
  })

  it('two atoms alone have no lines', () => {
    expect(laid('parthood-spheres').lines).toEqual([])
  })
})
