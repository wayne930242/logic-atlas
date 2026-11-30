import { describe, expect, it } from 'vitest'
import { getGroundCase, groundCaseIds, listGroundCases } from '../cases/index.ts'
import { caseSymbols, claimLabel } from '../components/case-text.ts'
import { printFact } from '../engine/print.ts'
import { GROUND_EN } from '../i18n/en.ts'
import { GROUND_ZH } from '../i18n/zh.ts'
import type { GroundAnalysis } from './analyze.ts'
import { analyzeGround } from './analyze.ts'
import type { GroundCase } from './case.ts'
import { premisesFor } from './case.ts'
import { parseGroundJson } from './load.ts'
import { checkPresets } from './presets.ts'

function compiled(id: string): GroundCase {
  const r = parseGroundJson(getGroundCase(id))
  if (!r.ok) throw new Error(`${id}: ${JSON.stringify(r.errors)}`)
  return r.compiled
}

/** The chain as the figure writes it: `[X] ≺ [Y]` and the rule's name. */
function chainLines(c: GroundCase, a: GroundAnalysis, t = GROUND_ZH): string[] {
  const s = caseSymbols(c, t)
  return (a.chain ?? []).map((row) => {
    const from = printFact(a.graph.facts[row.from]?.formula ?? { op: 'true' }, s).text
    const to = printFact(a.graph.facts[row.to]?.formula ?? { op: 'true' }, s).text
    const rule = row.rule.startsWith('claim:') ? claimLabel(c, row.rule.slice(6), t) : t.rules[row.rule]
    return `${from} ≺ ${to}  ${rule}${row.steps > 1 ? t.mergedSteps(row.steps) : ''}`
  })
}

describe('the bundled cases', () => {
  it('are the four of the first phase', () => {
    expect(groundCaseIds).toEqual(['black-spheres-10m', 'black-spheres-2mi', 'coinciding-spheres', 'eiffel-self'])
    expect(() => getGroundCase('nope')).toThrow(/no ground case nope/)
  })

  it.each(groundCaseIds)('%s checks and meets every preset', (id) => {
    const doc = getGroundCase(id)
    const r = parseGroundJson(doc)
    expect(r.ok ? [] : r.errors).toEqual([])
    expect(doc.presets?.length ?? 0).toBeGreaterThan(0)
    expect(checkPresets(doc)).toEqual([])
    // Every case cites its source with pages.
    expect(doc.sources?.every((s) => s.pages !== undefined)).toBe(true)
  })

  it('reads the same as JSON text', () => {
    for (const doc of listGroundCases()) expect(checkPresets(JSON.stringify(doc))).toEqual([])
  })
})

describe('identity-fundamental: the optional derivation', () => {
  const c = compiled('black-spheres-2mi')

  it('is the engine’s chain, line for line (A ≺ D, A ≺ C, C ≺ N, N ≺ A, A ≺ A)', () => {
    const a = analyzeGround(c, premisesFor(c, { 'def:Irr': 'conditional', equivalents: 'on' }), 'castor != pollux')
    expect(chainLines(c, a)).toEqual([
      '[a ≠ b] ≺ [¬Rab ∨ a ≠ b]  真選言項立基選言',
      '[a ≠ b] ≺ [Rab → a ≠ b]  等值的兩式有相同的立基',
      '[Rab → a ≠ b] ≺ [R 是非自反的]  全稱事實以實例為部分立基（合併 2 步）',
      '[R 是非自反的] ≺ [a ≠ b]  弱可分辨性方案（相異）',
      '[a ≠ b] ≺ [a ≠ b]  遞移性',
    ])
    expect(chainLines(c, a, GROUND_EN)[3]).toBe('[R is irreflexive] ≺ [a ≠ b]  weak-discernibility proposal (distinctness)')
  })

  it('says the two definitions of irreflexivity agree on the structure', () => {
    const a = analyzeGround(c, premisesFor(c, { 'def:Irr': 'negation' }), 'castor != pollux')
    expect(a.variantNotes.map((v) => [v.def, v.agree])).toEqual([['Irr', true]])
    expect(a.selfGrounding).toEqual([])
  })

  it('only shrinks the target’s partial grounds when a rule is switched off', () => {
    const on = premisesFor(c, { 'claim:existence-identity': 'on', 'claim:existence-distinct': 'on' })
    const keys = (s: Readonly<Record<string, string>>) => {
      const a = analyzeGround(c, premisesFor(c, { 'claim:existence-identity': 'on', 'claim:existence-distinct': 'on', ...s }), 'castor != pollux')
      return new Set(a.partial.map((n) => a.graph.facts[n]?.key))
    }
    const all = keys({})
    expect(on.transitivity).toBe('on')
    for (const rule of ['conjunction', 'disjunction', 'existential', 'equivalents', 'transitivity', 'claim:weak-distinct']) {
      const fewer = keys({ [rule]: 'off' })
      expect([rule, [...fewer].every((k) => all.has(k))]).toEqual([rule, true])
    }
  })
})

