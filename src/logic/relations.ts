/**
 * Properties of a finite binary relation R ⊆ X × X, each with the elements that witness a failure.
 * Shared by the modal frame conditions and, later, the set-theory relation views. Pure.
 */

export interface FiniteRelation {
  /** The carrier X, in a fixed order. */
  readonly elements: readonly string[]
  /** The pairs (a, b) with a R b. */
  readonly pairs: readonly (readonly [string, string])[]
}

/** A typed relation between two finite concepts. The concepts can overlap. */
export interface Correspondence {
  readonly left: readonly string[]
  readonly right: readonly string[]
  readonly pairs: readonly (readonly [string, string])[]
}

export interface PartnerIssue {
  readonly side: 'left' | 'right'
  readonly element: string
  readonly degree: number
}

/** Functional and injective mean at most one partner; a bijection needs exactly one on each side. */
export function checkCorrespondence(r: Correspondence) {
  const partners = (xs: readonly string[]) => new Map(xs.map(x => [x, new Set<string>()]))
  const left = partners(r.left), right = partners(r.right)
  if (left.size !== r.left.length || right.size !== r.right.length) throw new RangeError('duplicate concept member')
  for (const [x,y] of r.pairs) {
    if (!left.has(x) || !right.has(y)) throw new RangeError('pair outside the concepts')
    left.get(x)!.add(y)
    right.get(y)!.add(x)
  }
  const issues: PartnerIssue[] = []
  for (const [side, members] of [['left',left],['right',right]] as const) {
    for (const [element,p] of members) if (p.size !== 1) issues.push({ side, element, degree: p.size })
  }
  return { functional: !issues.some(i => i.side === 'left' && i.degree > 1), injective: !issues.some(i => i.side === 'right' && i.degree > 1), bijection: !issues.length, issues }
}

/** A property's verdict: `witness` lists the elements that break it, in the order the property names them. */
export type RelationCheck = { readonly holds: true } | { readonly holds: false; readonly witness: readonly string[] }

export type RelationProperty = 'serial' | 'reflexive' | 'irreflexive' | 'symmetric' | 'transitive' | 'euclidean'

/** Every property this module checks. */
export const RELATION_PROPERTIES: readonly RelationProperty[] = ['serial', 'reflexive', 'irreflexive', 'symmetric', 'transitive', 'euclidean']

const HOLDS: RelationCheck = { holds: true }

function fails(...witness: string[]): RelationCheck {
  return { holds: false, witness }
}

/** Membership test for the pairs. */
function relates(r: FiniteRelation): (a: string, b: string) => boolean {
  const set = new Set(r.pairs.map(([a, b]) => `${a}\u0000${b}`))
  return (a, b) => set.has(`${a}\u0000${b}`)
}

/**
 * Whether `r` has `property`. Witnesses: serial, reflexive and irreflexive name the one element x
 * (no x R y; not x R x; x R x); symmetric names (x, y) with x R y but not y R x; transitive names
 * (x, y, z) with x R y, y R z but not x R z; euclidean names (x, y, z) with x R y, x R z but not y R z.
 * The first witness in the element order is returned.
 */
export function checkRelation(r: FiniteRelation, property: RelationProperty): RelationCheck {
  const has = relates(r)
  const xs = r.elements
  switch (property) {
    case 'serial':
      for (const x of xs) if (!xs.some((y) => has(x, y))) return fails(x)
      return HOLDS
    case 'reflexive':
      for (const x of xs) if (!has(x, x)) return fails(x)
      return HOLDS
    case 'irreflexive':
      for (const x of xs) if (has(x, x)) return fails(x)
      return HOLDS
    case 'symmetric':
      for (const x of xs) for (const y of xs) if (has(x, y) && !has(y, x)) return fails(x, y)
      return HOLDS
    case 'transitive':
      for (const x of xs) for (const y of xs) for (const z of xs) if (has(x, y) && has(y, z) && !has(x, z)) return fails(x, y, z)
      return HOLDS
    case 'euclidean':
      for (const x of xs) for (const y of xs) for (const z of xs) if (has(x, y) && has(x, z) && !has(y, z)) return fails(x, y, z)
      return HOLDS
  }
}
