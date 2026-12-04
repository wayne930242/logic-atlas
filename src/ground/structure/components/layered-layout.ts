/**
 * Rows and columns for the top-down layered diagrams (grounding structures, parthood models): what is
 * grounded or the whole sits above what grounds it or its part. A node's row is the longest path down
 * to it from a node with nothing above; a node with nothing above but something below sits just
 * above its highest lower neighbour (Bevan's b beside a). Nodes listed in `same` share a row (mutual
 * parthood). Columns come from the case where given; the rest sit over the mean of what is below them,
 * else at the next free column, and no two nodes of a row come closer than one column. A case may
 * set a node's row or column itself.
 */

export interface LayeredInput {
  readonly nodes: readonly string[]
  /** Upper → lower links that set the rows. */
  readonly links: readonly (readonly [string, string])[]
  /** Pairs of nodes drawn on one row. */
  readonly same?: readonly (readonly [string, string])[]
  readonly columns?: Readonly<Record<string, number>>
  /** Rows given by the case, over the computed ones (an ellipsis set beside its sequence). */
  readonly rows?: Readonly<Record<string, number>>
}

export interface LayeredPlacement {
  readonly row: ReadonlyMap<string, number>
  readonly col: ReadonlyMap<string, number>
}

export function placeLayered(input: LayeredInput): LayeredPlacement {
  const { nodes } = input
  // A node stands for its class of `same` nodes.
  const root = new Map(nodes.map((n) => [n, n]))
  const find = (n: string): string => {
    const r = root.get(n) ?? n
    return r === n ? n : find(r)
  }
  for (const [a, b] of input.same ?? []) {
    const ra = find(a)
    const rb = find(b)
    if (ra !== rb) root.set(rb, ra)
  }
  const classes = [...new Set(nodes.map(find))]
  const down = new Map<string, Set<string>>(classes.map((c) => [c, new Set()]))
  const up = new Map<string, Set<string>>(classes.map((c) => [c, new Set()]))
  for (const [a, b] of input.links) {
    const ca = find(a)
    const cb = find(b)
    if (ca === cb || !down.has(ca) || !down.has(cb)) continue
    down.get(ca)?.add(cb)
    up.get(cb)?.add(ca)
  }
  const rowOf = new Map<string, number>()
  const visiting = new Set<string>()
  const depth = (c: string): number => {
    const known = rowOf.get(c)
    if (known !== undefined) return known
    if (visiting.has(c)) return 0
    visiting.add(c)
    const r = Math.max(0, ...[...(up.get(c) ?? [])].map((p) => depth(p) + 1))
    visiting.delete(c)
    rowOf.set(c, r)
    return r
  }
  for (const c of classes) depth(c)
  for (const c of classes) {
    const below = [...(down.get(c) ?? [])]
    if ((up.get(c)?.size ?? 0) === 0 && below.length > 0) rowOf.set(c, Math.max(0, Math.min(...below.map((d) => rowOf.get(d) ?? 0)) - 1))
  }
  const row = new Map(nodes.map((n) => [n, input.rows?.[n] ?? rowOf.get(find(n)) ?? 0]))
  const below = new Map<string, string[]>(nodes.map((n) => [n, []]))
  for (const [a, b] of input.links) if (row.get(a) !== undefined && row.get(b) !== undefined && (row.get(b) as number) > (row.get(a) as number)) below.get(a)?.push(b)
  const col = new Map<string, number>()
  const rowValues = [...new Set(row.values())].sort((a, b) => b - a)
  for (const r of rowValues) {
    const inRow = nodes.filter((n) => row.get(n) === r)
    let next = 0
    const wanted = inRow.map((n, k) => {
      const given = input.columns?.[n]
      const kids = (below.get(n) ?? []).map((m) => col.get(m)).filter((x): x is number => x !== undefined)
      const x = given ?? (kids.length > 0 ? kids.reduce((s, v) => s + v, 0) / kids.length : next)
      next = Math.max(next, Math.floor(x) + 1)
      return { n, x, k }
    })
    wanted.sort((p, q) => p.x - q.x || p.k - q.k)
    let last = -Infinity
    for (const w of wanted) {
      const x = Math.max(w.x, last + 1)
      col.set(w.n, x)
      last = x
    }
  }
  return { row, col }
}

/** A node's symbol split for display: `a0` and `a_0` are a with the subscript 0, `0_b` is 0 with the subscript b. */
export function nodeSymbol(symbol: string): { readonly base: string; readonly sub: string; readonly text: string; readonly latex: string } {
  const under = /^([^_]+)_(.+)$/.exec(symbol)
  const digits = /^(.*?[^0-9])([0-9]+)$/.exec(symbol)
  const [base, sub] = under ? [under[1] as string, under[2] as string] : digits ? [digits[1] as string, digits[2] as string] : [symbol, '']
  const SUB = '₀₁₂₃₄₅₆₇₈₉'
  const subText = /^[0-9]+$/.test(sub) ? [...sub].map((d) => SUB[Number(d)]).join('') : sub === '' ? '' : `_${sub}`
  const texBase = /^[A-Za-z0-9]$/.test(base) ? base : `\\text{${base.replace(/([\\{}_#$%&])/g, '\\$1')}}`
  return { base, sub, text: `${base}${subText}`, latex: sub === '' ? texBase : `${texBase}_{${sub}}` }
}
