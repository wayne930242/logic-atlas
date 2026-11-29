import { describe, expect, it } from 'vitest'
import { checkRelation } from '../../logic/relations.ts'
import type { FiniteStructure } from '../../logic/structure.ts'
import { automorphisms, checkStructure, haecceities, sameOrbit } from '../../logic/structure.ts'
import { chainRows, partialGrounds, selfGrounding, shortestCycle } from './closure.ts'
import { discern } from './discern.ts'
import { groundProblemOf } from './errors.ts'
import { holds, interpretation } from './evaluate.ts'
import type { GroundGraph } from './facts.ts'
import { factKey } from './formula.ts'
import type { Premises } from './premises.ts'
import { applySettings, defaultPremises } from './premises.ts'
import { printFact } from './print.ts'
import type { Vocabulary } from './resolve.ts'
import { BUILTIN_DEFS, resolveFormula } from './resolve.ts'
import { parseRaw } from './syntax.ts'

const vocab: Vocabulary = {
  names: new Set(['a', 'b', 'c']),
  properties: new Set(['F', 'G']),
  relations: new Set(['R']),
  defs: new Map(BUILTIN_DEFS.map((d) => [d.name, d])),
}
const space = { defs: { Irr: { variants: ['conditional', 'negation'], default: 'conditional' } }, claims: {} }
const premises: Premises = defaultPremises(space)
const f = (src: string, p: Premises = premises) => resolveFormula(src, vocab, p)

function codeOf(thunk: () => unknown): string | undefined {
  try {
    thunk()
  } catch (error) {
    return groundProblemOf(error)?.code
  }
  return undefined
}

describe('the authoring syntax', () => {
  it('reads ASCII and Unicode alike', () => {
    expect(parseRaw('forall x (F(x) -> ~G(x)) & a != b')).toEqual(parseRaw('∀x (F(x) → ¬G(x)) ∧ a ≠ b'))
    expect(parseRaw('exists X in Qual (X(a) <-> X(b)) | c = c')).toEqual(parseRaw('∃X in Qual (X(a) ↔ X(b)) ∨ c = c'))
  })

  it('lets a quantifier bind as tightly as negation', () => {
    expect(parseRaw('exists x F(x) | G(a)').op).toBe('or')
    expect(parseRaw('forall x (F(x) | G(a))').op).toBe('forall')
  })

  it('groups → to the right and ∧ to the left', () => {
    const imp = parseRaw('F(a) -> G(a) -> F(b)')
    expect(imp.op === 'imp' && imp.right.op).toBe('imp')
    const conj = parseRaw('F(a) & G(a) & F(b)')
    expect(conj.op === 'and' && conj.left.op).toBe('and')
  })

  it('reads restricted quantifiers', () => {
    const r = parseRaw('(forall x : F(x)) G(x)')
    expect(r.op === 'forall' && r.restrict?.op).toBe('app')
  })

  it('reports where it stops', () => {
    expect(codeOf(() => parseRaw('F(a) &'))).toBe('parse-unexpected-end')
    expect(codeOf(() => parseRaw('F(a) # G(a)'))).toBe('parse-unexpected-character')
    expect(codeOf(() => parseRaw('forall X in Sets F(a)'))).toBe('parse-expected')
    expect(codeOf(() => parseRaw('F(a) G(a)'))).toBe('parse-unexpected-token')
  })
})

describe('resolving against a case', () => {
  it('knows names, predicates and their arity', () => {
    expect(codeOf(() => f('H(a)'))).toBe('unknown-symbol')
    expect(codeOf(() => f('R(a)'))).toBe('wrong-arity')
    expect(codeOf(() => f('F(R)'))).toBe('wrong-sort')
  })

  it('expands Irr by the chosen variant and keeps the definition for display', () => {
    const conditional = f('Irr(R)')
    expect(conditional.def?.name).toBe('Irr')
    expect(printFact(conditional).text).toBe('[∀x∀y(Rxy → x ≠ y)]')
    const negation = f('Irr(R)', applySettings(premises, { 'def:Irr': 'negation' }, space))
    expect(printFact(negation).text).toBe('[∀x¬Rxx]')
  })

  it('reads Exists by the existence premise', () => {
    expect(printFact(f('Exists(a)')).text).toBe('[∃y(y = a)]')
    expect(printFact(f('Exists(a)', { ...premises, existence: 'predicate' })).text).toBe('[Ea]')
  })

  it('rejects unknown premises and values', () => {
    expect(codeOf(() => applySettings(premises, { nope: 'on' }, space))).toBe('unknown-premise')
    expect(codeOf(() => applySettings(premises, { equivalents: 'maybe' }, space))).toBe('bad-premise-value')
  })
})

describe('facts', () => {
  it('are individuated by their sentences, with [a = b] and [b = a] one fact', () => {
    expect(factKey(f('a = b'))).toBe(factKey(f('b = a')))
    expect(factKey(f('a != b'))).toBe(factKey(f('~(b = a)')))
    expect(factKey(f('exists y (y = a)'))).toBe(factKey(f('exists z (z = a)')))
    expect(factKey(f('F(a) & G(a)'))).not.toBe(factKey(f('G(a) & F(a)')))
  })
})

/** A small deterministic generator. */
function rng(seed: number): () => number {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 2 ** 32
  }
}

