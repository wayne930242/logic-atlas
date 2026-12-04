import { transitiveClosure } from '../../../logic/relations.ts'

/**
 * Grounding structures drawn as pictures (Dixon, "Infinite Descent", in Raven 2020, Fig. 16.2; Bevan,
 * "Metaphysical Foundationalism", 2025, Figs 1–2): nodes, their full grounds (one node or several
 * jointly) and partial grounds. An infinite remainder is a tail node; a tail listed among its own
 * grounds stands for "each one is grounded by the next". Only what Full Cut and transitivity entail is
 * assumed besides the listed grounds (Dixon's caption).
 *
 * Computed: the fundamental nodes, for each grounded node a full ground of fundamental nodes found by
 * Full Cut (Dixon's Full Foundations; Bevan's parafoundationalism), and the longest descending chain
 * into a grounded tail. Pure.
 */

export interface GroundingSpec {
  /** The drawn nodes, in order. */
  readonly nodes: readonly string[]
  /** The tails (each an ellipsis for the rest of a sequence). */
  readonly tails: readonly string[]
  /** `grounded` is fully grounded by the nodes `by`, jointly. */
  readonly full: readonly { readonly grounded: string; readonly by: readonly string[] }[]
  /** `grounded` is partially (with `proper`, properly partially) grounded by `by`. */
  readonly partial: readonly { readonly grounded: string; readonly by: string; readonly proper?: boolean }[]
}

export interface GroundingReport {
  /** Nodes and tails with no ground at all, in order. */
  readonly fundamental: readonly string[]
  /** For each grounded node with one: a full ground of fundamental nodes only, reached by Full Cut. */
  readonly foundations: Readonly<Record<string, readonly string[]>>
  /** Grounded nodes and tails without such a ground, in order. */
  readonly unfounded: readonly string[]
  /** Every grounded node has a full ground of fundamental nodes (Full Foundations). */
  readonly fullFoundations: boolean
  /** The longest chain x₀ ≻ x₁ ≻ … that ends in a grounded tail (an infinite descent), or none. */
  readonly descent?: readonly string[]
}

export type GroundingIssue = { readonly code: 'ground-cycle'; readonly node: string } | { readonly code: 'priority-direction'; readonly order: string; readonly a: string; readonly b: string }

/** Full Cut explores at most this many grounds per node. */
export const MAX_CUT_SETS = 512

function allNodes(spec: GroundingSpec): string[] {
  return [...spec.nodes, ...spec.tails]
}

/** Edges grounded → ground: the members of full grounds and the partial grounds; a tail's own self-reference left out. */
function groundEdges(spec: GroundingSpec): [string, string][] {
  const tails = new Set(spec.tails)
  const edges: [string, string][] = []
  for (const g of spec.full) for (const m of g.by) if (!(m === g.grounded && tails.has(m))) edges.push([g.grounded, m])
  for (const p of spec.partial) if (!(p.by === p.grounded && tails.has(p.by))) edges.push([p.grounded, p.by])
  return edges
}

/** `below(a, b)`: a partially grounds b, by the listed grounds and transitivity (tails' self-reference aside). */
export function partialGroundRelation(spec: GroundingSpec): (a: string, b: string) => boolean {
  const closure = transitiveClosure({ elements: allNodes(spec), pairs: groundEdges(spec) })
  const set = new Set(closure.pairs.map(([x, y]) => `${y}\u0000${x}`))
  return (a, b) => set.has(`${a}\u0000${b}`)
}

/**
 * What makes the spec no grounding structure: a node that partially grounds itself (ground is
 * irreflexive; a tail may list itself), and a tie of a priority order between two nodes one of which
 * partially grounds the other (Bevan's Direction).
 */
