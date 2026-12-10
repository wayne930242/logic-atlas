// `logic-atlas/ground/structure`: pictures of structures — grounding structures (Dixon's Fig. 16.2,
// Bevan's Figs 1–2) and finite parthood models as Hasse diagrams (Varzi, SEP "Mereology") — with the
// engine that answers for them. Built apart from `logic-atlas/ground`; the cases are in
// `logic-atlas/ground/structure/cases`.
import './structure.css'

export type { GroundStructureViewProps } from './components/GroundStructureView.tsx'
export { GroundStructureView } from './components/GroundStructureView.tsx'
export type { ParthoodViewProps } from './components/ParthoodView.tsx'
export { ParthoodView } from './components/ParthoodView.tsx'
export { TruthmakerView } from './components/TruthmakerView.tsx'
export type { TruthmakerViewProps } from './components/TruthmakerView.tsx'
export { analyzeTruthmaker } from './engine/truthmaker.ts'
export type { TruthmakerReport } from './engine/truthmaker.ts'
export type { TruthmakerModelDoc, TruthmakerModelInput, TruthmakerPreset } from './data/schema.ts'
export type { StructureCommonProps, StructureDocInput } from './components/frame.tsx'

export type { Locale } from '../../components/i18n/messages.ts'
export { DEFAULT_LOCALE, LANGUAGE_NAMES, LocaleProvider } from '../../components/i18n/messages.ts'

export type { StructureImportResult, StructureKind, StructureMismatch } from './data/load.ts'
export { MAX_STRUCTURE_DOC_CHARS, analyzeStructureGrounding, checkStructureDoc, checkStructureExpectations, groundingSpec, parseStructureJson, parthoodModel, structureText } from './data/load.ts'
export type { StructureProblem, StructureProblemCode, StructureProblemParams } from './data/problems.ts'
export { STRUCTURE_PROBLEMS_EN, structureProblemText } from './data/problems.ts'
export type { GroundingStructureDoc, GroundingStructureInput, PairPreset, ParthoodModelDoc, ParthoodModelInput, StructureCaseDoc, StructureCaseInput, StructureText } from './data/schema.ts'
export { groundingStructureSchema, parthoodModelSchema, structureCaseSchema, truthmakerModelSchema } from './data/schema.ts'

export type { GroundingIssue, GroundingReport, GroundingSpec } from './engine/grounding.ts'
export { analyzeGrounding, groundingIssues, partialGroundRelation } from './engine/grounding.ts'
export type { PairParthood, ParthoodModel, ParthoodReport, ParthoodVerdict } from './engine/parthood.ts'
export { PARTHOOD_VERDICTS, analyzeParthood, parthoodPair, parthoodRelation } from './engine/parthood.ts'
export type { FiniteRelation, RelationCheck, RelationProperty, RelationReduction } from '../../logic/relations.ts'
export { checkAntisymmetry, checkRelation, transitiveClosure, transitiveReduction } from '../../logic/relations.ts'
