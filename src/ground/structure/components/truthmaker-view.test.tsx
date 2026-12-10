// @vitest-environment jsdom
import { cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { getStructureCase } from '../cases/index.ts'
import { TruthmakerView } from './TruthmakerView.tsx'

const doc = getStructureCase('truthmaker-abstract')
if (doc.kind !== 'truthmaker-model') throw new Error(doc.kind)
afterEach(cleanup)

describe('verifier regions', () => {
  it('switches claims without duplicating a shared dot or drawing extra states', () => {
    const { container } = render(<TruthmakerView doc={doc} />)
    for (const [id, relation, zones, answer] of [
      ['one-ground', 'subset', ['both', 'right'], 'true'], ['two-grounds', 'equal', ['both'], 'true'],
      ['self', 'equal', ['both', 'both'], 'false'], ['excess', 'disjoint', ['left', 'right'], 'false'],
    ] as const) {
      fireEvent.click(container.querySelector(`[data-preset="${id}"]`)!)
      expect(container.querySelector('svg')?.dataset.relation).toBe(relation)
      expect([...container.querySelectorAll('[data-state]')].map(n => n.getAttribute('data-zone'))).toEqual(zones)
      expect(container.querySelector('.ca-gs-stage')?.getAttribute('data-ground')).toBe(answer)
    }
    expect(container.querySelector('.ca-gs-answer')?.textContent).toContain('C1: {s₁⊔s₃} ⊆ {s₁}  ✗')
  })
  it.each([
    [[['s2'], ['s3']], 'overlap'], [[['s1']], 'superset'],
  ] as const)('places dots in exactly the regions that contain them: %j', (verifiers, relation) => {
    const local = { ...doc, statements: [{ id: 'p', symbol: 'Φ', verifiers: [['s1'], ['s2']] }, { id: 'q', symbol: 'Ψ', verifiers }],
      presets: [{ id: 'test', label: 'test', grounds: ['p'], grounded: 'q', expect: { c1: false, c2: false, ground: false } }] }
    const { container } = render(<TruthmakerView doc={JSON.stringify(local)} />)
    expect(container.querySelector('svg')?.dataset.relation).toBe(relation)
    for (const dot of container.querySelectorAll('circle')) {
      const atom = dot.parentElement!.getAttribute('data-state')!
      for (const [i, side] of ['left', 'right'].entries()) {
        const rect = container.querySelector(`[data-region="${side}"] rect`)!
        const x = Number(dot.getAttribute('cx')), y = Number(dot.getAttribute('cy'))
        const rx = Number(rect.getAttribute('x')), ry = Number(rect.getAttribute('y'))
        expect(x > rx && x < rx + Number(rect.getAttribute('width')) && y > ry && y < ry + Number(rect.getAttribute('height'))).toBe(local.statements[i]!.verifiers.some(s => s[0] === atom))
      }
    }
  })
})
