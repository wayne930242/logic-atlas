import { useMemo } from 'react'
import type { StructureKind } from '../data/load.ts'
import { parseStructureJson } from '../data/load.ts'
import type { StructureProblem } from '../data/problems.ts'
import type { StructureCaseDoc } from '../data/schema.ts'
import type { StructureDocInput } from './frame.tsx'

export type LoadedStructure<D> = { readonly ok: true; readonly doc: D } | { readonly ok: false; readonly errors: readonly StructureProblem[] }

/** The document checked once per value, as the kind the figure draws. */
export function useStructureDoc<K extends StructureKind>(doc: StructureDocInput, kind: K): LoadedStructure<Extract<StructureCaseDoc, { kind: K }>> {
  return useMemo(() => parseStructureJson(doc, kind), [doc, kind])
}
