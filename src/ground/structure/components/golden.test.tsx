// Markup baseline of the structure figures: each bundled case (parthood models per preset), in both languages.
// Re-record an intended change with `GOLDEN_UPDATE=1 pnpm vitest run src/ground/structure/components/golden.test.tsx`.
import type { ReactNode } from 'react'
import { describe } from 'vitest'
import { listStructureCases } from '../cases/index.ts'
import { goldenSuite } from '../../../components/golden/harness.ts'
import { GroundStructureView } from './GroundStructureView.tsx'
import { ParthoodView } from './ParthoodView.tsx'

import { TruthmakerView } from './TruthmakerView.tsx'

const subjects: Record<string, Record<string, () => ReactNode>> = { GroundStructureView: {}, ParthoodView: {}, TruthmakerView: {} }
for (const doc of listStructureCases()) {
  if (doc.kind === 'grounding-structure') {
    ;(subjects.GroundStructureView as Record<string, () => ReactNode>)[doc.id] = () => <GroundStructureView doc={doc} />
    continue
  }
  if (doc.kind === 'truthmaker-model') {
    for (const p of doc.presets) subjects.TruthmakerView![`${doc.id}:${p.id}`] = () => <TruthmakerView doc={doc} presets={false} initialPreset={p.id} />
    continue
  }
  for (const p of doc.presets ?? []) (subjects.ParthoodView as Record<string, () => ReactNode>)[`${doc.id}:${p.id}`] = () => <ParthoodView doc={doc} initialPreset={p.id} />
}

describe('structure figures markup', () => {
  goldenSuite(import.meta.url, subjects)
})
