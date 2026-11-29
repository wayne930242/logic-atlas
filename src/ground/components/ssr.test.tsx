// Runs in the node environment: no window, no document.
import type { FunctionComponent } from 'react'
import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { getGroundCase } from '../cases/index.ts'

const gc = getGroundCase

const FIGURES = [
  ['StructureView', { doc: gc('black-spheres-2mi') }, 'data-individual="pollux"'],
  ['DiscernibilityPanel', { doc: gc('black-spheres-2mi'), initialPreset: 'weak' }, 'data-witness="d2"'],
  ['ProposalTable', { rows: [{ doc: gc('eiffel-self'), pair: ['eiffel', 'eiffel'] }] }, 'data-verdict="explained"'],
  ['GroundChecker', { doc: gc('black-spheres-2mi'), initialPreset: 'irr-conditional' }, 'data-rule="transitivity"'],
] as const

describe('ground figures on the server', () => {
  it('import without a DOM', async () => {
    expect(typeof globalThis.window).toBe('undefined')
    const mod = await import('../index.ts')
    expect(typeof mod.GroundChecker).toBe('function')
  })

  it.each(FIGURES)('render %s with its figure in the markup, in both languages', async (name, props, marker) => {
    const mod = (await import('../index.ts')) as unknown as Record<string, FunctionComponent<object>>
    const figure = mod[name] as FunctionComponent<object>
    const zh = renderToString(createElement(figure, props as object))
    const en = renderToString(createElement(figure, { ...props, locale: 'en' } as object))
    expect(zh).toContain(marker)
    expect(en).toContain(marker)
    expect(zh).toContain('lang="zh-TW"')
    expect(en).toContain('lang="en"')
    expect(zh).not.toContain('ca-doc-error')
  })

  it('shows the problems of a case it cannot draw', async () => {
    const { GroundChecker, DiscernibilityPanel } = await import('../index.ts')
    const bad = renderToString(createElement(GroundChecker, { doc: { ...gc('eiffel-self'), ground: { targets: ['Spire(eiffel)'] } } }))
    expect(bad).toContain('data-code="unknown-symbol"')
    expect(bad).toContain('Spire 不是對象')
    const preset = renderToString(createElement(DiscernibilityPanel, { doc: gc('eiffel-self'), presets: ['nope'], locale: 'en' }))
    expect(preset).toContain('data-code="unknown-preset"')
    expect(preset).toContain('no preset nope')
  })
})
