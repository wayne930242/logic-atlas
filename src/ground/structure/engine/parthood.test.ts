import { describe, expect, it } from 'vitest'
import type { ParthoodModel } from './parthood.ts'
import { analyzeParthood, parthoodPair } from './parthood.ts'

const model = (individuals: string, parts: string, extra: Partial<ParthoodModel> = {}): ParthoodModel => ({
  individuals: individuals.split(' '),
  parts: parts
    .split(' ')
    .filter(Boolean)
    .map((p) => p.split('<') as [string, string]),
  reflexive: true,
  continues: [],
  ...extra,
})

describe('parthood models', () => {
  it('Castor and Pollux: two atoms, neither part of the other (Shumener 2020: 16)', () => {
    const m = model('castor pollux', '')
    const r = analyzeParthood(m)
    expect(r.antisymmetry).toEqual({ holds: true })
    expect(r.atoms).toEqual(['castor', 'pollux'])
    expect(r.reduction).toEqual({ covers: [], mutual: [] })
    const p = parthoodPair(m, 'castor', 'pollux')
    expect(p).toMatchObject({ aInB: false, bInA: false, mutual: false, overlap: false, verdict: 'explained' })
    expect(parthoodPair(m, 'castor', 'castor')).toMatchObject({ mutual: true, verdict: 'explained' })
  })

  it('mutual parthood: antisymmetry fails, so the parthood proposal would make two things one (Varzi, Fig. 3 left)', () => {
    const m = model('x y', 'x<y y<x')
    const r = analyzeParthood(m)
    expect(r.antisymmetry).toEqual({ holds: false, witness: ['x', 'y'] })
    expect(r.atoms).toEqual([])
    expect(r.reduction).toEqual({ covers: [], mutual: [['x', 'y']] })
    expect(parthoodPair(m, 'x', 'y')).toMatchObject({ mutual: true, identityClause: true, distinctnessClause: false, verdict: 'necessitation-conflict' })
  })

  it('reads parthood as transitive and finds the atoms of a descending model (Varzi, Fig. 6)', () => {
    const m = model('x y z a b c', 'y<x a<x z<y b<y c<z', { continues: ['z'] })
    const r = analyzeParthood(m)
    expect(r.atoms).toEqual(['a', 'b', 'c'])
    expect(r.reduction.covers).toEqual([
      ['y', 'x'],
      ['z', 'y'],
      ['a', 'x'],
      ['b', 'y'],
      ['c', 'z'],
    ])
    const p = parthoodPair(m, 'x', 'c')
    expect(p).toMatchObject({ aInB: false, bInA: true, overlap: true, verdict: 'explained' })
    expect(p.shared).toEqual(['c'])
  })

  it('treats a continuing individual as having more parts than drawn', () => {
    expect(analyzeParthood(model('z', '', { continues: ['z'] })).atoms).toEqual([])
  })

  it('a nihilist without parthood cannot ground self-identity (Shumener 2020: 17)', () => {
    const m = model('a b', '', { reflexive: false })
    expect(parthoodPair(m, 'a', 'a')).toMatchObject({ identityClause: false, verdict: 'no-ground' })
    expect(parthoodPair(m, 'a', 'b').verdict).toBe('explained')
  })
})
