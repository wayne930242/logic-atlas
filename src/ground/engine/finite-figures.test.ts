import { describe, expect, it } from 'vitest'
import * as ground from '../pairing/index.ts'
import * as cases from '../pairing/cases/index.ts'

const expected = [
  { n: 3, maximal: ['x,y|z', 'x|y,z'] },
  { n: 5, maximal: ['w,x|y,z', 'w|x,y|z'] },
  { n: 10, maximal: ['x,y₁,y₂|z', 'x,y₁|y₂,z', 'x,y₂|y₁,z', 'x|y₁,y₂,z'] },
]

describe('Williamson: equivalences contained in M', () => {
  it.each(expected.map((v, i) => ({ ...v, i })))('has $n partitions and precisely the published maximal relations', ({ n, maximal, i }) => {
    const result = ground.classifications(cases.matchingCases[i]!)
    expect(result).toHaveLength(n)
    expect(
      result
        .filter((p) => p.maximal)
        .map((p) => p.blocks.map((b) => b.join(',')).join('|'))
        .sort(),
    ).toEqual(maximal.sort())
    expect(new Set(result.map((p) => JSON.stringify(p.blocks))).size).toBe(n)
    for (const p of result) {
      const covers = result.flatMap((q, j) =>
        q.blocks.length === p.blocks.length - 1 && p.blocks.every((b) => q.blocks.some((c) => b.every((x) => c.includes(x)))) ? [j] : [],
      )
      expect(p.coarser).toEqual(covers)
      expect(p.maximal).toBe(!covers.length)
    }
  })
  it('puts listed partitions first within their row, in the listed order', () => {
    const doc = cases.matchingCases[1]!
    const row = (order?: typeof doc.order) => ground.classifications(doc, false, order).filter((p) => p.blocks.length === 3).map((p) => p.blocks.map((b) => b.join(',')).join('|'))
    expect(row(doc.order)).toEqual(['w|x,y|z', 'w,x|y|z', 'w|x|y,z'])
    expect(row([[['z'], ['y', 'x'], ['w']]])[0]).toBe('w|x,y|z')
  })
  it('reports input it cannot draw as problems, with codes', () => {
    const codes = (ps: readonly { code: string }[]) => ps.map((p) => p.code)
    expect(codes(ground.matchingProblems({ items: [...'abcdefg'], edges: [['a', 'h']] }))).toEqual(['item-count', 'unknown-endpoint'])
    expect(codes(ground.matchingProblems({ items: ['x', 'y'], edges: [] }, [[['x']]]))).toEqual(['unknown-partition'])
    expect(codes(ground.correspondenceProblems({ left: ['a', 'a'], right: ['b'], pairs: [['a', 'c']] }))).toEqual(['duplicate-member', 'pair-outside'])
    expect(codes(ground.correspondenceProblems({ left: ['a'], right: ['b', 'c'], pairs: [['a', 'b']] }, ['a', 'd']))).toEqual(['remove-outside', 'remove-needs-bijection'])
    for (const doc of [...cases.matchingCases]) expect(ground.matchingProblems(doc, doc.order)).toEqual([])
    for (const doc of cases.correspondenceCases) expect(ground.correspondenceProblems(doc, doc.remove)).toEqual([])
  })
  it('enumerates the six-item complete graph exactly once per partition, and rejects seven items', () => {
    const items = [...'abcdef']
    const edges = items.flatMap((x, i) => items.slice(i + 1).map((y) => [x, y] as const))
    expect(ground.classifications({ items, edges })).toHaveLength(203)
    expect(() => ground.classifications({ items: [...items, 'g'], edges })).toThrow(RangeError)
  })
})

describe('a witness between two concepts', () => {
  it('checks uniqueness on each side as well as total coverage', () => {
    const good = {
      left: ['a', 'b'],
      right: ['a', 'c'],
      pairs: [
        ['a', 'a'],
        ['b', 'c'],
        ['a', 'a'],
      ] as const,
    }
    expect(ground.checkCorrespondence(good)).toMatchObject({ functional: true, injective: true, bijection: true, issues: [] })
    const bad = {
      ...good,
      pairs: [
        ['a', 'a'],
        ['a', 'c'],
        ['b', 'a'],
      ] as const,
    }
    expect(ground.checkCorrespondence(bad)).toMatchObject({
      functional: false,
      injective: false,
      bijection: false,
      issues: [
        { side: 'left', element: 'a', degree: 2 },
        { side: 'right', element: 'a', degree: 2 },
      ],
    })
    expect(ground.checkCorrespondence({ ...good, pairs: [['a', 'c']] }).issues).toEqual([
      { side: 'left', element: 'b', degree: 0 },
      { side: 'right', element: 'a', degree: 0 },
    ])
    expect(ground.checkCorrespondence({ left: [], right: [], pairs: [] }).bijection).toBe(true)
  })
  it('removes an arbitrary x and y, not necessarily R-partners (Fig. 3)', () => {
    for (const [x, y] of [
      ['a', 'e'],
      ['b', 'e'],
    ] as const) {
      const reduced = ground.removeCorrespondents(
        {
          left: ['a', 'b'],
          right: ['e', 'f'],
          pairs: [
            ['a', 'e'],
            ['b', 'f'],
          ],
        },
        [x, y],
      )
      expect(reduced.pairs).toEqual([[x === 'a' ? 'b' : 'a', 'f']])
      expect(ground.checkCorrespondence(reduced).bijection).toBe(true)
    }
  })
})

it('counts particle allocations by orbits, with exclusion only for FD', () => {
  const orbits = (['MB', 'BE', 'FD'] as const).map((rule) => ground.particleOrbits(rule))
  expect(orbits.map((o) => o.length)).toEqual([4, 3, 1])
  expect(orbits.map((o) => o.map((orbit) => orbit.length).sort())).toEqual([[1, 1, 1, 1], [1, 1, 2], [2]])
  expect(orbits[2]![0]).toEqual([
    [0, 1],
    [1, 0],
  ])
})
