import { referent } from '../../logic/structure.ts'
import { groundFail } from './errors.ts'
import type { Interpretation } from './evaluate.ts'
import { holds, interpretation } from './evaluate.ts'
import type { Formula, Pred } from './formula.ts'
import { freeVariables, substitute } from './formula.ts'
import type { Premises } from './premises.ts'
import type { Vocabulary } from './resolve.ts'
import { resolveFormula, schemaEnv } from './resolve.ts'
import type { RangeName } from './syntax.ts'

/**
 * Proposals: a pair of grounding clauses over the variables x and y. If x = y, [x = y] is fully
 * grounded in the identity clause's facts; if x ≠ y, [x ≠ y] in the distinctness clause's. `some`
 * lets a clause hold for some predicate of a range (weak discernibility: some R with [Rxy] and
 * [R is irreflexive]). The verdict for a pair says whether the proposal explains the case's setting.
 */

export interface ClauseSpec {
  /** The full ground: formulas in x, y and the `some` variables. Empty: the zero ground. */
  readonly full: readonly string[]
  readonly some?: Readonly<Record<string, RangeName>>
}

export interface ProposalSpec {
  readonly id: string
  /** null: no explanatory clause for this kind of fact. Two null clauses explicitly decline explanation. */
  readonly identity: ClauseSpec | null
  readonly distinctness: ClauseSpec | null
}

/** The three proposals every case has. The property proposal quantifies over `Prop`, so the `scope` premise decides whether haecceities count. */
export const BUILTIN_PROPOSALS: readonly ProposalSpec[] = [
  {
    id: 'property',
    identity: { full: ['forall X in Prop (X(x) <-> X(y))'] },
    distinctness: { full: ['exists X in Prop (X(x) & ~X(y)) | exists X in Prop (~X(x) & X(y))'] },
  },
  {
    id: 'weak',
    identity: { full: ['forall R in Rel (R(x, y) -> Refl(R))'] },
    distinctness: { full: ['R(x, y)', 'Irr(R)'], some: { R: 'Rel' } },
  },
  {
    id: 'existence',
    identity: { full: ['Exists(x)'] },
    distinctness: { full: ['Exists(x)', 'Exists(y)'] },
  },
]

export const PROPOSAL_VERDICTS = ['explained', 'no-ground', 'necessitation-conflict', 'trivial', 'same-ground', 'offers-no-ground'] as const
export type ProposalVerdict = typeof PROPOSAL_VERDICTS[number]

export interface ClauseResult {
  /** Not proposed (as opposed to a proposed ground that fails, or an empty ground that obtains). */
  readonly absent?: true
  /** Every ground fact holds (for some predicate of the range, with `some`). */
  readonly holds: boolean
  /** It holds with `Prop` narrowed to the qualitative properties. */
  readonly qualitativeHolds: boolean
  /** The ground facts for the pair, with the witness substituted when there is one (else the first candidate). */
  readonly facts: readonly Formula[]
  readonly truth: readonly boolean[]
  /** The `some` predicate that makes it hold. */
  readonly witness?: string
  /** The ground speaks of y: only then can its holding necessitate the identity of x with y. */
  readonly mentionsY: boolean
}

export interface ProposalResult {
  readonly id: string
  readonly same: boolean
  readonly identity: ClauseResult
  readonly distinctness: ClauseResult
  readonly verdict: ProposalVerdict
  /** Necessitation is off, the pair is distinct, and the identity clause's ground holds: no longer forced to identity, still no ground for distinctness. */
  readonly necessitationOff: boolean
}

/** The clause formulas, resolved with x, y and the `some` variables free. */
export function clauseFormulas(clause: ClauseSpec, vocab: Vocabulary, premises: Premises): Formula[] {
  const vars: Record<string, 'individual' | 'property' | 'relation'> = { x: 'individual', y: 'individual' }
  for (const [v, range] of Object.entries(clause.some ?? {})) vars[v] = range === 'Rel' ? 'relation' : 'property'
  return clause.full.map((src) => resolveFormula(src, vocab, premises, schemaEnv(vars)))
}

