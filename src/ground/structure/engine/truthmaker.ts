import type { TruthmakerModelDoc, TruthmakerPreset } from '../data/schema.ts'

type State = readonly string[]

/** All states in this report are in the document's atom order; each verifier set has no duplicates. */
export interface TruthmakerReport {
  readonly conjunction: readonly State[]
  readonly groundedVerifiers: readonly State[]
  readonly groundedFusion: State
  readonly comparisons: readonly { readonly symbol: string; readonly verifiers: readonly State[]; readonly fusion: State; readonly proper: boolean }[]
  readonly c1: boolean
  readonly c2: boolean
  readonly ground: boolean
}

/** Evaluate a claim in a checked finite document. Union of atoms is fusion; inclusion is parthood. */
export function analyzeTruthmaker(doc: TruthmakerModelDoc, claim: Pick<TruthmakerPreset, 'grounds' | 'grounded'>): TruthmakerReport {
  const statements = new Map(doc.statements.map(s => [s.id, s]))
  const bits = new Map(doc.atoms.map((id, i) => [id, 1 << i]))
  const decode = (mask: number) => doc.atoms.filter((_, i) => (mask & (1 << i)) !== 0)
  const union = (states: Set<number>) => [...states].reduce((a, b) => a | b, 0)
  const content = (id: string) => {
    const statement = statements.get(id)!
    return { symbol: statement.symbol, states: new Set(statement.verifiers.map(s => s.reduce((mask, atom) => mask | bits.get(atom)!, 0))) }
  }
  const target = content(claim.grounded).states
  const whole = union(target)
  let conjunction = new Set([0]) // identity for fusion, not an extra verifier
  const comparisons = claim.grounds.map(id => {
    const { symbol, states } = content(id)
    const next = new Set<number>()
    for (const prefix of conjunction) for (const state of states) next.add(prefix | state)
    conjunction = next
    const part = union(states)
    return { symbol, verifiers: [...states].map(decode), fusion: decode(part), proper: part !== whole && (part & whole) === part }
  })
  const c1 = [...conjunction].every(s => target.has(s))
  const c2 = comparisons.every(c => c.proper)
  return { conjunction: [...conjunction].map(decode), groundedVerifiers: [...target].map(decode), groundedFusion: decode(whole), comparisons, c1, c2, ground: c1 && c2 }
}
