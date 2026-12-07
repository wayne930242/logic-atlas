// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { getStructureCase } from '../cases/index.ts'
import { GroundStructureView, LocaleProvider, ParthoodView } from '../index.ts'

afterEach(cleanup)

describe('GroundStructureView', () => {
  it('draws S2 with boxes and says Full Foundations fails, naming the unfounded nodes', () => {
    const { container } = render(<GroundStructureView doc={getStructureCase('dixon-s2')} locale="en" />)
    expect(container.querySelector('.ca-gs-answer')?.textContent).not.toMatch(/[?？]|^(Yes|No):/)
    expect(container.querySelectorAll('.ca-gs-box')).toHaveLength(4)
    expect(container.querySelectorAll('.ca-gs-link[data-kind="partial"]')).toHaveLength(4)
    expect(container.querySelectorAll('.ca-gs-link[data-kind="proper"]')).toHaveLength(2)
    expect(container.querySelector('.ca-gs-stage')?.getAttribute('data-full-foundations')).toBe('false')
    expect(container.querySelector('.ca-gs-headline')?.textContent).toContain('no full ground')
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

  it('keeps the drawing, legend, priority controls and author caption without analysis', () => {
    const { container } = render(<GroundStructureView doc={getStructureCase('bevan-h')} analysis={false} caption={<em>優先序</em>} />)
    expect(container.querySelector('figcaption em')?.textContent).toBe('優先序')
    expect(container.querySelector('.ca-gs-label')?.textContent).toContain('Bevan')
    expect(container.querySelector('.ca-gs-legend li')).not.toBeNull()
    fireEvent.click(container.querySelector('[data-priority="R2"]')!)
    expect(container.querySelector('[data-order="R1"]')).not.toBeNull()
    expect(container.querySelector('[data-order="R2"]')).toBeNull()
    expect(container.querySelector('.ca-gs-answer, .ca-gs-note, details')).toBeNull()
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
    expect(container.querySelector('.ca-gs-answer')?.textContent).toContain('Atom a has only itself as a part')
  })

  it('keeps the caption and lets the reader change pairs without showing preset verdicts', () => {
    const { container } = render(<ParthoodView doc={getStructureCase('parthood-atoms')} analysis={false} caption={<em>原子</em>} />)
    fireEvent.click(container.querySelector('[data-preset="atom-self"]')!)
    expect(container.querySelector('.ca-gs-stage')?.getAttribute('data-pair')).toBe('a,a')
    expect(container.querySelector('.ca-gs-legend')).not.toBeNull()
    expect(container.querySelector('figcaption em')?.textContent).toBe('原子')
    expect(container.querySelector('.ca-gs-answer, .ca-gs-preset-check, details')).toBeNull()
  })

  it('reports an unknown preset id', () => {
    const { container } = render(<ParthoodView doc={getStructureCase('parthood-spheres')} presets={['nope']} locale="en" />)
    expect(container.querySelector('[role="alert"]')?.textContent).toContain('no preset nope')
  })
})
