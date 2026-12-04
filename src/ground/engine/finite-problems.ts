import { checkCorrespondence, type Correspondence } from '../../logic/relations.ts'
import type { MatchingGraph } from './classifications.ts'

/**
 * What keeps a finite pairing figure from drawing its input, found before the engine runs (the engine
 * functions throw on the same inputs). Each problem has a stable code and its parameters, so the
 * figure words it in its own language.
 */
export type FiniteProblem =
  /** A matching needs one to `limit` items. */
  | { readonly code: 'item-count'; readonly count: number; readonly limit: number }
  | { readonly code: 'duplicate-member'; readonly element: string }
  /** A matching edge names an item that is not listed. */
  | { readonly code: 'unknown-endpoint'; readonly element: string }
  /** An `order` entry that is no partition of the items. */
  | { readonly code: 'unknown-partition'; readonly blocks: readonly (readonly string[])[] }
  /** A correspondence pair whose left member is not in the first concept or right member not in the second. */
  | { readonly code: 'pair-outside'; readonly left: string; readonly right: string }
  /** `remove` names a member outside its concept. */
  | { readonly code: 'remove-outside'; readonly element: string }
  /** `remove` needs the drawn correspondence to be a bijection. */
  | { readonly code: 'remove-needs-bijection' }

export const MAX_MATCHING_ITEMS = 6

function duplicates(xs: readonly string[]): string[] {
  return [...new Set(xs.filter((x, i) => xs.indexOf(x) !== i))]
}

export function matchingProblems(g: MatchingGraph, order: readonly (readonly (readonly string[])[])[] = []): FiniteProblem[] {
  const out: FiniteProblem[] = []
  if (g.items.length === 0 || g.items.length > MAX_MATCHING_ITEMS) out.push({ code: 'item-count', count: g.items.length, limit: MAX_MATCHING_ITEMS })
  for (const element of duplicates(g.items)) out.push({ code: 'duplicate-member', element })
  for (const element of new Set(g.edges.flat())) if (!g.items.includes(element)) out.push({ code: 'unknown-endpoint', element })
  for (const blocks of order) {
    const members = blocks.flat()
    if (members.length !== g.items.length || duplicates(members).length > 0 || !g.items.every((x) => members.includes(x))) out.push({ code: 'unknown-partition', blocks })
  }
  return out
}

export function correspondenceProblems(r: Correspondence, remove?: readonly [string, string]): FiniteProblem[] {
  const out: FiniteProblem[] = []
  for (const element of new Set([...duplicates(r.left), ...duplicates(r.right)])) out.push({ code: 'duplicate-member', element })
  for (const [left, right] of r.pairs) if (!r.left.includes(left) || !r.right.includes(right)) out.push({ code: 'pair-outside', left, right })
  if (out.length > 0 || remove === undefined) return out
  if (!r.left.includes(remove[0])) out.push({ code: 'remove-outside', element: remove[0] })
  if (!r.right.includes(remove[1])) out.push({ code: 'remove-outside', element: remove[1] })
  if (!checkCorrespondence(r).bijection) out.push({ code: 'remove-needs-bijection' })
  return out
}
