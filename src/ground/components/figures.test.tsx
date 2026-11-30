// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { getGroundCase } from '../cases/index.ts'
import { DiscernibilityPanel, GroundChecker, LocaleProvider, ProposalTable, StructureView } from '../index.ts'

afterEach(cleanup)

const rules = (container: HTMLElement) => [...container.querySelectorAll('.ca-ground-chain li')].map((li) => li.getAttribute('data-rule'))

describe('GroundChecker', () => {
  it('reruns the chain when a premise is switched and clears the preset’s check', () => {
    const { container } = render(<GroundChecker doc={getGroundCase('black-spheres-2mi')} initialPreset="irr-conditional" />)
    expect(rules(container)).toEqual(['disjunction', 'equivalents', 'universal', 'claim:weak-distinct', 'transitivity'])
    expect(container.querySelector('.ca-ground-preset-check')?.getAttribute('data-ok')).toBe('true')
    fireEvent.click(screen.getByText('計算細節'))
    const definition = screen.getByRole('group', { name: '非自反性的定義' })
    fireEvent.click(within(definition).getByRole('button', { name: '∀x¬Rxx' }))
    expect(rules(container)).toEqual([])
    expect(container.querySelector('.ca-ground-result')?.getAttribute('data-self-ground')).toBe('false')
    expect(container.querySelector('.ca-ground-preset-check')).toBeNull()
  })

  it('presses a preset and reports the expectation; a chain fact opens its grounds', () => {
    const { container } = render(<GroundChecker doc={getGroundCase('black-spheres-10m')} locale="en" />)
    fireEvent.click(screen.getByRole('button', { name: 'Ec still partly grounded in ∃y(y = c)' }))
    expect(screen.getByRole('button', { name: 'Ec still partly grounded in ∃y(y = c)' }).getAttribute('aria-pressed')).toBe('true')
    expect(rules(container)).toEqual(['existential', 'claim:existence-partial', 'claim:existence-identity', 'transitivity'])
    expect(container.querySelector('.ca-ground-preset-check')?.textContent).toContain('matches')
    fireEvent.click(screen.getAllByRole('button', { name: 'Show the grounds of [Ec]' })[0] as Element)
    const sets = [...container.querySelectorAll('.ca-ground-sets')].at(-1)
    expect(sets?.textContent).toContain('partially grounds Ex')
  })
})

describe('DiscernibilityPanel', () => {
  it('switches focus with the preset and keeps every table inside a closed drawer', () => {
    const { container } = render(<DiscernibilityPanel doc={getGroundCase('black-spheres-2mi')} initialPreset="shared-qualities" locale="en" />)
    const drawer = () => container.querySelector('details') as HTMLDetailsElement
    expect(drawer()).not.toBeNull()
    expect(drawer().open).toBe(false)
    expect([...container.querySelectorAll('table')].every((table) => drawer().contains(table))).toBe(true)
    expect(container.querySelector('.ca-ground-headline')?.textContent).toContain('share every qualitative property')
    fireEvent.click(container.querySelector('[data-preset="weak"]') as Element)
    expect(container.querySelector('.ca-ground-headline')?.textContent).toContain('Weakly discernible')
    expect(container.querySelector('.ca-ground-edge[data-witness="true"]')).not.toBeNull()
    fireEvent.click(drawer().querySelector('summary') as Element)
    expect(drawer().querySelector('[data-mode="relations"]')?.hasAttribute('hidden')).toBe(false)
    fireEvent.click(within(drawer()).getByRole('button', { name: 'Properties' }))
    expect(drawer().querySelector('[data-mode="properties"]')?.hasAttribute('hidden')).toBe(false)
    expect(drawer().querySelectorAll('[data-mode]:not([hidden])')).toHaveLength(1)
  })

  it('uses the host focus again when a reader leaves the preset', () => {
    const { container } = render(<DiscernibilityPanel doc={getGroundCase('black-spheres-2mi')} show={['verdicts']} initialPreset="weak" />)
    const mode = () => container.querySelector('[data-mode]:not([hidden])')?.getAttribute('data-mode')
    expect(mode()).toBe('relations')
    fireEvent.click(container.querySelector('[data-individual="pollux"]') as Element)
    expect(mode()).toBe('verdicts')
    expect(container.querySelector('.ca-ground-stage')?.getAttribute('data-pair')).toBe('pollux,pollux')
  })

  it('picks a pair by clicking or pressing Enter on two individuals', () => {
    const { container } = render(<DiscernibilityPanel doc={getGroundCase('eiffel-self')} />)
    expect(container.querySelector('.ca-ground-side')?.getAttribute('data-pair')).toBe('eiffel,eiffel')
    const louvre = container.querySelector('[data-individual="louvre"]') as Element
    fireEvent.keyDown(louvre, { key: 'Enter' })
    expect(container.querySelector('.ca-ground-side')?.getAttribute('data-pair')).toBe('eiffel,louvre')
    expect(container.querySelector('[data-kind="relative"]')?.getAttribute('data-holds')).toBe('true')
  })

  it('turns the property proposal’s conflict into no ground when necessitation is off', () => {
    const { container } = render(<DiscernibilityPanel doc={getGroundCase('black-spheres-10m')} initialPreset="necessitation" />)
    const verdict = () => container.querySelector('tr[data-proposal="property"]')?.getAttribute('data-verdict')
    expect(verdict()).toBe('necessitation-conflict')
    fireEvent.click(within(screen.getByRole('group', { name: '立基的必然性' })).getByRole('button', { name: '關' }))
    expect(verdict()).toBe('no-ground')
    expect(container.querySelector('.ca-ground-headline')?.textContent).toBe('性質方案：沒有立基')
    expect(container.textContent).toContain('不再推出同一，但仍說不出相異的立基')
  })
})

describe('ProposalTable', () => {
  it('opens a row’s report from a cell', () => {
    const rows = [
      { doc: getGroundCase('eiffel-self'), pair: ['eiffel', 'eiffel'] as const },
      { doc: getGroundCase('black-spheres-2mi'), pair: ['castor', 'pollux'] as const },
    ]
    const { container } = render(<ProposalTable rows={rows} proposals={['property', 'weak']} />)
    const cells = [...container.querySelectorAll('td[data-verdict]')].map((td) => td.getAttribute('data-verdict'))
    expect(cells).toEqual(['explained', 'explained', 'necessitation-conflict', 'explained'])
    fireEvent.click(screen.getByText('計算細節'))
    fireEvent.click(container.querySelector('tr[data-row="1"] td[data-proposal="weak"] button') as Element)
    expect(container.querySelector('.ca-ground-side')?.getAttribute('data-pair')).toBe('castor,pollux')
  })
})

describe('StructureView', () => {
  it('takes its language from the entry’s LocaleProvider', () => {
    const { container } = render(
      <LocaleProvider locale="en">
        <StructureView doc={getGroundCase('black-spheres-2mi')} />
      </LocaleProvider>,
    )
    expect(container.textContent).toContain('two miles apart')
    expect(container.querySelector('[data-qualitative="false"]')?.textContent).toBe('two miles from Castor · distinctive')
  })
})