function randomStructure(next: () => number): FiniteStructure {
  const n = 2 + Math.floor(next() * 4)
  const individuals = Array.from({ length: n }, (_, k) => `o${k}`)
  const properties = Array.from({ length: Math.floor(next() * 3) }, (_, k) => ({ id: `P${k}`, qualitative: true, extension: individuals.filter(() => next() < 0.5) }))
  const relations = Array.from({ length: 1 + Math.floor(next() * 2) }, (_, k) => ({
    id: `R${k}`,
    qualitative: true,
    pairs: individuals.flatMap((a) => individuals.filter(() => next() < 0.3).map((b): [string, string] => [a, b])),
  }))
  return { individuals, names: {}, properties, relations }
}

describe('discernibility', () => {
  it('finds a witness exactly when no automorphism swaps the pair', () => {
    const next = rng(7)
    for (let k = 0; k < 80; k++) {
      const s = randomStructure(next)
      const auts = automorphisms(s)
      expect(auts[0]).toEqual(Object.fromEntries(s.individuals.map((o) => [o, o])))
      for (const a of s.individuals) {
        for (const b of s.individuals) {
          const d = discern(s, a, b, auts)
          expect(d.absolute.holds).toBe(a !== b && !sameOrbit(s, a, b, auts))
          // A witness by a property or a relational profile never separates two individuals in one orbit.
          if (d.absolute.witness !== undefined && d.absolute.witness.kind !== 'structure') expect(sameOrbit(s, a, b, auts)).toBe(false)
          if (d.propertyDiscernible.holds) expect(d.absolute.holds).toBe(true)
        }
      }
    }
  })

  it('holds weakly under a symmetric irreflexive relation and not under a reflexive one only', () => {
    const base = { individuals: ['a', 'b'], names: {}, properties: [] }
    const apart: FiniteStructure = { ...base, relations: [{ id: 'R', qualitative: true, pairs: [['a', 'b'], ['b', 'a']] }] }
    const d = discern(apart, 'a', 'b')
    expect([d.weak.holds, d.relative.holds, d.absolute.holds, d.irreflexiveWitness]).toEqual([true, false, false, 'R'])
    const together: FiniteStructure = { ...base, relations: [{ id: 'R', qualitative: true, pairs: [['a', 'a'], ['a', 'b'], ['b', 'a'], ['b', 'b']] }] }
    const e = discern(together, 'a', 'b')
    expect([e.weak.holds, e.irreflexiveWitness, e.allReflexive]).toEqual([false, undefined, true])
    expect(checkRelation({ elements: ['a', 'b'], pairs: together.relations[0]?.pairs ?? [] }, 'irreflexive')).toEqual({ holds: false, witness: ['a'] })
  })

  it('treats haecceities as non-qualitative', () => {
    const s: FiniteStructure = { individuals: ['a', 'b'], names: {}, properties: [], relations: [] }
    const h = haecceities(s)
    expect(h.map((p) => [p.id, p.qualitative, p.extension])).toEqual([
      ['=a', false, ['a']],
      ['=b', false, ['b']],
    ])
    expect(checkStructure({ ...s, properties: h })).toEqual([])
    expect(discern({ ...s, properties: h }, 'a', 'b').propertyDiscernible.holds).toBe(false)
    expect(holds(interpretation({ ...s, properties: h }, { scope: 'all' }), resolveFormula('exists X in Prop (X(a) & ~X(b))', { ...vocab, names: new Set(['a', 'b']) }, premises))).toBe(true)
  })
})

function randomGraph(next: () => number): GroundGraph {
  const n = 3 + Math.floor(next() * 6)
  const sets = Array.from({ length: 2 + Math.floor(next() * n) }, () => {
    const grounded = Math.floor(next() * n)
    const members = [...new Set(Array.from({ length: 1 + Math.floor(next() * 2) }, () => Math.floor(next() * n)))]
    return { grounded, members, rule: 'conjunction' as const, partial: false }
  })
  const groundsOf: number[][] = Array.from({ length: n }, () => [])
  sets.forEach((s, k) => groundsOf[s.grounded]?.push(k))
  return { facts: Array.from({ length: n }, (_, k) => ({ key: `f${k}`, formula: { op: 'true' as const }, truth: true })), sets, groundsOf, claimFailures: [], index: new Map() }
}

describe('closure and cycles', () => {
  it('chains whose every step is a direct ground and which end where they start', () => {
    const next = rng(11)
    for (let k = 0; k < 150; k++) {
      const g = randomGraph(next)
      for (const v of selfGrounding(g, true)) {
        const cycle = shortestCycle(g, v, true) as number[]
        expect(cycle[0]).toBe(v)
        expect(cycle[cycle.length - 1]).toBe(v)
        for (let i = 0; i + 1 < cycle.length; i++) {
          const from = cycle[i] as number
          const to = cycle[i + 1] as number
          expect(g.sets.some((s) => s.grounded === to && s.members.includes(from))).toBe(true)
        }
        const rows = chainRows(g, cycle)
        if (cycle.length > 2) expect(rows[rows.length - 1]?.rule).toBe('transitivity')
      }
    }
  })

  it('leaves only direct edges without transitivity, and the transitive closure contains them', () => {
    const next = rng(13)
    for (let k = 0; k < 150; k++) {
      const g = randomGraph(next)
      for (let v = 0; v < g.facts.length; v++) {
        const direct = partialGrounds(g, v, false)
        const all = new Set(partialGrounds(g, v, true))
        expect(direct.every((u) => all.has(u))).toBe(true)
        expect(direct).toEqual([...new Set(g.sets.filter((s) => s.grounded === v).flatMap((s) => s.members))].sort((x, y) => x - y))
      }
      expect(selfGrounding(g, false).every((v) => selfGrounding(g, true).includes(v))).toBe(true)
    }
  })
})
