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
  it('names the unmatched member in Fig. 2 and checks both witnesses in Fig. 3', () => {
    expect(renderToStaticMarkup(<CorrespondenceView locale="en" doc={correspondenceCases[1]!} />)).toContain('h has no partner')
    expect(renderToStaticMarkup(<CorrespondenceView doc={correspondenceCases[2]!} />).match(/data-bijection="true"/g)).toHaveLength(2)
  })
  it('draws one pair of boxes per orbit with labelled classical particles only', () => {
    const markup = renderToStaticMarkup(<ParticleArrangements doc={particleCase} />)
    expect(markup.match(/<rect /g)).toHaveLength(16)
    expect(markup.match(/>a<\/text>/g)).toHaveLength(4)
  })
})
