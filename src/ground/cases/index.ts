import type { GroundCaseInput } from '../data/schema.ts'

/**
 * `logic-atlas/ground/cases`: the bundled ground cases (CC BY 4.0, each with its sources and pages).
 * The figures never import this module; a host passes `getGroundCase(id)` as a figure's `doc`.
 */

const files = import.meta.glob<GroundCaseInput>('./*.json', { eager: true, import: 'default' })

const CASES: Readonly<Record<string, GroundCaseInput>> = Object.fromEntries(Object.entries(files).map(([path, doc]) => [path.replace(/^.*\/(.*)\.json$/, '$1'), doc]))

/** Article-specific casebooks load on demand so the original synchronous registry stays small. */
export async function loadIdentityComparisons() {
  const { identityComparisons } = await import('./extensions/identity-element.ts')
  return identityComparisons(getGroundCase('black-spheres-2mi'), getGroundCase('coinciding-spheres'))
}

/** Every bundled case id, sorted. */
export const groundCaseIds: readonly string[] = Object.keys(CASES).sort()

/** The bundled case `id`, as written; throws on an unknown id. */
export function getGroundCase(id: string): GroundCaseInput {
  const doc = CASES[id]
  if (doc === undefined) throw new Error(`no ground case ${id}; the cases are ${groundCaseIds.join(', ')}`)
  return doc
}

/** Every bundled case. */
export function listGroundCases(): readonly GroundCaseInput[] {
  return groundCaseIds.map(getGroundCase)
}