describe('29.identity: existence', () => {
  const c = compiled('black-spheres-10m')

  it('runs the cycle in the article’s order', () => {
    const quantified = analyzeGround(c, premisesFor(c, { existence: 'quantified' }), 'castor = castor')
    expect(chainLines(c, quantified)).toEqual(['[c = c] ≺ [∃y(y = c)]  存在事實以實例為立基', '[∃y(y = c)] ≺ [c = c]  存在方案（同一）', '[c = c] ≺ [c = c]  遞移性'])
    const partial = analyzeGround(c, premisesFor(c, { existence: 'predicate', 'claim:existence-partial': 'on' }), 'castor = castor')
    expect(chainLines(c, partial)).toEqual([
      '[c = c] ≺ [∃y(y = c)]  存在事實以實例為立基',
      '[∃y(y = c)] ≺ [Ec]  ∃y(y=x) 部分立基 Ex',
      '[Ec] ≺ [c = c]  存在方案（同一）',
      '[c = c] ≺ [c = c]  遞移性',
    ])
  })

  it('has no cycle without transitivity', () => {
    expect(analyzeGround(c, premisesFor(c, { transitivity: 'off' }), 'castor = castor').selfGrounding).toEqual([])
  })
})

const base = getGroundCase('eiffel-self')
const variant = (patch: Record<string, unknown>): unknown => ({ ...base, ...patch })
const codes = (doc: unknown) => {
  const r = parseGroundJson(doc)
  return r.ok ? [] : r.errors.map((e) => [e.code, e.where])
}

describe('documents that do not check', () => {
  it('name the problem and where it sits', () => {
    expect(codes('{')[0]?.[0]).toBe('not-json')
    expect(codes(variant({ structure: { ...base.structure, relations: [{ id: 'R', qualitative: true, pairs: [['eiffel', 'nobody']] }] } }))).toEqual([['unknown-individual', 'structure.relations.0.pairs.0.1']])
    expect(codes(variant({ ground: { targets: ['Tower(eiffel) &'] } }))).toEqual([['parse-unexpected-end', 'ground.targets.0']])
    expect(codes(variant({ ground: { targets: ['Tower(x)'] } }))).toEqual([['unknown-symbol', 'ground.targets.0']])
    expect(codes(variant({ presets: [{ id: 'p', label: 'p', premises: { nope: 'on' }, query: { kind: 'pair', pair: ['eiffel', 'eiffel'] }, expect: {} }] }))).toEqual([['unknown-premise', 'presets.0.premises']])
    expect(codes(variant({ presets: [{ id: 'p', label: 'p', query: { kind: 'cycle' }, expect: { weak: true } }] }))).toEqual([['expect-kind', 'presets.0.expect']])
    expect(codes(variant({ kind: 'nope' }))[0]?.[0]).toBe('schema')
    expect(codes(variant({ presets: [{ ...base.presets?.[0], show: ['not-a-section'] }] }))[0]).toEqual(['schema', 'presets.0.show.0'])
  })

  it('report an expectation the engine does not meet', () => {
    const doc = variant({ presets: [{ id: 'p', label: 'p', query: { kind: 'pair', pair: ['eiffel', 'louvre'] }, expect: { weak: false, proposals: { property: 'no-ground' } } }] })
    expect(checkPresets(doc)).toEqual([
      { preset: 'p', key: 'weak', expected: false, actual: true },
      { preset: 'p', key: 'proposals.property', expected: 'no-ground', actual: 'explained' },
    ])
  })
})
