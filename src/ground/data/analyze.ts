import type { ChainRow } from '../engine/closure.ts'
import { chainRows, partialGrounds, selfGrounding, shortestCycle } from '../engine/closure.ts'
import type { Discernment } from '../engine/discern.ts'
import { discern } from '../engine/discern.ts'
import { holds, interpretation } from '../engine/evaluate.ts'
import type { Interpretation } from '../engine/evaluate.ts'
import type { GroundGraph } from '../engine/facts.ts'
import { buildGroundGraph } from '../engine/facts.ts'
import type { Formula } from '../engine/formula.ts'
import { factKey } from '../engine/formula.ts'
import type { Premises } from '../engine/premises.ts'
import type { ProposalResult } from '../engine/proposals.ts'
import { proposalVerdict } from '../engine/proposals.ts'
import { resolveFormula } from '../engine/resolve.ts'
import type { GroundCase } from './case.ts'
import { claimInstances } from './case.ts'
import { closedFormula } from './load.ts'

/** What the two figure families compute for a case under some premises. */

export interface PairAnalysis {
  readonly discernment: Discernment
  readonly proposals: readonly ProposalResult[]
}

/** Discernibility of the names `a`, `b` and each proposal's verdict (all of the case's, or those listed). */
export function analyzePair(c: GroundCase, premises: Premises, a: string, b: string, proposalIds?: readonly string[]): PairAnalysis {
  const i = interpretation(c.structure, premises)
  const specs = proposalIds === undefined ? c.proposals : proposalIds.map((id) => c.proposals.find((p) => p.id === id)).filter((p) => p !== undefined)
  return {
    discernment: discern(c.structure, a, b),
    proposals: specs.map((p) => proposalVerdict(p, i, c.vocab, premises, a, b)),
  }
}

/** A definition whose variants agree or not on a fact of the derivation (∀x∀y(Rxy → x ≠ y) and ∀x¬Rxx on R). */
export interface VariantNote {
  readonly def: string
  readonly fact: number
  /** Each variant's truth on the structure. */
  readonly values: Readonly<Record<string, boolean>>
  readonly agree: boolean
}

export interface GroundAnalysis {
  readonly interpretation: Interpretation
  readonly graph: GroundGraph
  readonly target?: number
  readonly transitive: boolean
  /** Facts that partially ground themselves. */
  readonly selfGrounding: readonly number[]
  /** The fact whose cycle is shown: the target when it grounds itself, else the one with the shortest cycle. */
  readonly cycleFact?: number
  readonly cycle?: readonly number[]
  readonly chain?: readonly ChainRow[]
  /** The target's partial grounds. */
  readonly partial: readonly number[]
  readonly variantNotes: readonly VariantNote[]
}

function variantNotes(c: GroundCase, premises: Premises, i: Interpretation, g: GroundGraph): VariantNote[] {
  const out: VariantNote[] = []
  g.facts.forEach((node, n) => {
    const def = node.formula.def
    if (def === undefined) return
    const variants = c.space.defs[def.name]?.variants
    if (variants === undefined) return
    const args = def.args.map((a) => (a.kind === 'name' ? a.name : a.kind === 'prop' || a.kind === 'rel' ? a.id : undefined))
    if (args.some((a) => a === undefined)) return
    const source = `${def.name}(${args.join(', ')})`
    const values = Object.fromEntries(variants.map((v) => [v, holds(i, resolveFormula(source, c.vocab, { ...premises, defs: { ...premises.defs, [def.name]: v } }))]))
    out.push({ def: def.name, fact: n, values, agree: new Set(Object.values(values)).size === 1 })
  })
  return out
}

/** The derivation for `target` (a closed formula; default the case's first target) under `premises`. */
export function analyzeGround(c: GroundCase, premises: Premises, target?: string): GroundAnalysis {
  const i = interpretation(c.structure, premises)
  const source = target ?? c.doc.ground.targets[0]
  const targetFormula = source === undefined ? undefined : closedFormula(c, source, premises)
  const instances = c.claims.filter((claim) => premises.claims[claim.id] !== false).flatMap((claim) => claimInstances(c, claim, premises, i))
  const graph = buildGroundGraph(i, premises, targetFormula === undefined ? [] : [targetFormula], instances)
  const transitive = premises.transitivity === 'on'
  const targetIndex = targetFormula === undefined ? undefined : graph.index.get(factKey(targetFormula))
  const selfs = selfGrounding(graph, transitive)
  let cycleFact: number | undefined
  let cycle: number[] | undefined
  if (targetIndex !== undefined && selfs.includes(targetIndex)) {
    cycleFact = targetIndex
    cycle = shortestCycle(graph, targetIndex, transitive)
  } else {
    for (const v of selfs) {
      const cyc = shortestCycle(graph, v, transitive)
      if (cyc !== undefined && (cycle === undefined || cyc.length < cycle.length)) {
        cycle = cyc
        cycleFact = v
      }
    }
  }
  return {
    interpretation: i,
    graph,
    ...(targetIndex === undefined ? {} : { target: targetIndex }),
    transitive,
    selfGrounding: selfs,
    ...(cycleFact === undefined ? {} : { cycleFact }),
    ...(cycle === undefined ? {} : { cycle, chain: chainRows(graph, cycle) }),
    partial: targetIndex === undefined ? [] : partialGrounds(graph, targetIndex, transitive),
    variantNotes: variantNotes(c, premises, i, graph),
  }
}

/** The index of the fact `source` states in the derivation, if it is there. */
export function factIndex(c: GroundCase, a: GroundAnalysis, source: string, premises: Premises): number | undefined {
  const f: Formula = closedFormula(c, source, premises)
  return a.graph.index.get(factKey(f))
}
