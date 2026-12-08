import { describe, expect, it } from 'vitest'
import { getStructureCase, structureCaseIds } from '../cases/index.ts'
import { checkStructureExpectations, parseStructureJson } from './load.ts'
import { structureProblemText } from './problems.ts'

describe('the bundled structure cases', () => {
  it('are Dixon’s and Bevan’s structures and five parthood models', () => {
    expect(structureCaseIds).toEqual(['bevan-fusion', 'bevan-h', 'bevan-j', 'dixon-s1', 'dixon-s2', 'dixon-s3', 'parthood-atoms', 'parthood-bottle-burger', 'parthood-mutual', 'parthood-spheres'])
    expect(() => getStructureCase('nope')).toThrow(/no structure case nope/)
  })

  it.each(structureCaseIds)('%s checks, cites its figure and meets its expectations', (id) => {
    const doc = getStructureCase(id)
    const r = parseStructureJson(doc)
    expect(r.ok ? [] : r.errors).toEqual([])
    if (!r.ok) return
    expect(r.doc.expect).toBeDefined()
    expect(r.doc.sources.length).toBeGreaterThan(0)
    expect(r.doc.sources.every((s) => s.pages !== undefined)).toBe(true)
    expect(checkStructureExpectations(r.doc)).toEqual([])
    // The same text as JSON reads the same.
    expect(parseStructureJson(JSON.stringify(doc)).ok).toBe(true)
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
