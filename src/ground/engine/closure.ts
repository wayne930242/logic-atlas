import type { GroundGraph, GroundSet, RuleId } from './facts.ts'

/**
 * Partial ground over a derivation: A ≺ B when A is in one of B's direct grounds, closed under
 * transitivity when that premise is on. A fact grounds itself when it lies on a cycle (transitive) or
 * is one of its own direct grounds (not transitive). The chain is the shortest cycle through the
 * fact, written one line per step with the rule behind it.
 */

/** Direct partial-ground edges: for each fact, the facts it directly partially grounds. */
export function successors(g: GroundGraph): number[][] {
  const out: number[][] = g.facts.map(() => [])
  for (const s of g.sets) for (const m of s.members) if (!(out[m] as number[]).includes(s.grounded)) (out[m] as number[]).push(s.grounded)
  return out
}

/** Strongly connected components (Tarjan), each as its facts in increasing order. */
export function components(succ: readonly (readonly number[])[]): number[][] {
  const n = succ.length
  const index: number[] = Array.from({ length: n }, () => -1)
  const low: number[] = Array.from({ length: n }, () => 0)
  const onStack: boolean[] = Array.from({ length: n }, () => false)
  const stack: number[] = []
  const out: number[][] = []
  let next = 0
  // Iterative, so a long chain cannot overflow the call stack.
  for (let root = 0; root < n; root++) {
    if (index[root] !== -1) continue
    const work: [number, number][] = [[root, 0]]
    index[root] = low[root] = next++
    stack.push(root)
    onStack[root] = true
    while (work.length > 0) {
      const top = work[work.length - 1] as [number, number]
      const [v, k] = top
      const vs = succ[v] as readonly number[]
      if (k < vs.length) {
        top[1] = k + 1
        const w = vs[k] as number
        if (index[w] === -1) {
          index[w] = low[w] = next++
          stack.push(w)
          onStack[w] = true
          work.push([w, 0])
        } else if (onStack[w]) low[v] = Math.min(low[v] as number, index[w] as number)
        continue
      }
      work.pop()
      const parent = work[work.length - 1]
      if (parent !== undefined) low[parent[0]] = Math.min(low[parent[0]] as number, low[v] as number)
      if (low[v] === index[v]) {
        const comp: number[] = []
        for (;;) {
          const w = stack.pop() as number
          onStack[w] = false
          comp.push(w)
          if (w === v) break
        }
        out.push(comp.sort((a, b) => a - b))
      }
    }
  }
  return out
}

/** The facts that partially ground themselves, in fact order. */
export function selfGrounding(g: GroundGraph, transitive: boolean): number[] {
  const succ = successors(g)
  const loop = (v: number) => (succ[v] as number[]).includes(v)
  if (!transitive) return g.facts.map((_, v) => v).filter(loop)
  const out = new Set<number>()
  for (const comp of components(succ)) if (comp.length > 1 || loop(comp[0] as number)) for (const v of comp) out.add(v)
  return [...out].sort((a, b) => a - b)
}

/** The shortest cycle from `start` back to itself (breadth first, earlier facts first), as its facts with `start` at both ends. */
export function shortestCycle(g: GroundGraph, start: number, transitive: boolean): number[] | undefined {
  const succ = successors(g)
  if ((succ[start] as number[]).includes(start)) return [start, start]
  if (!transitive) return undefined
  const prev = new Map<number, number>()
  const queue = [start]
  for (let q = 0; q < queue.length; q++) {
    const v = queue[q] as number
    for (const w of [...(succ[v] as number[])].sort((a, b) => a - b)) {
      if (w === start) {
        const path = [start]
        for (let u = v; u !== start; u = prev.get(u) as number) path.push(u)
        path.push(start)
        return path.reverse()
      }
      if (prev.has(w) || w === start) continue
      prev.set(w, v)
      queue.push(w)
    }
  }
  return undefined
}

/** The partial grounds of `fact`: its direct grounds' members, or (transitive) every fact with a path to it. */
export function partialGrounds(g: GroundGraph, fact: number, transitive: boolean): number[] {
  const direct = new Set<number>()
  for (const s of g.groundsOf[fact] ?? []) for (const m of (g.sets[s] as GroundSet).members) direct.add(m)
  if (!transitive) return [...direct].sort((a, b) => a - b)
  const seen = new Set<number>()
  const stack = [...direct]
  while (stack.length > 0) {
    const v = stack.pop() as number
    if (seen.has(v)) continue
    seen.add(v)
    for (const s of g.groundsOf[v] ?? []) for (const m of (g.sets[s] as GroundSet).members) if (!seen.has(m)) stack.push(m)
  }
  return [...seen].sort((a, b) => a - b)
}

/** One line of a chain: `from` ≺ `to` by `rule`; `steps` > 1 when consecutive instance steps of a quantifier rule are merged. */
export interface ChainRow {
  readonly from: number
  readonly to: number
  readonly rule: RuleId | 'transitivity'
  readonly steps: number
  /** The facts passed through when steps are merged, in order. */
  readonly through: readonly number[]
}

/** The ground of `to` that has `from` among its members: full grounds before partial ones, in order. */
function edgeSet(g: GroundGraph, from: number, to: number): GroundSet {
  const own = (g.groundsOf[to] ?? []).map((s) => g.sets[s] as GroundSet).filter((s) => s.members.includes(from))
  const found = own.find((s) => !s.partial) ?? own[0]
  if (found === undefined) throw new Error(`no ground of ${to} contains ${from}`)
  return found
}

/**
 * The cycle written as rows: an `equivalents` step first shows the step into the equivalent fact
 * (A ≺ ¬B ∨ A by disjunction, then A ≺ B → A), consecutive steps of one quantifier rule merge into one
 * row, and a cycle of more than one step ends with `start` ≺ `start` by transitivity.
 */
export function chainRows(g: GroundGraph, cycle: readonly number[]): ChainRow[] {
  const rows: ChainRow[] = []
  for (let k = 0; k + 1 < cycle.length; k++) {
    const from = cycle[k] as number
    const to = cycle[k + 1] as number
    const s = edgeSet(g, from, to)
    if (s.rule === 'equivalents' && s.via !== undefined) {
      const inner = (g.groundsOf[s.via] ?? []).map((i) => g.sets[i] as GroundSet).find((x) => x.members.includes(from))
      if (inner !== undefined) rows.push({ from, to: s.via, rule: inner.rule, steps: 1, through: [] })
    }
    rows.push({ from, to, rule: s.rule, steps: 1, through: [] })
  }
  const merged: ChainRow[] = []
  for (const row of rows) {
    const last = merged[merged.length - 1]
    if (last !== undefined && last.rule === row.rule && last.to === row.from && (row.rule === 'universal' || row.rule === 'existential')) {
      merged[merged.length - 1] = { from: last.from, to: row.to, rule: row.rule, steps: last.steps + row.steps, through: [...last.through, last.to] }
    } else merged.push(row)
  }
  if (cycle.length > 2) merged.push({ from: cycle[0] as number, to: cycle[0] as number, rule: 'transitivity', steps: 1, through: [] })
  return merged
}

/** The rules a chain uses, in order, without the closing transitivity row. */
export function chainRules(rows: readonly ChainRow[]): (RuleId | 'transitivity')[] {
  return rows.filter((r) => r.rule !== 'transitivity').map((r) => r.rule)
}