/** The clause's ground facts for x := a, y := b, one set per `some` predicate (one set without `some`). */
export function clauseInstances(
  clause: ClauseSpec,
  formulas: readonly Formula[],
  i: Interpretation,
  a: string,
  b: string,
): { readonly witness?: string; readonly facts: Formula[] }[] {
  const base = formulas.map((f) => substitute(substitute(f, 'x', { kind: 'name', name: a }), 'y', { kind: 'name', name: b }))
  let sets: { witness?: string; facts: Formula[] }[] = [{ facts: base }]
  for (const [v, range] of Object.entries(clause.some ?? {})) {
    sets = sets.flatMap((s) =>
      i.ranges[range].map((p: Pred) => ({ witness: p.kind === 'var' ? s.witness : p.id, facts: s.facts.map((f) => substitute(f, v, p)) })),
    )
  }
  return sets
}

function evaluateClause(clause: ClauseSpec, formulas: readonly Formula[], i: Interpretation, qual: Interpretation, a: string, b: string): ClauseResult {
  const sets = clauseInstances(clause, formulas, i, a, b)
  const hit = sets.find((s) => s.facts.every((f) => holds(i, f)))
  const shown = hit ?? sets[0] ?? { facts: [] }
  const qualitativeHolds = clauseInstances(clause, formulas, qual, a, b).some((s) => s.facts.every((f) => holds(qual, f)))
  return {
    holds: hit !== undefined,
    qualitativeHolds,
    facts: shown.facts,
    truth: shown.facts.map((f) => holds(i, f)),
    ...(hit?.witness === undefined ? {} : { witness: hit.witness }),
    mentionsY: formulas.some((f) => freeVariables(f).includes('y')),
  }
}

const sameClause = (p: ClauseSpec, q: ClauseSpec): boolean =>
  JSON.stringify([[...p.full].sort(), p.some ?? {}]) === JSON.stringify([[...q.full].sort(), q.some ?? {}])

/** The proposal's verdict on the names `a`, `b` of `i` under `premises`. */
export function proposalVerdict(spec: ProposalSpec, i: Interpretation, vocab: Vocabulary, premises: Premises, a: string, b: string): ProposalResult {
  const oa = referent(i.structure, a)
  const ob = referent(i.structure, b)
  if (oa === undefined) groundFail('unknown-individual', { id: a })
  if (ob === undefined) groundFail('unknown-individual', { id: b })
  const same = oa === ob
  const qual = premises.scope === 'qualitative' ? i : interpretation(i.structure, { scope: 'qualitative' })
  const evaluate = (clause: ClauseSpec | null): ClauseResult => clause === null
    ? { absent: true, holds: false, qualitativeHolds: false, facts: [], truth: [], mentionsY: false }
    : evaluateClause(clause, clauseFormulas(clause, vocab, premises), i, qual, a, b)
  const identity = evaluate(spec.identity)
  const distinctness = evaluate(spec.distinctness)
  const relevant = same ? identity : distinctness
  const necessitate = premises.necessitation === 'on'
  let verdict: ProposalVerdict
  if (spec.identity === null && spec.distinctness === null) verdict = 'offers-no-ground'
  else if (!same && necessitate && identity.holds && identity.mentionsY) verdict = 'necessitation-conflict'
  else if (relevant.holds) verdict = spec.identity && spec.distinctness && sameClause(spec.identity, spec.distinctness) ? 'same-ground' : relevant.qualitativeHolds ? 'explained' : 'trivial'
  else verdict = 'no-ground'
  return { id: spec.id, same, identity, distinctness, verdict, necessitationOff: !same && !necessitate && identity.holds && identity.mentionsY && !distinctness.holds }
}
