import { groundFail } from './errors.ts'
import type { Interpretation } from './evaluate.ts'
import { holds } from './evaluate.ts'
import type { Formula, Pred, Value } from './formula.ts'
import { and, factKey, not, or, substitute } from './formula.ts'
import type { Premises } from './premises.ts'
import type { RangeName } from './syntax.ts'

/**
 * The facts of a grounding derivation and their direct full grounds. Starting from the targets and
 * the claims, every true compound fact is split downwards by the rules the premises switch on, until
 * atomic facts, negated atomic facts and the facts the claims start from; a claim links what it
 * grounds to its grounds. Only true facts get grounds (ground is factive), and facts are individuated
 * by their sentences (`terms`: [a = b] is [b = a]).
 */

export type LogicalRule = 'conjunction' | 'disjunction' | 'existential' | 'universal' | 'equivalents'

/** A logical rule, or `claim:<id>`. */
export type RuleId = LogicalRule | `claim:${string}`

export interface FactNode {
  readonly key: string
  readonly formula: Formula
  readonly truth: boolean
}

/** One direct full ground of a fact (or, for a `partial` claim, facts that are only partial grounds). */
export interface GroundSet {
  readonly grounded: number
  readonly members: readonly number[]
  readonly rule: RuleId
  readonly partial: boolean
  /** For `equivalents`: the equivalent fact whose grounds these are. */
  readonly via?: number
}

/** A claim instantiated over the names, with its formulas resolved. */
export interface ClaimInstance {
  readonly claim: string
  readonly grounded: Formula
  /** Each alternative full ground (one per `some` predicate that makes it hold), or the partial grounds. */
  readonly alternatives: readonly (readonly Formula[])[]
  readonly partial: boolean
}

export interface GroundGraph {
  readonly facts: readonly FactNode[]
  readonly sets: readonly GroundSet[]
  /** Per fact, the indexes in `sets` of its grounds. */
  readonly groundsOf: readonly (readonly number[])[]
  /** Claim instances whose grounded fact is true but none of whose grounds all hold. */
  readonly claimFailures: readonly { readonly claim: string; readonly grounded: number; readonly facts: readonly Formula[] }[]
  readonly index: ReadonlyMap<string, number>
}

/** The most facts a derivation may have. */
export const MAX_FACTS = 1500

interface Candidate {
  readonly members: readonly Formula[]
  readonly rule: LogicalRule
}

/** The restricted reading of a quantified body: (ψ, φ) from (∀x : ψ)φ, ∀x(ψ → φ), (∃x : ψ)φ or ∃x(ψ ∧ φ). */
function restriction(f: Extract<Formula, { op: 'forall' | 'exists' }>): { readonly psi: Formula; readonly phi: Formula } | undefined {
  if (f.restrict !== undefined) return { psi: f.restrict, phi: f.body }
  if (f.op === 'forall' && f.body.op === 'imp' && f.body.def === undefined) return { psi: f.body.left, phi: f.body.right }
  if (f.op === 'exists' && f.body.op === 'and' && f.body.def === undefined) return { psi: f.body.left, phi: f.body.right }
  return undefined
}

/** The direct full grounds the logical rules give a true fact. */
export function logicalGrounds(f: Formula, i: Interpretation, premises: Premises): Candidate[] {
  const t = (g: Formula) => holds(i, g)
  switch (f.op) {
    case 'and':
      return premises.conjunction === 'on' ? [{ members: [f.left, f.right], rule: 'conjunction' }] : []
    case 'or': {
      if (premises.disjunction !== 'on') return []
      const out: Candidate[] = []
      const l = t(f.left)
      const r = t(f.right)
      if (l) out.push({ members: [f.left], rule: 'disjunction' })
      if (r) out.push({ members: [f.right], rule: 'disjunction' })
      if (l && r) out.push({ members: [f.left, f.right], rule: 'disjunction' })
      return out
    }
    case 'forall':
    case 'exists': {
      const restricted = premises.universal === 'restricted' ? restriction(f) : undefined
      const values: Value[] = i.names.map((name) => ({ kind: 'name', name }))
      const inst = (g: Formula, v: Value) => substitute(g, f.variable, v)
      if (f.op === 'forall') {
        if (restricted !== undefined) return [{ members: values.filter((v) => t(inst(restricted.psi, v))).map((v) => inst(restricted.phi, v)), rule: 'universal' }]
        return [{ members: values.map((v) => (f.restrict === undefined ? inst(f.body, v) : { op: 'imp', left: inst(f.restrict, v), right: inst(f.body, v) })), rule: 'universal' }]
      }
      if (premises.existential !== 'on') return []
      if (restricted !== undefined) {
        return values.filter((v) => t(inst(restricted.psi, v)) && t(inst(restricted.phi, v))).map((v) => ({ members: [inst(restricted.phi, v)], rule: 'existential' }))
      }
      return values
        .map((v) => (f.restrict === undefined ? inst(f.body, v) : and(inst(f.restrict, v), inst(f.body, v))))
        .filter(t)
        .map((g) => ({ members: [g], rule: 'existential' }))
    }
    case 'forall2':
    case 'exists2': {
      const range: readonly Pred[] = i.ranges[f.range as RangeName]
      const instances = range.map((p) => substitute(f.body, f.variable, p))
      if (f.op === 'forall2') return [{ members: instances, rule: 'universal' }]
      return premises.existential === 'on' ? instances.filter(t).map((g) => ({ members: [g], rule: 'existential' })) : []
    }
    default:
      return []
  }
}

