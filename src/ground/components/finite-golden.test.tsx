import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { goldenSuite } from '../../components/golden/harness.ts'
import { matchingCases, correspondenceCases, particleCase } from '../pairing/cases/index.ts'
import { IdentityHypotheses } from './IdentityHypotheses.tsx'
import { CorrespondenceView } from './CorrespondenceView.tsx'
import { ParticleArrangements } from './ParticleArrangements.tsx'

describe('published finite diagrams in both languages', () => {
  goldenSuite(import.meta.url, {
    IdentityHypotheses: Object.fromEntries(matchingCases.map((doc) => [doc.id, () => <IdentityHypotheses doc={doc} />])),
    CorrespondenceView: Object.fromEntries(correspondenceCases.map((doc) => [doc.id, () => <CorrespondenceView doc={doc} />])),
    ParticleArrangements: { [particleCase.id]: () => <ParticleArrangements doc={particleCase} /> },
  })
  it('marks both non-M partitions on p. 71 and only valid partitions on p. 72', () => {
    const draw = (i: number) => renderToStaticMarkup(<IdentityHypotheses locale="en" doc={matchingCases[i]!} />)
    expect(draw(0).match(/not an M-relation/g)).toHaveLength(2)
    expect(draw(1)).not.toContain('not an M-relation')
    expect(draw(1)).toContain('3 classes · maximal')
  })
  it('keeps p. 72’s middle row in the book’s order', () => {
    const rows = [...renderToStaticMarkup(<IdentityHypotheses locale="en" doc={matchingCases[1]!} />).matchAll(/<text font-size="15">([^<]*)<\/text>/g)].map((m) => m[1])
    expect(rows.slice(1, 4)).toEqual(['{{w},{x,y},{z}}', '{{w,x},{y},{z}}', '{{w},{x},{y,z}}'])
  })
  it('draws no arrows in Fig. 2 and gives the computed count verdict', () => {
    const fig2 = renderToStaticMarkup(<CorrespondenceView locale="en" doc={correspondenceCases[1]!} />)
    expect(fig2).not.toContain('marker-end')
    expect(fig2).not.toContain('stroke-dasharray')
    expect(fig2).toContain('F has 3 members and G has 4; no pairing can be a bijection.')
    expect(fig2).not.toContain('has no partner')
  })
  it('checks both witnesses in Fig. 3 and labels the reduced concepts F⁻ˣ and G⁻ʸ', () => {
    const fig3 = renderToStaticMarkup(<CorrespondenceView locale="en" doc={correspondenceCases[2]!} />)
    expect(fig3.match(/data-bijection="true"/g)).toHaveLength(2)
    expect(fig3).toContain('aria-label="F⁻ˣ"')
    expect(fig3).toContain('aria-label="G⁻ʸ"')
    expect(fig3).toContain('Remove x from F and y from G.')
  })
  it('words the concepts’ own names in the count verdict', () => {
    const knives = correspondenceCases[3]!
    const markup = renderToStaticMarkup(<CorrespondenceView locale="en" doc={{ ...knives, right: [...knives.right, 'f₃'], pairs: [] }} />)
    expect(markup).toMatch(/has 2 members and .+ has 3; no pairing/)
    expect(markup).not.toContain('F has')
  })
  it('shows a problem box for input it cannot draw, instead of throwing', () => {
    const fig1 = correspondenceCases[0]!
    const code = (markup: string) => /role="alert" data-code="([^"]+)"/.exec(markup)?.[1]
    expect(code(renderToStaticMarkup(<CorrespondenceView doc={{ ...fig1, pairs: [['a', 'z']] }} />))).toBe('pair-outside')
    expect(code(renderToStaticMarkup(<CorrespondenceView doc={{ ...fig1, pairs: [['a', 'e']], remove: ['a', 'e'] }} />))).toBe('remove-needs-bijection')
    expect(code(renderToStaticMarkup(<IdentityHypotheses doc={{ ...matchingCases[0]!, items: [...'abcdefg'], edges: [] }} />))).toBe('item-count')
    expect(code(renderToStaticMarkup(<IdentityHypotheses doc={{ ...matchingCases[0]!, edges: [['x', 'q']] }} />))).toBe('unknown-endpoint')
  })
  it('draws one pair of boxes per orbit with labelled classical particles only', () => {
    const markup = renderToStaticMarkup(<ParticleArrangements doc={particleCase} />)
    expect(markup.match(/<rect /g)).toHaveLength(16)
    expect(markup.match(/>a<\/text>/g)).toHaveLength(4)
    expect(markup).toContain('馬克士威–波茲曼統計')
    expect(renderToStaticMarkup(<ParticleArrangements doc={particleCase} locale="en" />)).toContain('Fermi–Dirac statistics')
  })
})
