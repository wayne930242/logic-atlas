// Runs in the node environment: no window, no document.
import type { FunctionComponent } from 'react'
import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { getStructureCase } from '../cases/index.ts'

const FIGURES = [
  ['GroundStructureView', { doc: getStructureCase('dixon-s2') }, 'data-full-foundations="false"'],
  ['GroundStructureView', { doc: getStructureCase('bevan-h') }, 'data-order="R2"'],
  ['TruthmakerView', { doc: getStructureCase('truthmaker-abstract'), presets: false, initialPreset: 'both' }, 'data-ground="true" data-c1="true" data-c2="true"'],
  ['ParthoodView', { doc: getStructureCase('parthood-mutual') }, 'data-verdict="necessitation-conflict"'],
] as const

describe('structure figures on the server', () => {
  it('import without a DOM', async () => {
    expect(typeof globalThis.window).toBe('undefined')
    const mod = await import('../index.ts')
    expect(typeof mod.ParthoodView).toBe('function')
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
})