/** The equivalent the `equivalents` rule reads a conditional or biconditional by: ¬A ∨ B, or (A ∧ B) ∨ (¬A ∧ ¬B). */
export function equivalentOf(f: Formula): Formula | undefined {
  if (f.op === 'imp') return or(not(f.left), f.right)
  if (f.op === 'iff') return or(and(f.left, f.right), and(not(f.left), not(f.right)))
  return undefined
}

/** Build the derivation from the targets and the claim instances. Throws `too-many-facts` past {@link MAX_FACTS}. */
export function buildGroundGraph(i: Interpretation, premises: Premises, targets: readonly Formula[], claims: readonly ClaimInstance[]): GroundGraph {
  const facts: FactNode[] = []
  const index = new Map<string, number>()
  const sets: GroundSet[] = []
  const groundsOf: number[][] = []
  const setKeys = new Set<string>()
  const queue: number[] = []
  const claimFailures: { claim: string; grounded: number; facts: readonly Formula[] }[] = []

  const add = (f: Formula): number => {
    const key = factKey(f)
    const known = index.get(key)
    if (known !== undefined) return known
    if (facts.length >= MAX_FACTS) groundFail('too-many-facts', { count: facts.length + 1, limit: MAX_FACTS })
    const n = facts.length
    facts.push({ key, formula: f, truth: holds(i, f) })
    index.set(key, n)
    groundsOf.push([])
    queue.push(n)
    return n
  }
  const link = (grounded: number, members: readonly Formula[], rule: RuleId, partial: boolean, via?: number): void => {
    const ids = members.map(add)
    const key = `${grounded}|${rule}|${partial ? 'p' : 'f'}|${[...new Set(ids)].sort((x, y) => x - y).join(',')}`
    if (setKeys.has(key)) return
    setKeys.add(key)
    groundsOf[grounded]?.push(sets.length)
    sets.push({ grounded, members: [...new Set(ids)], rule, partial, ...(via === undefined ? {} : { via }) })
  }

  for (const target of targets) add(target)
  for (const c of claims) {
    if (!holds(i, c.grounded)) continue
    const grounded = add(c.grounded)
    const holding = c.alternatives.filter((alt) => alt.every((g) => holds(i, g)))
    const rule: RuleId = `claim:${c.claim}`
    if (c.partial) {
      const members = (c.alternatives[0] ?? []).filter((g) => holds(i, g))
      if (members.length > 0) link(grounded, members, rule, true)
      else claimFailures.push({ claim: c.claim, grounded, facts: c.alternatives[0] ?? [] })
      continue
    }
    if (holding.length === 0) claimFailures.push({ claim: c.claim, grounded, facts: c.alternatives[0] ?? [] })
    for (const alt of holding) link(grounded, alt, rule, false)
  }

  for (let q = 0; q < queue.length; q++) {
    const n = queue[q] as number
    const node = facts[n] as FactNode
    if (!node.truth) continue
    for (const c of logicalGrounds(node.formula, i, premises)) link(n, c.members, c.rule, false)
    const eqv = premises.equivalents === 'on' ? equivalentOf(node.formula) : undefined
    if (eqv !== undefined) {
      const via = add(eqv)
      for (const c of logicalGrounds(eqv, i, premises)) link(n, c.members, 'equivalents', false, via)
    }
  }
  return { facts, sets, groundsOf, claimFailures, index }
}
