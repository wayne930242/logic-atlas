import type { FiniteRelation } from './relations.ts'

/**
 * A finite many-sorted structure: individuals, names that refer to them, one-place properties and
 * two-place relations given by their extensions, each marked qualitative or not. Shared by the ground
 * figures (discernibility, grounding derivations) and, later, by worlds that each carry a structure.
 * Pure: no formulas here; a caller that defines a property by a formula computes its extension first.
 */

/** The sorts a structure's symbols belong to. */
export type StructureSort = 'individual' | 'property' | 'relation'

export interface StructureProperty {
  readonly id: string
  /** Qualitative properties mention no particular individual ("is blue"); others do ("two miles from Castor"). */
  readonly qualitative: boolean
  /** The individuals that have it. */
  readonly extension: readonly string[]
  /** For a haecceity λx.(x = o), the individual o; such a property is never qualitative. */
  readonly haecceityOf?: string
}

export interface StructureRelation {
  readonly id: string
  readonly qualitative: boolean
  /** The pairs (a, b) with a R b. */
  readonly pairs: readonly (readonly [string, string])[]
}

export interface FiniteStructure {
  /** The domain, in a fixed order. */
  readonly individuals: readonly string[]
  /** Name → the individual it refers to; every individual's own id is also a name for it. */
  readonly names: Readonly<Record<string, string>>
  readonly properties: readonly StructureProperty[]
  readonly relations: readonly StructureRelation[]
}

/** The most individuals whose automorphisms are enumerated (8! = 40320 permutations). */
export const MAX_AUTOMORPHISM_INDIVIDUALS = 8

/** What `checkStructure` finds wrong, by code; `name` is the offending id. */
export type StructureIssue =
  | { readonly code: 'duplicate-id'; readonly sort: StructureSort; readonly name: string }
  | { readonly code: 'unknown-individual'; readonly sort: StructureSort; readonly name: string; readonly individual: string }
  | { readonly code: 'name-clash'; readonly name: string }

/** Ids that repeat, names or extensions that point at no individual, names that reuse a property or relation id. */
export function checkStructure(s: FiniteStructure): StructureIssue[] {
  const issues: StructureIssue[] = []
  const individuals = new Set<string>()
  for (const o of s.individuals) {
    if (individuals.has(o)) issues.push({ code: 'duplicate-id', sort: 'individual', name: o })
    individuals.add(o)
  }
  const symbols = new Set<string>()
  const known = (sort: StructureSort, name: string, o: string) => {
    if (!individuals.has(o)) issues.push({ code: 'unknown-individual', sort, name, individual: o })
  }
  for (const p of s.properties) {
    if (symbols.has(p.id) || individuals.has(p.id)) issues.push({ code: 'duplicate-id', sort: 'property', name: p.id })
    symbols.add(p.id)
    for (const o of p.extension) known('property', p.id, o)
    if (p.haecceityOf !== undefined) known('property', p.id, p.haecceityOf)
  }
  for (const r of s.relations) {
    if (symbols.has(r.id) || individuals.has(r.id)) issues.push({ code: 'duplicate-id', sort: 'relation', name: r.id })
    symbols.add(r.id)
    for (const [a, b] of r.pairs) {
      known('relation', r.id, a)
      known('relation', r.id, b)
    }
  }
  for (const [name, o] of Object.entries(s.names)) {
    if (symbols.has(name)) issues.push({ code: 'name-clash', name })
    known('individual', name, o)
  }
  return issues
}

/** The individual `name` refers to, or undefined. An individual's id refers to itself. */
export function referent(s: FiniteStructure, name: string): string | undefined {
  const o = s.names[name]
  if (o !== undefined) return o
  return s.individuals.includes(name) ? name : undefined
}

/** Every name, the individuals' own ids first, then the extra names in their order. */
export function namesOf(s: FiniteStructure): string[] {
  const out = [...s.individuals]
  for (const name of Object.keys(s.names)) if (!out.includes(name)) out.push(name)
  return out
}

export function propertyById(s: FiniteStructure, id: string): StructureProperty | undefined {
  return s.properties.find((p) => p.id === id)
}

export function relationById(s: FiniteStructure, id: string): StructureRelation | undefined {
  return s.relations.find((r) => r.id === id)
}

export function hasProperty(p: StructureProperty, o: string): boolean {
  return p.extension.includes(o)
}

export function relates(r: StructureRelation, a: string, b: string): boolean {
  return r.pairs.some(([x, y]) => x === a && y === b)
}

/** A relation as the carrier and pairs `checkRelation` reads. */
export function finiteRelation(s: FiniteStructure, r: StructureRelation): FiniteRelation {
  return { elements: s.individuals, pairs: r.pairs }
}

/** λx.(x = o) for every individual o, named `=o`: non-qualitative properties that hold of o alone. */
export function haecceities(s: FiniteStructure): StructureProperty[] {
  return s.individuals.map((o) => ({ id: `=${o}`, qualitative: false, extension: [o], haecceityOf: o }))
}

/** A permutation of the domain, as individual → image. */
export type Automorphism = Readonly<Record<string, string>>

/**
 * The permutations of the domain that preserve every qualitative property and relation (with
 * `qualitativeOnly` false, every property and relation). The identity comes first. Throws past
 * {@link MAX_AUTOMORPHISM_INDIVIDUALS} individuals.
 */
export function automorphisms(s: FiniteStructure, qualitativeOnly = true): Automorphism[] {
  const xs = s.individuals
  if (xs.length > MAX_AUTOMORPHISM_INDIVIDUALS) throw new RangeError(`${xs.length} individuals; the limit is ${MAX_AUTOMORPHISM_INDIVIDUALS}`)
  const props = s.properties.filter((p) => !qualitativeOnly || p.qualitative).map((p) => new Set(p.extension))
  const rels = s.relations.filter((r) => !qualitativeOnly || r.qualitative).map((r) => new Set(r.pairs.map(([a, b]) => `${a}\u0000${b}`)))
  const out: Automorphism[] = []
  const image: string[] = []
  const used = new Set<string>()
  // Build the permutation one individual at a time, pruning as soon as a property or relation among
  // the individuals placed so far is not preserved.
  const consistent = (i: number): boolean => {
    const a = xs[i] as string
    const fa = image[i] as string
    for (const p of props) if (p.has(a) !== p.has(fa)) return false
    for (const r of rels) {
      for (let j = 0; j <= i; j++) {
        const b = xs[j] as string
        const fb = image[j] as string
        if (r.has(`${a}\u0000${b}`) !== r.has(`${fa}\u0000${fb}`)) return false
        if (r.has(`${b}\u0000${a}`) !== r.has(`${fb}\u0000${fa}`)) return false
      }
    }
    return true
  }
  const place = (i: number): void => {
    if (i === xs.length) {
      out.push(Object.fromEntries(xs.map((x, k) => [x, image[k] as string])))
      return
    }
    for (const candidate of xs) {
      if (used.has(candidate)) continue
      image[i] = candidate
      if (!consistent(i)) continue
      used.add(candidate)
      place(i + 1)
      used.delete(candidate)
    }
  }
  place(0)
  return out
}

/** Whether some automorphism (qualitative vocabulary) sends `a` to `b`: on a finite structure, exactly when no qualitative formula with one free variable tells them apart. */
export function sameOrbit(s: FiniteStructure, a: string, b: string, auts: readonly Automorphism[] = automorphisms(s)): boolean {
  return auts.some((f) => f[a] === b)
}
