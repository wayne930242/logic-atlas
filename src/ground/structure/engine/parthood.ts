import type { FiniteRelation, RelationCheck, RelationReduction } from '../../../logic/relations.ts'
import { checkAntisymmetry, transitiveClosure, transitiveReduction } from '../../../logic/relations.ts'
import type { ProposalVerdict } from '../../engine/proposals.ts'

/**
 * Finite models of parthood (Varzi, SEP "Mereology", §§2–3) and the parthood proposal for identity
 * (Shumener, "Identity", in Raven 2020, pp. 15–17): if x = y, [x = y] is fully grounded in [Pxy], [Pyx];
 * if x ≠ y, [x ≠ y] is grounded in [¬Pxy] or in [¬Pyx]. P is the listed parts read as transitive, and
 * reflexive unless the model says otherwise. Computed: antisymmetry with its witness, the atoms (no
 * part other than itself), the Hasse diagram's lines, and each pair's parthood and verdict. Pure.
 */

export interface ParthoodModel {
  readonly individuals: readonly string[]
  /** [x, y]: x is part of y. */
  readonly parts: readonly (readonly [string, string])[]
  readonly reflexive: boolean
  /** Individuals with more parts than drawn (an ellipsis under them). */
  readonly continues: readonly string[]
}

/** The verdicts the parthood proposal can give. */
export const PARTHOOD_VERDICTS = ['explained', 'no-ground', 'necessitation-conflict'] as const satisfies readonly ProposalVerdict[]
export type ParthoodVerdict = (typeof PARTHOOD_VERDICTS)[number]

export interface ParthoodReport {
  /** P: the parts, closed under transitivity (and reflexivity). */
  readonly relation: FiniteRelation
  readonly antisymmetry: RelationCheck
  /** Individuals with no part other than themselves (a continuing individual never counts), in order. */
  readonly atoms: readonly string[]
  readonly reduction: RelationReduction
}

export interface PairParthood {
  /** a is part of b. */
  readonly aInB: boolean
  readonly bInA: boolean
  /** Each is part of the other (for a name and itself: it is part of itself). */
  readonly mutual: boolean
  /** The parts they share, in order. */
  readonly shared: readonly string[]
  readonly overlap: boolean
  /** The identity clause's ground holds: [Pab] and [Pba]. */
  readonly identityClause: boolean
  /** The distinctness clause's ground holds: [¬Pab] or [¬Pba]. */
  readonly distinctnessClause: boolean
  readonly verdict: ParthoodVerdict
}

export function parthoodRelation(m: ParthoodModel): FiniteRelation {
  const own = m.reflexive ? m.individuals.map((x) => [x, x] as const) : []
  return transitiveClosure({ elements: m.individuals, pairs: [...own, ...m.parts] })
}

function partOf(r: FiniteRelation): (a: string, b: string) => boolean {
  const set = new Set(r.pairs.map(([a, b]) => `${a}\u0000${b}`))
  return (a, b) => set.has(`${a}\u0000${b}`)
}

export function analyzeParthood(m: ParthoodModel): ParthoodReport {
  const relation = parthoodRelation(m)
  const p = partOf(relation)
  const atoms = m.individuals.filter((x) => !m.continues.includes(x) && !m.individuals.some((y) => y !== x && p(y, x)))
  return { relation, antisymmetry: checkAntisymmetry(relation), atoms, reduction: transitiveReduction(relation) }
}

/** How a and b stand to each other, and the parthood proposal's verdict (necessitation on: a ground that holds settles the fact). */
export function parthoodPair(m: ParthoodModel, a: string, b: string): PairParthood {
  const p = partOf(parthoodRelation(m))
  const aInB = p(a, b)
  const bInA = p(b, a)
  const shared = m.individuals.filter((z) => p(z, a) && p(z, b))
  const identityClause = aInB && bInA
  const distinctnessClause = !aInB || !bInA
  const verdict: ParthoodVerdict = a === b ? (identityClause ? 'explained' : 'no-ground') : distinctnessClause ? 'explained' : 'necessitation-conflict'
  return { aInB, bInA, mutual: identityClause, shared, overlap: shared.length > 0, identityClause, distinctnessClause, verdict }
}
