// @vitest-environment jsdom
import { cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { getStructureCase } from '../cases/index.ts'
import { TruthmakerView } from './TruthmakerView.tsx'

const doc = getStructureCase('truthmaker-abstract')
afterEach(cleanup)

describe('two grounds in the truthmaker figure', () => {
  it('switches between the three claims and shows the condition on each ground separately', () => {
    const { container, getByRole } = render(<TruthmakerView doc={doc} />)
    for (const [name, targetLoops, c1, proper, ground, dots] of [
      ['Fine 的理論', 2, true, [true, true], true, 3],
      ['條件一不滿足', 1, false, [true, true], false, 3],
      ['條件二不滿足', 2, true, [true, false], false, 2],
    ] as const) {
      const button = getByRole('button', { name })
      fireEvent.click(button)
      expect(button.getAttribute('aria-pressed')).toBe('true')
      expect(container.querySelectorAll('.ca-gs-plane-atom circle')).toHaveLength(dots)
      expect(container.querySelectorAll('[data-verifier="conjunction"]')).toHaveLength(1)
      expect(container.querySelectorAll('[data-verifier="target"]')).toHaveLength(targetLoops)
      expect(container.querySelectorAll('[data-fusion="ground"]')).toHaveLength(2)
      expect(container.querySelectorAll('[data-fusion="target"]')).toHaveLength(1)
      expect(container.querySelector('.ca-gs-answer')?.textContent).toContain(ground ? '立基成立' : '立基不成立')
      expect([...container.querySelectorAll('.ca-gs-answer p')].map(n => n.textContent)).toEqual([
        `第一個條件：|Φ₁∧Φ₂| ⊆ |Ψ|  ${c1 ? '✓' : '✗'}`,
        ...['Φ₁', 'Φ₂'].map((symbol, i) => `第二個條件：⊔|Ψ| ⊐ ⊔|${symbol}|  ${proper[i] ? '✓' : '✗'}`),
      ])
      expect(container.textContent).toContain('Φ₁∧Φ₂ 的驗證者')
      expect(container.textContent).toContain('Ψ 的驗證者')
    }
  })
  it('names every contour on hover, focus and tap, and dims only its neighbours', () => {
    const { container, getByRole, queryByRole } = render(<TruthmakerView doc={doc} />)
    const contours = [...container.querySelectorAll('.ca-gs-inspectable')]
    expect(contours).toHaveLength(11)
    for (const el of contours) {
      const name = el.getAttribute('aria-label')
      expect(el.querySelector('title')?.textContent).toBe(name)
      expect(el.getAttribute('tabindex')).toBe('0')
      fireEvent.pointerEnter(el, { pointerType: 'mouse' })
      expect(getByRole('tooltip').textContent).toBe(name)
      expect(el.getAttribute('aria-describedby')).toBe(getByRole('tooltip').id)
      expect(container.querySelectorAll('[data-emphasis="dim"]')).toHaveLength(contours.length-1)
      fireEvent.pointerLeave(el)
      expect(queryByRole('tooltip')).toBeNull()
      fireEvent.focus(el)
      expect(getByRole('tooltip').textContent).toBe(name)
      fireEvent.keyDown(el, { key: 'Escape' })
      expect(queryByRole('tooltip')).toBeNull()
      fireEvent.click(el)
      fireEvent.pointerLeave(el)
      expect(el.getAttribute('aria-pressed')).toBe('true')
      expect(getByRole('tooltip').textContent).toBe(name)
      fireEvent.click(el)
      expect(queryByRole('tooltip')).toBeNull()
    }
    fireEvent.click(getByRole('button', { name: '⊔|Ψ|：Ψ 所有驗證者的融合' }))
    fireEvent.click(getByRole('button', { name: '條件一不滿足' }))
    expect(queryByRole('tooltip')).toBeNull()
  })
  it('names each atom by the verifiers it is or belongs to', () => {
    const names = (preset: string) => {
      const { container } = render(<TruthmakerView doc={doc} presets={false} initialPreset={preset} />)
      const atoms = [...container.querySelectorAll('.ca-gs-inspectable')].filter(el => el.querySelector('.ca-gs-atom-hit')).map(el => el.getAttribute('aria-label'))
      cleanup()
      return atoms
    }
    expect(new Set(names('fails-c1'))).toEqual(new Set([
      'Φ₁ 的驗證者；Φ₁∧Φ₂、Ψ 的驗證者的一部分',
      'Φ₂ 的驗證者；Φ₁∧Φ₂、Ψ 的驗證者的一部分',
      'Ψ 的驗證者的一部分',
    ]))
  })
  it.each(['en', 'zh-TW'] as const)('keeps a fixed embedding available, with no internal atom names even in %s SVG attributes', locale => {
    if (doc.kind !== 'truthmaker-model') throw new Error(doc.kind)
    const renamed = { ...doc, atoms: doc.atoms.map(a => `hidden_${a}`), statements: doc.statements.map(s => ({ ...s, verifiers: s.verifiers.map(v => v.map(a => `hidden_${a}`)) })) }
    const { container } = render(<TruthmakerView doc={renamed} presets={false} initialPreset="fails-c2" locale={locale} />)
    expect(container.innerHTML).not.toMatch(/hidden_|s[₁₂₃]/)
    expect(container.querySelector('[role="alert"], [data-preset], .ca-gs-plane-atom text')).toBeNull()
    expect(container.querySelector('.ca-gs-stage')?.getAttribute('data-ground')).toBe('false')
    if (locale === 'en') expect(container.textContent).toContain('verifier of Φ₁∧Φ₂')
  })
})
