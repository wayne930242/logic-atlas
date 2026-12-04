/** The undirected edges list distinct matching pairs. Self-matches and reverse pairs are implicit. */
export interface MatchingGraph {
  readonly items: readonly string[]
  readonly edges: readonly (readonly [string, string])[]
}

export interface Classification {
  readonly blocks: readonly (readonly string[])[]
  /** Indexes in the returned diagram: covers obtained by merging exactly two blocks. */
  readonly coarser: readonly number[]
  readonly admissible: boolean
  readonly maximal: boolean
  readonly fewest: boolean
}

/** Enumerate each partition once: in item order, join an existing block or start the last block.
 * Subpartitions of a clique are cliques, so any strict coarsening factors into single block merges. */
export function classifications({ items, edges }: MatchingGraph, showExcluded = false): Classification[] {
  if (!items.length || items.length > 6 || new Set(items).size !== items.length) throw new RangeError('expected 1–6 distinct items')
  const neighbours = new Map(items.map((x) => [x, new Set([x])]))
  for (const [x, y] of edges) {
    if (!neighbours.has(x) || !neighbours.has(y)) throw new RangeError('unknown matching endpoint')
    neighbours.get(x)!.add(y)
    neighbours.get(y)!.add(x)
  }
  const nodes: { blocks: string[][]; admissible: boolean }[] = []
  function extend(i: number, blocks: string[][], admissible: boolean): void {
    if (i === items.length) {
      nodes.push({ blocks, admissible })
      return
    }
    const x = items[i]!
    for (const [k, b] of blocks.entries()) {
      const ok = admissible && b.every((y) => neighbours.get(x)!.has(y))
      if (ok || showExcluded)
        extend(
          i + 1,
          blocks.map((c, j) => (j === k ? [...c, x] : c)),
          ok,
        )
    }
    extend(i + 1, [...blocks, [x]], admissible)
  }
  extend(0, [], true)
  nodes.sort((a, b) => b.blocks.length - a.blocks.length)
  const min = Math.min(...nodes.filter((p) => p.admissible).map((p) => p.blocks.length))
  return nodes.map((p) => {
    const coarser = nodes.flatMap((q, j) =>
      q.blocks.length === p.blocks.length - 1 && p.blocks.every((b) => q.blocks.some((c) => b.every((x) => c.includes(x)))) ? [j] : [],
    )
    return { ...p, coarser, maximal: p.admissible && !coarser.some((j) => nodes[j]!.admissible), fewest: p.admissible && p.blocks.length === min }
  })
}
