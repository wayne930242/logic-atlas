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

/** A partition as `[["w"], ["x", "y"], ["z"]]`; members and blocks in any order. */
export type Partition = readonly (readonly string[])[]

/** Enumerate each partition once: in item order, join an existing block or start the last block.
 * Subpartitions of a clique are cliques, so any strict coarsening factors into single block merges.
 * Partitions with more classes come first; among equally many, those in `order` lead, in its order
 * (a source's left-to-right row), the rest follow in enumeration order. */
export function classifications({ items, edges }: MatchingGraph, showExcluded = false, order: readonly Partition[] = []): Classification[] {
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
  // Blocks in item order, each block's members too: the enumeration's own form.
  const key = (blocks: Partition) =>
    JSON.stringify(blocks.map((b) => [...b].sort((x, y) => items.indexOf(x) - items.indexOf(y))).sort((b, c) => items.indexOf(b[0]!) - items.indexOf(c[0]!)))
  const rank = new Map(order.map((p, i) => [key(p), i]))
  const place = (blocks: Partition) => rank.get(key(blocks)) ?? order.length
  nodes.sort((a, b) => b.blocks.length - a.blocks.length || place(a.blocks) - place(b.blocks))
  const min = Math.min(...nodes.filter((p) => p.admissible).map((p) => p.blocks.length))
  return nodes.map((p) => {
    const coarser = nodes.flatMap((q, j) =>
      q.blocks.length === p.blocks.length - 1 && p.blocks.every((b) => q.blocks.some((c) => b.every((x) => c.includes(x)))) ? [j] : [],
    )
    return { ...p, coarser, maximal: p.admissible && !coarser.some((j) => nodes[j]!.admissible), fewest: p.admissible && p.blocks.length === min }
  })
}
