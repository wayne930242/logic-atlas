import { describe, expect, it } from 'vitest'
import type { GroundingSpec } from './grounding.ts'
import { analyzeGrounding, groundingIssues, partialGroundRelation } from './grounding.ts'

// The finite front sections of Dixon's Fig. 16.2 (Raven 2020) and Bevan's Figs 1–2 (2025), with each
// infinite remainder as a tail: a tail grounded by itself stands for "each one is grounded by the next".

const S1: GroundingSpec = {
  nodes: ['a0', 'a1', 'a2', 'a3', 'b'],
  tails: ['at'],
  full: [
    { grounded: 'a0', by: ['a1'] },
    { grounded: 'a1', by: ['a2'] },
    { grounded: 'a2', by: ['a3'] },
    { grounded: 'a3', by: ['at'] },
    { grounded: 'at', by: ['at'] },
    { grounded: 'a0', by: ['b'] },
    { grounded: 'a1', by: ['b'] },
    { grounded: 'a2', by: ['b'] },
    { grounded: 'a3', by: ['b'] },
    { grounded: 'at', by: ['b'] },
  ],
  partial: [],
}

const S2: GroundingSpec = {
  nodes: ['a0', 'a1', 'a2', 'a3', 'b'],
  tails: ['at'],
  full: [
    { grounded: 'a0', by: ['a1', 'b'] },
    { grounded: 'a1', by: ['a2', 'b'] },
    { grounded: 'a2', by: ['a3', 'b'] },
    { grounded: 'a3', by: ['at', 'b'] },
    { grounded: 'at', by: ['at', 'b'] },
  ],
  partial: [
    { grounded: 'a0', by: 'a1' },
    { grounded: 'a1', by: 'a2' },
    { grounded: 'a2', by: 'a3' },
    { grounded: 'a3', by: 'at' },
    { grounded: 'a0', by: 'b', proper: true },
    { grounded: 'a1', by: 'b', proper: true },
  ],
}

const S3: GroundingSpec = {
  nodes: ['a0', 'a1', 'a2', 'b0', 'b1', 'b2'],
  tails: ['at', 'bt'],
  full: [
    { grounded: 'a0', by: ['a1'] },
    { grounded: 'a1', by: ['a2'] },
    { grounded: 'a2', by: ['at'] },
    { grounded: 'at', by: ['at'] },
    { grounded: 'a0', by: ['b0'] },
    { grounded: 'a1', by: ['b1'] },
    { grounded: 'a2', by: ['b2'] },
    { grounded: 'at', by: ['bt'] },
  ],
  partial: [],
}

