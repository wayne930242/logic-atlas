import { describe, expect, it } from 'vitest'
import { getStructureCase, structureCaseIds } from '../cases/index.ts'
import { checkStructureExpectations, parseStructureJson } from './load.ts'
import { analyzeTruthmaker } from '../engine/truthmaker.ts'
import { structureProblemText } from './problems.ts'

describe('the bundled structure cases', () => {
  it('include grounding structures, parthood models and the abstract truthmaker model', () => {
    expect(structureCaseIds).toEqual(['bevan-fusion', 'bevan-h', 'bevan-j', 'dixon-s1', 'dixon-s2', 'dixon-s3', 'parthood-atoms', 'parthood-bottle-burger', 'parthood-mutual', 'parthood-spheres', 'truthmaker-abstract'])
    expect(() => getStructureCase('nope')).toThrow(/no structure case nope/)
  })

  it.each(structureCaseIds)('%s checks, cites its figure and meets its expectations', (id) => {
    const doc = getStructureCase(id)
    const r = parseStructureJson(doc)
    expect(r.ok ? [] : r.errors).toEqual([])
    if (!r.ok) return
    if (r.doc.kind === 'truthmaker-model') expect(r.doc.presets.map(p => p.id)).toEqual(['fine', 'fails-c1', 'fails-c2'])
    else expect(r.doc.expect).toBeDefined()
    expect(r.doc.sources.length).toBeGreaterThan(0)
    expect(r.doc.sources.every((s) => s.pages !== undefined)).toBe(true)
    expect(checkStructureExpectations(r.doc)).toEqual([])
    // The same text as JSON reads the same.
    expect(parseStructureJson(JSON.stringify(doc)).ok).toBe(true)
  })

  it('fuses verifiers from both grounds and compares each ground to the union of the target verifiers', () => {
    const parsed = parseStructureJson(getStructureCase('truthmaker-abstract'), 'truthmaker-model')
    if (!parsed.ok) throw new Error('invalid truthmaker case')
    const actual = parsed.doc.presets.map(p => {
      const r = analyzeTruthmaker(parsed.doc, p)
      return [p.id, r.conjunction, r.groundedFusion, r.comparisons.map(g => [g.fusion, g.proper]), r.c1, r.ground]
    })
    expect(actual).toEqual([
      ['fine', [['a','b']], ['a','b','c'], [[['a'], true], [['b'], true]], true, true],
      ['fails-c1', [['a','b']], ['a','b','c'], [[['a'], true], [['b'], true]], false, false],
      ['fails-c2', [['a','c']], ['a','c'], [[['a'], true], [['a','c'], false]], true, false],
    ])
  })

  it('report an expectation the engine does not meet', () => {
    const r = parseStructureJson({ ...getStructureCase('dixon-s2'), expect: { fullFoundations: true } })
    expect(r.ok && checkStructureExpectations(r.doc)).toEqual([{ preset: 'expect', key: 'fullFoundations', expected: true, actual: false }])
  })
})

describe('structure document problems', () => {
  it('name an unknown node with its path', () => {
    const r = parseStructureJson({ ...getStructureCase('dixon-s1'), full: [{ grounded: 'a0', by: ['zz'] }] })
    expect(r.ok ? [] : r.errors).toEqual([{ code: 'unknown-node', params: { id: 'zz' }, where: 'full.0.by.0' }])
  })

  it('checks each truthmaker claim against the computed conditions rather than its declared answer', () => {
    const result = parseStructureJson(getStructureCase('truthmaker-abstract'), 'truthmaker-model')
    if (!result.ok) throw new Error('case did not load')
    result.doc.presets[0]!.expect = { c1: false, c2: false, ground: false }
    expect(checkStructureExpectations(result.doc)).toEqual(['c1', 'c2', 'ground'].map(key => ({ preset: 'fine', key, expected: false, actual: true })))
  })

  it('reports ambiguous definitions and unresolved truthmaker references at their paths', () => {
    const doc = getStructureCase('truthmaker-abstract')
    if (doc.kind !== 'truthmaker-model') throw new Error(doc.kind)
    const p = { ...doc.presets[0]!, grounds: ['x'], grounded: 'y' }
    const s = { id: 'one', symbol: 'Φ', verifiers: [['q']] }
    const r = parseStructureJson({ ...doc, atoms: ['a', 'a'], statements: [s, s], presets: [p, p] })
    expect(r.ok ? [] : r.errors.map(e => `${e.code}:${e.where}`)).toEqual(expect.arrayContaining([
      'duplicate-id:atoms.1', 'duplicate-id:statements.1.id', 'duplicate-id:presets.1.id',
      'unknown-atom:statements.0.verifiers.0.0', 'unknown-statement:presets.0.grounds.0', 'unknown-statement:presets.0.grounded',
    ]))
  })

  it('reject a node that grounds itself', () => {
    const r = parseStructureJson({ ...getStructureCase('dixon-s1'), full: [{ grounded: 'a0', by: ['a1'] }, { grounded: 'a1', by: ['a0'] }] })
    expect(r.ok ? '' : structureProblemText(r.errors[0]!)).toBe('a0 partially grounds itself; ground is irreflexive (only a tail may list itself)')
  })

  it('reject a document of the other kind, bad JSON and schema errors', () => {
    expect(parseStructureJson(getStructureCase('parthood-mutual'), 'grounding-structure')).toMatchObject({ ok: false, errors: [{ code: 'wrong-kind' }] })
    expect(parseStructureJson('{')).toMatchObject({ ok: false, errors: [{ code: 'not-json' }] })
    const bad = parseStructureJson({ kind: 'parthood-model', id: 'x' })
    expect(bad.ok ? [] : bad.errors.map((e) => e.code)).toContain('schema')
  })
})
