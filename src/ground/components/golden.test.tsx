// Markup baseline of the ground figures: each figure on the bundled cases, per preset, in both languages.
// Re-record an intended change with `GOLDEN_UPDATE=1 pnpm vitest run src/ground/components/golden.test.tsx`.
import type { ReactNode } from 'react'
import { describe } from 'vitest'
import { getGroundCase, listGroundCases, loadIdentityComparisons } from '../cases/index.ts'
import { LightConeView } from '../spacetime/index.ts'
import * as cones from '../spacetime/cases/index.ts'
import { goldenSuite } from '../../components/golden/harness.ts'
import { DiscernibilityPanel } from './DiscernibilityPanel.tsx'
import { GroundChecker } from './GroundChecker.tsx'
import { ProposalTable } from './ProposalTable.tsx'
import { StructureView } from './StructureView.tsx'

const comparison = await loadIdentityComparisons()
const subjects: Record<string, Record<string, () => ReactNode>> = {
  StructureView: Object.fromEntries(listGroundCases().map((doc) => [doc.id, () => <StructureView doc={doc} />])),
  LightConeView: { separations: () => <LightConeView doc={cones.separations} />, journeys: () => <LightConeView doc={cones.journeys} /> },
  ProposalTable: {
    'identity-element': () => <ProposalTable {...comparison} />,
    'identity-fundamental': () => (
      <ProposalTable
        rows={[
          { doc: getGroundCase('eiffel-self'), pair: ['eiffel', 'eiffel'] },
          { doc: getGroundCase('black-spheres-2mi'), pair: ['castor', 'pollux'] },
        ]}
        proposals={['property', 'weak']}
      />
    ),
  },
}
for (const doc of listGroundCases()) {
  for (const p of doc.presets ?? []) {
    const name = p.query.kind === 'pair' ? 'DiscernibilityPanel' : 'GroundChecker'
    subjects[name] ??= {}
    const Figure = name === 'DiscernibilityPanel' ? DiscernibilityPanel : GroundChecker
    ;(subjects[name] as Record<string, () => ReactNode>)[`${doc.id}:${p.id}`] = () => <Figure doc={doc} initialPreset={p.id} />
  }
}

describe('ground figures markup', () => {
  goldenSuite(import.meta.url, subjects)
})
