import { describe, expect, it } from 'vitest'
import type { FiniteRelation } from './relations.ts'
import { checkAntisymmetry, transitiveClosure, transitiveReduction } from './relations.ts'

const rel = (elements: string, pairs: string): FiniteRelation => ({
  elements: elements.split(' '),
  pairs: pairs
    .split(' ')
    .filter(Boolean)
    .map((p) => [p[0] as string, p[1] as string] as const),
})

/** Reflexive pairs on every element, plus `pairs`. */
const reflexive = (elements: string, pairs: string): FiniteRelation => rel(elements, `${elements.split(' ').map((x) => x + x).join(' ')} ${pairs}`)

describe('antisymmetry', () => {
  it('holds for a partial order, reflexive pairs included', () => {
    expect(checkAntisymmetry(reflexive('x y z', 'xy yz xz'))).toEqual({ holds: true })
  })

  it('fails on mutual parthood and names the pair (Varzi, Fig. 3 left)', () => {
    expect(checkAntisymmetry(reflexive('x y', 'xy yx'))).toEqual({ holds: false, witness: ['x', 'y'] })
  })

  it('takes the first pair in the element order', () => {
    expect(checkAntisymmetry(rel('a b c', 'cb bc ab'))).toEqual({ holds: false, witness: ['b', 'c'] })
  })
})

describe('transitive closure', () => {
  it('adds the pairs a chain implies, once each', () => {
    expect(transitiveClosure(rel('a b c', 'ab bc')).pairs).toEqual([
      ['a', 'b'],
      ['a', 'c'],
      ['b', 'c'],
    ])
  })
})

describe('transitive reduction (Hasse diagram)', () => {
  it('drops reflexive and implied pairs of a chain', () => {
    expect(transitiveReduction(reflexive('a b c', 'ab bc ac'))).toEqual({ covers: [['a', 'b'], ['b', 'c']], mutual: [] })
  })

  it('reduces the closure, so a non-transitive input keeps its links', () => {
    expect(transitiveReduction(rel('a b c', 'ab bc'))).toEqual({ covers: [['a', 'b'], ['b', 'c']], mutual: [] })
  })

  it('keeps both sides of a diamond and drops its diagonal', () => {
    const r = reflexive('b l r t', 'bl br lt rt bt')
    expect(transitiveReduction(r).covers).toEqual([
      ['b', 'l'],
      ['b', 'r'],
      ['l', 't'],
      ['r', 't'],
    ])
  })

  it('draws mutual parthood as one link and no cover (Varzi, Fig. 3 left)', () => {
    expect(transitiveReduction(reflexive('x y', 'xy yx'))).toEqual({ covers: [], mutual: [['x', 'y']] })
  })

  it('attaches covers of a mutual class to the members the input relates (Varzi, Fig. 3 middle)', () => {
    // z is part of x, w of y, and x and y are part of each other; by transitivity z and w are part of both.
    const r = reflexive('x y z w', 'xy yx zx wy zy wx')
    expect(transitiveReduction(r)).toEqual({ covers: [['z', 'x'], ['w', 'y']], mutual: [['x', 'y']] })
  })

  it('chains a class of three by consecutive members', () => {
    expect(transitiveReduction(rel('a b c', 'ab bc ca')).mutual).toEqual([
      ['a', 'b'],
      ['b', 'c'],
    ])
  })
})
