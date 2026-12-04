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

// Antisymmetry, transitive closure and reduction: the Hasse diagram of a parthood model (Varzi, SEP
// "Mereology", Figs 2–3). Kept apart from `checkRelation` so the entries that only check frame
// conditions do not carry them.

/** Whether `r` is antisymmetric; a failure names the first (x, y) in the element order with x ≠ y, x R y and y R x. */
export function checkAntisymmetry(r: FiniteRelation): RelationCheck {
  const has = relates(r)
  for (const x of r.elements) for (const y of r.elements) if (x !== y && has(x, y) && has(y, x)) return fails(x, y)
  return HOLDS
}

/** The transitive closure of `r` (Warshall): its pairs row by row in the element order. */
export function transitiveClosure(r: FiniteRelation): FiniteRelation {
  const reach = reachability(r)
  const xs = r.elements
  return { elements: xs, pairs: xs.flatMap((x, i) => xs.flatMap((y, j) => (reach[i]?.[j] ? [[x, y] as const] : []))) }
}

/** The lines of a Hasse diagram of `r`, read through its reflexive and transitive closure R*. */
export interface RelationReduction {
  /**
   * Pairs (a, b) with a below b: a R* b, not b R* a, and nothing strictly between them. Elements that
   * are R*-related both ways count as one point; a cover of such a class links the members the
   * input relates directly (else its first members).
   */
  readonly covers: readonly (readonly [string, string])[]
  /** Distinct elements related both ways (the failures of antisymmetry): each class as a path of consecutive members. */
  readonly mutual: readonly (readonly [string, string])[]
}

/** The transitive reduction of `r`'s reflexive and transitive closure: what a Hasse diagram draws. */
export function transitiveReduction(r: FiniteRelation): RelationReduction {
  const xs = r.elements
  const reach = reachability(r)
  const at = (i: number, j: number) => i === j || (reach[i]?.[j] ?? false)
  // Classes of mutually related elements, in the order of their first member.
  const classOf = xs.map(() => -1)
  const classes: number[][] = []
  xs.forEach((_, i) => {
    if ((classOf[i] as number) >= 0) return
    const members = xs.map((_, j) => j).filter((j) => at(i, j) && at(j, i))
    for (const j of members) classOf[j] = classes.length
    classes.push(members)
  })
  const rep = (c: number) => (classes[c] as number[])[0] as number
  const below = (c: number, d: number) => c !== d && at(rep(c), rep(d))
  const covers: (readonly [string, string])[] = []
  classes.forEach((_, c) => {
    classes.forEach((upper, d) => {
      if (!below(c, d) || classes.some((_, e) => below(c, e) && below(e, d))) return
      const lower = classes[c] as number[]
      const direct = r.pairs.find(([a, b]) => lower.includes(xs.indexOf(a)) && upper.includes(xs.indexOf(b)))
      covers.push(direct ?? [xs[rep(c)] as string, xs[rep(d)] as string])
    })
  })
  const mutual = classes.flatMap((members) => members.slice(1).map((j, k) => [xs[members[k] as number] as string, xs[j] as string] as const))
  return { covers, mutual }
}

/** reach[i][j]: element j is reached from element i by one or more steps of `r`. */
function reachability(r: FiniteRelation): boolean[][] {
  const xs = r.elements
  const index = new Map(xs.map((x, i) => [x, i]))
  const reach = xs.map(() => xs.map(() => false))
  for (const [a, b] of r.pairs) {
    const i = index.get(a)
    const j = index.get(b)
    if (i !== undefined && j !== undefined) (reach[i] as boolean[])[j] = true
  }
  for (let k = 0; k < xs.length; k++) {
    for (let i = 0; i < xs.length; i++) {
      if (!reach[i]?.[k]) continue
      for (let j = 0; j < xs.length; j++) if (reach[k]?.[j]) (reach[i] as boolean[])[j] = true
    }
  }
  return reach
}
