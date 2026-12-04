// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { getStructureCase } from '../cases/index.ts'
import { GroundStructureView, LocaleProvider, ParthoodView } from '../index.ts'

afterEach(cleanup)

describe('GroundStructureView', () => {
  it('draws S2 with boxes and says Full Foundations fails, naming the unfounded nodes', () => {
    const { container } = render(<GroundStructureView doc={getStructureCase('dixon-s2')} locale="en" />)
    expect(container.querySelectorAll('.ca-gs-box')).toHaveLength(4)
    expect(container.querySelectorAll('.ca-gs-link[data-kind="partial"]')).toHaveLength(4)
    expect(container.querySelectorAll('.ca-gs-link[data-kind="proper"]')).toHaveLength(2)
    expect(container.querySelector('.ca-gs-stage')?.getAttribute('data-full-foundations')).toBe('false')
    expect(container.querySelector('.ca-gs-headline')?.textContent).toContain('No:')
    expect(container.querySelector('[data-node="a0"]')?.getAttribute('data-unfounded')).toBe('true')
    expect(container.querySelector('[data-node="b"]')?.getAttribute('data-fundamental')).toBe('true')
    expect([...container.querySelectorAll('.ca-gs-legend li')].map((li) => li.getAttribute('data-kind'))).toEqual(['partial', 'proper', 'box'])
  })

  it('writes each ground on the left of what it grounds, and an unfounded node without <', () => {
    const { container } = render(<GroundStructureView doc={getStructureCase('dixon-s2')} locale="en" />)
    fireEvent.click(screen.getByText('Calculation details'))
    const listed = container.querySelector('li[data-grounded="a0"]')?.textContent ?? ''
    expect(listed.startsWith('{')).toBe(true)
    expect(listed.indexOf('}')).toBeLessThan(listed.indexOf('<'))
    const cut = container.querySelector('[data-cut="a0"]')
    expect(cut?.getAttribute('data-found')).toBe('false')
    expect(cut?.textContent).not.toContain('<')
    expect(cut?.textContent).toMatch(/: none$/)
  })

  it('S1 holds: every a_n is fully grounded by b, found by Full Cut', () => {
    const { container } = render(<GroundStructureView doc={getStructureCase('dixon-s1')} />)
    expect(container.querySelector('.ca-gs-stage')?.getAttribute('data-full-foundations')).toBe('true')
    fireEvent.click(screen.getByText('計算細節'))
    expect(container.querySelector('[data-cut="a0"]')?.getAttribute('data-found')).toBe('true')
  })

  it('toggles each of Bevan’s priority orders', () => {
    const { container } = render(
      <LocaleProvider locale="en">
        <GroundStructureView doc={getStructureCase('bevan-h')} />
      </LocaleProvider>,
    )
    expect(container.querySelectorAll('.ca-gs-tie')).toHaveLength(6)
    expect(container.querySelectorAll('.ca-gs-link[data-kind="arrow"] .ca-gs-head')).toHaveLength(8)
    fireEvent.click(container.querySelector('[data-priority="R2"]') as Element)
    expect(container.querySelector('[data-priority="R2"]')?.getAttribute('aria-pressed')).toBe('false')
    expect([...container.querySelectorAll('.ca-gs-tie')].map((p) => p.getAttribute('data-order'))).toEqual(['R1', 'R1', 'R1'])
  })

  it('shows the problem of a document of the other kind', () => {
    const { container } = render(<GroundStructureView doc={getStructureCase('parthood-mutual')} locale="en" />)
    expect(container.querySelector('[role="alert"]')?.getAttribute('data-code')).toBe('wrong-kind')
  })
})

describe('ParthoodView', () => {
  it('mutual parthood: antisymmetry fails and the proposal conflicts with the model', () => {
    const { container } = render(<ParthoodView doc={getStructureCase('parthood-mutual')} locale="en" />)
    expect(container.querySelectorAll('.ca-gs-part[data-kind="mutual"]')).toHaveLength(1)
    expect(container.querySelector('.ca-gs-stage')?.getAttribute('data-verdict')).toBe('necessitation-conflict')
    expect(container.textContent).toContain('Antisymmetry fails: x and y are part of each other yet two, so x = y does not follow.')
    expect(container.querySelector('.ca-gs-preset-check')?.getAttribute('data-ok')).toBe('true')
  })

  it('picks a pair by clicking two individuals and leaves the preset', () => {
    const { container } = render(<ParthoodView doc={getStructureCase('parthood-bottle-burger')} />)
    expect(container.querySelector('.ca-gs-stage')?.getAttribute('data-pair')).toBe('bottle,burger')
    fireEvent.click(container.querySelector('[data-node="bottle"]') as Element)
    expect(container.querySelector('.ca-gs-stage')?.getAttribute('data-pair')).toBe('burger,bottle')
    expect(container.querySelector('[data-preset="distinct"]')?.getAttribute('aria-pressed')).toBe('false')
    fireEvent.keyDown(container.querySelector('[data-node="burger"]') as Element, { key: 'Enter' })
    expect(container.querySelector('.ca-gs-stage')?.getAttribute('data-pair')).toBe('bottle,burger')
    expect(container.querySelector('.ca-gs-headline')?.textContent).toContain('至少有一方')
  })

  it('marks the atoms and the continuing branch of Varzi’s Fig. 6', () => {
    const { container } = render(<ParthoodView doc={getStructureCase('parthood-atoms')} initialPreset="atom-self" locale="en" />)
    expect([...container.querySelectorAll('[data-atom="true"]')].map((g) => g.getAttribute('data-node'))).toEqual(['a', 'b', 'c'])
    expect(container.querySelector('[data-continues="z"]')).not.toBeNull()
    expect(container.querySelector('.ca-gs-stage')?.getAttribute('data-pair')).toBe('a,a')
  })

  it('reports an unknown preset id', () => {
    const { container } = render(<ParthoodView doc={getStructureCase('parthood-spheres')} presets={['nope']} locale="en" />)
    expect(container.querySelector('[role="alert"]')?.textContent).toContain('no preset nope')
  })
})
