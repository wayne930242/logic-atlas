// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { getStructureCase } from '../cases/index.ts'
import { TruthmakerView } from './TruthmakerView.tsx'

const doc = getStructureCase('truthmaker-abstract')
afterEach(cleanup)

describe('fixed truthmaker figures', () => {
  it.each([
    ['both', 1, 2, true, true], ['fails-c1', 1, 1, false, true], ['fails-c2', 2, 2, true, false],
  ] as const)('%s: unnamed atoms, separate verifier loops and fusion contours', (id, phi, psi, c1, c2) => {
    const { container } = render(<TruthmakerView doc={doc} initialPreset={id} presets={false} />)
    expect(container.querySelector('[data-preset], [role="alert"]')).toBeNull()
    expect(container.querySelectorAll('.ca-gs-plane-atom circle')).toHaveLength(2)
    expect(container.querySelectorAll('.ca-gs-plane-atom text')).toHaveLength(0)
    expect(container.querySelectorAll('[data-verifier="conjunction"]')).toHaveLength(phi)
    expect(container.querySelectorAll('[data-verifier="target"]')).toHaveLength(psi)
    expect(container.querySelectorAll('[data-fusion]')).toHaveLength(2)
    expect(container.textContent).toContain(`第一個條件：|Φ| ⊆ |Ψ|  ${c1 ? '✓' : '✗'}`)
    expect(container.textContent).toContain(`第二個條件：⊔|Ψ| ⊐ ⊔|Φ|  ${c2 ? '✓' : '✗'}`)
    expect(container.textContent).toContain('Φ 的驗證者')
    expect(container.textContent).toContain('Ψ 的驗證者')
    expect(container.textContent).not.toContain('Fine')
  })
  it.each(['en', 'zh-TW'] as const)('never prints internal atom ids, even in %s SVG attributes and accessible names', locale => {
    if (doc.kind !== 'truthmaker-model') throw new Error(doc.kind)
    const renamed = { ...doc, atoms: doc.atoms.map(a => `hidden_${a}`), statements: doc.statements.map(s => ({ ...s, verifiers: s.verifiers.map(v => v.map(a => `hidden_${a}`)) })) }
    const { container } = render(<TruthmakerView doc={renamed} presets={false} locale={locale} />)
    expect(container.innerHTML).not.toMatch(/hidden_|s[₁₂₃]/)
    expect(container.querySelector('[role="alert"]')).toBeNull()
    if (locale === 'en') expect(container.textContent).toContain('verifier of Φ')
  })
})
