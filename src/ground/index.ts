// `logic-atlas/ground`: identity and grounding figures (discernibility on finite structures, grounding
// derivations), their case documents and the ground engine. The engine and the data functions need no
// React; the components render on the server. The bundled cases are in `logic-atlas/ground/cases`.
import './ground.css'

export type { StructureViewProps } from './components/StructureView.tsx'
export { StructureView } from './components/StructureView.tsx'
export type { DiscernibilityPanelProps } from './components/DiscernibilityPanel.tsx'
export { DiscernibilityPanel } from './components/DiscernibilityPanel.tsx'
export type { ProposalTableProps, ProposalTableRow } from './components/ProposalTable.tsx'
export { ProposalTable } from './components/ProposalTable.tsx'
export type { GroundCheckerProps } from './components/GroundChecker.tsx'
export { GroundChecker } from './components/GroundChecker.tsx'
export type { GroundCommonProps, GroundDocInput, GroundPresetsProp } from './components/parts.tsx'

export type { Locale } from '../components/i18n/messages.ts'
export { DEFAULT_LOCALE, LANGUAGE_NAMES, LocaleProvider } from '../components/i18n/messages.ts'

export type { GroundImportResult } from './data/load.ts'
export { MAX_GROUND_DOC_CHARS, checkGroundDoc, closedFormula, groundText, parseGroundJson } from './data/load.ts'
export type { CaseProposal, ClaimSpec, GroundCase } from './data/case.ts'
export { MAX_SYMBOLS, compileCase, premisesFor } from './data/case.ts'
export type { GroundAnalysis, PairAnalysis, VariantNote } from './data/analyze.ts'
export { analyzeGround, analyzePair } from './data/analyze.ts'
export type { PresetMismatch } from './data/presets.ts'
export { checkPreset, checkPresets, runPreset } from './data/presets.ts'
export type { GroundCaseDoc, GroundCaseInput, GroundExpect, GroundPreset, GroundPresetInput, GroundQuery, GroundText, PairExpect, Section } from './data/schema.ts'
export { groundCaseSchema, presetSchema } from './data/schema.ts'

export * from './engine/index.ts'