describe('full foundations (Dixon, Fig. 16.2)', () => {
  it('S1: every a_n is fully grounded by the fundamental b', () => {
    const r = analyzeGrounding(S1)
    expect(r.fundamental).toEqual(['b'])
    expect(r.fullFoundations).toBe(true)
    expect(r.foundations.a0).toEqual(['b'])
    expect(r.descent).toEqual(['a0', 'a1', 'a2', 'a3', 'at'])
  })

  it('S2: Full Cut never reaches a ground of fundamental things only', () => {
    const r = analyzeGrounding(S2)
    expect(r.fundamental).toEqual(['b'])
    expect(r.fullFoundations).toBe(false)
    expect(r.unfounded).toEqual(['a0', 'a1', 'a2', 'a3', 'at'])
    expect(r.descent).toEqual(['a0', 'a1', 'a2', 'a3', 'at'])
  })

  it('S3: each a_n has its own fundamental b_n; the b tail is fundamental too', () => {
    const r = analyzeGrounding(S3)
    expect(r.fundamental).toEqual(['b0', 'b1', 'b2', 'bt'])
    expect(r.fullFoundations).toBe(true)
    expect(r.foundations).toEqual({ a0: ['b0'], a1: ['b1'], a2: ['b2'], at: ['bt'] })
    expect(r.descent).toEqual(['a0', 'a1', 'a2', 'at'])
  })

  it('finds a fundamental ground only by cutting through several steps', () => {
    const spec: GroundingSpec = { nodes: ['x', 'y', 'z', 'f', 'g'], tails: [], full: [{ grounded: 'x', by: ['y', 'f'] }, { grounded: 'y', by: ['z'] }, { grounded: 'z', by: ['g'] }], partial: [] }
    const r = analyzeGrounding(spec)
    expect(r.foundations.x).toEqual(['f', 'g'])
    expect(r.descent).toBeUndefined()
  })

  it('founds a node whose joint ground has many alternatives per member (no search cap)', () => {
    // t is fully grounded by m1..m7 jointly; each m_i by any one of f1..f4: 4^7 cut sets, one answer.
    const ms = ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7']
    const fs = ['f1', 'f2', 'f3', 'f4']
    const spec: GroundingSpec = {
      nodes: ['t', ...ms, ...fs],
      tails: [],
      full: [{ grounded: 't', by: ms }, ...ms.flatMap((m) => fs.map((f) => ({ grounded: m, by: [f] })))],
      partial: [],
    }
    const r = analyzeGrounding(spec)
    expect(r.fundamental).toEqual(fs)
    expect(r.fullFoundations).toBe(true)
    expect(r.unfounded).toEqual([])
    expect(r.foundations.t).toEqual(['f1'])
    expect(r.foundations.m7).toEqual(['f1'])
  })

  it('counts a partial ground as grounding, and a node with only partial grounds as unfounded', () => {
    const r = analyzeGrounding({ nodes: ['x', 'f'], tails: [], full: [], partial: [{ grounded: 'x', by: 'f', proper: true }] })
    expect(r.fundamental).toEqual(['f'])
    expect(r.unfounded).toEqual(['x'])
    expect(r.fullFoundations).toBe(false)
  })
})

describe('the partial-ground order', () => {
  it('is transitive and includes the members of full grounds', () => {
    const below = partialGroundRelation(S2)
    expect(below('b', 'a0')).toBe(true)
    expect(below('a3', 'a0')).toBe(true)
    expect(below('a0', 'a3')).toBe(false)
  })
})

describe('grounding structure checks', () => {
  it('accept the three structures', () => {
    for (const spec of [S1, S2, S3]) expect(groundingIssues(spec, [])).toEqual([])
  })

  it('reject a node that partially grounds itself, unless it is a tail', () => {
    expect(groundingIssues({ nodes: ['x', 'y'], tails: [], full: [{ grounded: 'x', by: ['y'] }, { grounded: 'y', by: ['x'] }], partial: [] }, [])).toEqual([{ code: 'ground-cycle', node: 'x' }])
    expect(groundingIssues({ nodes: ['x'], tails: [], full: [{ grounded: 'x', by: ['x'] }], partial: [] }, [])).toEqual([{ code: 'ground-cycle', node: 'x' }])
  })

  it('reject a tie of a priority order between a ground and what it grounds (Direction)', () => {
    // Bevan's H: the copies of N tie level with level; tying 0a with 1a breaks Direction.
    const H: GroundingSpec = {
      nodes: ['n0a', 'n1a', 'n0b', 'n1b', 'c'],
      tails: ['ta', 'tb'],
      full: [
        { grounded: 'n0a', by: ['n1a'] },
        { grounded: 'n1a', by: ['ta'] },
        { grounded: 'ta', by: ['ta'] },
        { grounded: 'ta', by: ['c'] },
        { grounded: 'n0b', by: ['n1b'] },
        { grounded: 'n1b', by: ['tb'] },
        { grounded: 'tb', by: ['tb'] },
        { grounded: 'tb', by: ['c'] },
      ],
      partial: [],
    }
    expect(groundingIssues(H, [{ id: 'R1', ties: [['n0a', 'n0b'], ['n1a', 'n1b']] }])).toEqual([])
    expect(groundingIssues(H, [{ id: 'R', ties: [['n0a', 'n1a']] }])).toEqual([{ code: 'priority-direction', order: 'R', a: 'n0a', b: 'n1a' }])
  })
})
