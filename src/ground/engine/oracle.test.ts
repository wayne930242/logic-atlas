import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { FiniteStructure } from '../../logic/structure.ts'
import { partialGrounds, selfGrounding, shortestCycle } from './closure.ts'
import { discern } from './discern.ts'
import type { GroundGraph, GroundSet } from './facts.ts'

/**
 * The fixtures of oracle/ground.py, an independent Python checker written from the definitions (run
 * there, never shipped): discernibility of every ordered pair on random structures, and partial-ground
 * closure, self-grounding and shortest cycles on random ground graphs.
 */

interface PairRow {
  readonly a: string
  readonly b: string
  readonly sharesQualitative: boolean
  readonly propertyDiscernible: boolean
  readonly absolute: boolean
  readonly relative: boolean
  readonly weak: boolean
  readonly irreflexiveWitness: string | null
  readonly allReflexive: boolean
}
interface GraphRow {
  readonly id: string
  readonly n: number
  readonly sets: readonly { readonly grounded: number; readonly members: readonly number[] }[]
  readonly transitive: { readonly selfGrounding: readonly number[]; readonly cycleLength: Readonly<Record<string, number>>; readonly partial: Readonly<Record<string, readonly number[]>> }
  readonly direct: { readonly selfGrounding: readonly number[]; readonly partial: Readonly<Record<string, readonly number[]>> }
}
interface Fixture {
  readonly structures: readonly (Omit<FiniteStructure, 'names'> & { readonly id: string; readonly pairs: readonly PairRow[] })[]
  readonly graphs: readonly GraphRow[]
}

const fixture = JSON.parse(readFileSync(new URL('../../../oracle/fixtures/ground.json', import.meta.url), 'utf8')) as Fixture

/** A ground graph with placeholder facts: closure reads only the sets. */
function graphOf(row: Pick<GraphRow, 'n' | 'sets'>): GroundGraph {
  const sets: GroundSet[] = row.sets.map((s) => ({ grounded: s.grounded, members: [...new Set(s.members)], rule: 'conjunction', partial: false }))
  const groundsOf: number[][] = Array.from({ length: row.n }, () => [])
  sets.forEach((s, k) => groundsOf[s.grounded]?.push(k))
  return { facts: Array.from({ length: row.n }, (_, k) => ({ key: `f${k}`, formula: { op: 'true' }, truth: true })), sets, groundsOf, claimFailures: [], index: new Map() }
}

describe('the ground engine against oracle/ground.py', () => {
  it('has cases of every kind', () => {
    expect([fixture.structures.length, fixture.graphs.length]).toEqual([40, 60])
    const pairs = fixture.structures.flatMap((s) => s.pairs)
    for (const key of ['absolute', 'relative', 'weak', 'allReflexive'] as const) expect(new Set(pairs.map((p) => p[key])), key).toEqual(new Set([true, false]))
    expect(new Set(fixture.graphs.map((g) => g.transitive.selfGrounding.length > 0))).toEqual(new Set([true, false]))
  })

  it.each(fixture.structures.map((s) => [s.id, s] as const))('%s: discernibility of every pair', (_id, s) => {
    const structure: FiniteStructure = { individuals: s.individuals, names: {}, properties: s.properties, relations: s.relations }
    for (const row of s.pairs) {
      const d = discern(structure, row.a, row.b)
      const got = {
        a: row.a,
        b: row.b,
        sharesQualitative: d.sharesQualitative,
        propertyDiscernible: d.propertyDiscernible.holds,
        absolute: d.absolute.holds,
        relative: d.relative.holds,
        weak: d.weak.holds,
        irreflexiveWitness: d.irreflexiveWitness ?? null,
        allReflexive: d.allReflexive,
      }
      expect(got).toEqual(row)
    }
  })

  it.each(fixture.graphs.map((g) => [g.id, g] as const))('%s: closure, self-grounding and cycles', (_id, row) => {
    const g = graphOf(row)
    expect(selfGrounding(g, true)).toEqual(row.transitive.selfGrounding)
    expect(selfGrounding(g, false)).toEqual(row.direct.selfGrounding)
    for (let v = 0; v < row.n; v++) {
      expect([v, partialGrounds(g, v, true)]).toEqual([v, row.transitive.partial[String(v)]])
      expect([v, partialGrounds(g, v, false)]).toEqual([v, row.direct.partial[String(v)]])
    }
    for (const [v, length] of Object.entries(row.transitive.cycleLength)) {
      const cycle = shortestCycle(g, Number(v), true)
      expect([v, (cycle?.length ?? 0) - 1]).toEqual([v, length])
    }
  })
})
