import { describe, expect, it } from 'vitest'
import { parseStructureJson } from '../data/load.ts'
import { analyzeTruthmaker } from './truthmaker.ts'

const model = {
  kind: 'truthmaker-model', id: 'product', title: '', atoms: ['s1', 's2', 's3'],
  statements: [
    { id: 'p', symbol: 'Φ₁', verifiers: [['s1'], ['s2']] },
    { id: 'q', symbol: 'Φ₂', verifiers: [['s2'], ['s1']] },
    { id: 'r', symbol: 'Ψ', verifiers: [['s1'], ['s2'], ['s2', 's1'], ['s3']] },
  ],
  presets: [{ id: 'joint', label: '', grounds: ['p', 'q'], grounded: 'r', expect: { c1: true, c2: true, ground: true } }],
}

describe('exact truthmakers', () => {
  it('takes the full product, identifying coincident fusions independently of atom order', () => {
    const loaded = parseStructureJson(model, 'truthmaker-model')
    if (!loaded.ok) throw new Error(JSON.stringify(loaded.errors))
    const report = analyzeTruthmaker(loaded.doc, loaded.doc.presets[0]!)
    expect(report.conjunction).toEqual([['s1', 's2'], ['s1'], ['s2']])
    expect(report).toMatchObject({ c1: true, c2: true, ground: true, groundedFusion: ['s1', 's2', 's3'] })
  })
  it('tests strict inclusion, not just a difference in cardinality, for every ground', () => {
    const loaded = parseStructureJson(model, 'truthmaker-model')
    if (!loaded.ok) throw new Error(JSON.stringify(loaded.errors))
    const r = analyzeTruthmaker(loaded.doc, { grounds: ['p', 'r'], grounded: 'r' })
    expect(r.comparisons.map(c => c.proper)).toEqual([true, false])
    expect(r.c2).toBe(false)
    loaded.doc.statements[0]!.verifiers = [['s3']]
    expect(analyzeTruthmaker(loaded.doc, { grounds: ['p'], grounded: 'q' })).toMatchObject({ c1: false, c2: false })
  })
})