export function groundingIssues(spec: GroundingSpec, priorities: readonly { readonly id: string; readonly ties: readonly (readonly [string, string])[] }[]): GroundingIssue[] {
  const below = partialGroundRelation(spec)
  const cyclic = allNodes(spec).find((x) => below(x, x))
  if (cyclic !== undefined) return [{ code: 'ground-cycle', node: cyclic }]
  const issues: GroundingIssue[] = []
  for (const order of priorities) {
    for (const [a, b] of order.ties) if (a !== b && (below(a, b) || below(b, a))) issues.push({ code: 'priority-direction', order: order.id, a, b })
  }
  return issues
}

export function analyzeGrounding(spec: GroundingSpec): GroundingReport {
  const nodes = allNodes(spec)
  const rank = new Map(nodes.map((x, i) => [x, i]))
  const grounded = new Set([...spec.full.map((g) => g.grounded), ...spec.partial.map((p) => p.grounded)])
  const fundamental = nodes.filter((x) => !grounded.has(x))
  const isFundamental = new Set(fundamental)
  const fullOf = new Map<string, (readonly string[])[]>()
  for (const g of spec.full) fullOf.set(g.grounded, [...(fullOf.get(g.grounded) ?? []), g.by])
  const sorted = (xs: Iterable<string>) => [...new Set(xs)].sort((a, b) => (rank.get(a) ?? 0) - (rank.get(b) ?? 0))
  const foundations: Record<string, readonly string[]> = {}
  const unfounded: string[] = []
  for (const x of nodes) {
    if (!grounded.has(x)) continue
    const found = cutToFundamental(x, fullOf, isFundamental, sorted)
    if (found === undefined) unfounded.push(x)
    else foundations[x] = found
  }
  const descent = longestDescent(spec, nodes, grounded)
  return { fundamental, foundations, unfounded, fullFoundations: unfounded.length === 0, ...(descent ? { descent } : {}) }
}

/** Breadth-first Full Cut from x's full grounds: replace a member by one of its full grounds until only fundamental nodes are left. */
function cutToFundamental(x: string, fullOf: ReadonlyMap<string, readonly (readonly string[])[]>, isFundamental: ReadonlySet<string>, sorted: (xs: Iterable<string>) => string[]): readonly string[] | undefined {
  const queue = (fullOf.get(x) ?? []).map((g) => sorted(g))
  const seen = new Set(queue.map((g) => g.join('\u0000')))
  for (let k = 0; k < queue.length && k < MAX_CUT_SETS; k++) {
    const set = queue[k] as string[]
    if (set.every((m) => isFundamental.has(m))) return set
    for (const m of set) {
      for (const h of fullOf.get(m) ?? []) {
        const next = sorted([...set.filter((n) => n !== m), ...h])
        const key = next.join('\u0000')
        if (seen.has(key)) continue
        seen.add(key)
        queue.push(next)
      }
    }
  }
  return undefined
}

/** The longest path grounded → ground that ends in a grounded tail; ties go to the earlier node. */
function longestDescent(spec: GroundingSpec, nodes: readonly string[], grounded: ReadonlySet<string>): string[] | undefined {
  const edges = groundEdges(spec)
  const next = new Map<string, string[]>()
  for (const [a, b] of edges) next.set(a, [...(next.get(a) ?? []), b])
  const tails = new Set(spec.tails.filter((t) => grounded.has(t)))
  const memo = new Map<string, string[] | null>()
  const best = (x: string): string[] | null => {
    if (memo.has(x)) return memo.get(x) as string[] | null
    memo.set(x, null)
    let out: string[] | null = tails.has(x) ? [x] : null
    for (const y of nodes.filter((n) => (next.get(x) ?? []).includes(n))) {
      const tail = best(y)
      if (tail !== null && (out === null || tail.length + 1 > out.length)) out = [x, ...tail]
    }
    memo.set(x, out)
    return out
  }
  let longest: string[] | undefined
  for (const x of nodes) {
    const path = best(x)
    if (path !== null && (longest === undefined || path.length > longest.length)) longest = path
  }
  return longest
}
