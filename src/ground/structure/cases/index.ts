import type { StructureCaseInput } from '../data/schema.ts'

/**
 * `logic-atlas/ground/structure/cases`: the bundled grounding structures and parthood models (CC BY 4.0,
 * each with its sources and figure). The figures never import this module; a host passes
 * `getStructureCase(id)` as a figure's `doc`.
 */

const files = import.meta.glob<StructureCaseInput>('./*.json', { eager: true, import: 'default' })

const CASES: Readonly<Record<string, StructureCaseInput>> = Object.fromEntries(Object.entries(files).map(([path, doc]) => [path.replace(/^.*\/(.*)\.json$/, '$1'), doc]))

/** Every bundled case id, sorted. */
export const structureCaseIds: readonly string[] = Object.keys(CASES).sort()

/** The bundled case `id`, as written; throws on an unknown id. */
export function getStructureCase(id: string): StructureCaseInput {
  const doc = CASES[id]
  if (doc === undefined) throw new Error(`no structure case ${id}; the cases are ${structureCaseIds.join(', ')}`)
  return doc
}

/** Every bundled case. */
export function listStructureCases(): readonly StructureCaseInput[] {
  return structureCaseIds.map(getStructureCase)
}
