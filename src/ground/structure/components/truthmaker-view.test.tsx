// @vitest-environment jsdom
import { cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { getStructureCase } from '../cases/index.ts'
import { TruthmakerView } from './TruthmakerView.tsx'

const doc = getStructureCase('truthmaker-abstract')
afterEach(cleanup)

describe('truthmaker contours on a common atom plane', () => {
  it('keeps all atoms in place while switching between containment, coincidence and excess', () => {
    const { container } = render(<TruthmakerView doc={doc} />)
    const dots = () => [...container.querySelectorAll('[data-atom]')].map(n => [n.getAttribute('data-atom'), n.querySelector('circle')?.getAttribute('cx'), n.querySelector('circle')?.getAttribute('cy')])
    const original = dots()
    expect(original.map(p => p[0])).toEqual(['s1', 's2', 's3'])
    for (const [id, grounded, grounds, conjunction, target, answer] of [
      ['one-ground', 's1,s2', ['s1'], ['s1'], ['s1', 's2'], 'true'],
      ['two-grounds', 's1,s3', ['s1', 's3'], ['s1,s3'], ['s1,s3'], 'true'],
      ['self', 's1,s2', ['s1,s2'], ['s1', 's2'], ['s1', 's2'], 'false'],
      ['excess', 's1', ['s1,s3'], ['s1,s3'], ['s1'], 'false'],
    ] as const) {
      fireEvent.click(container.querySelector(`[data-preset="${id}"]`)!)
      expect(dots()).toEqual(original)
      expect(container.querySelector('[data-fusion="target"]')?.getAttribute('data-members')).toBe(grounded)
      const groundCurves = [...container.querySelectorAll('[data-fusion="ground"]')]
      expect(groundCurves.map(n => n.getAttribute('data-members'))).toEqual(grounds)
      const curves = (role: string) => [...container.querySelectorAll(`[data-verifier="${role}"]`)]
      expect(curves('conjunction').map(n => n.getAttribute('data-members'))).toEqual(conjunction)
      expect(curves('target').map(n => n.getAttribute('data-members'))).toEqual(target)
      expect(container.querySelector('.ca-gs-stage')?.getAttribute('data-ground')).toBe(answer)
      // Coincident fusions have the same members but two separately visible ink tracks.
      if (id === 'self') expect(groundCurves[0]?.getAttribute('d')).not.toBe(container.querySelector('[data-fusion="target"]')?.getAttribute('d'))
    }
    expect(container.querySelector('.ca-gs-answer')?.textContent).toContain('條件一: {s₁⊔s₃} ⊆ {s₁}  ✗')
  })
})
