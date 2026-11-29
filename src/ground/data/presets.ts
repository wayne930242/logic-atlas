import type { GroundSet } from '../engine/facts.ts'
import { GroundError } from '../engine/errors.ts'
import { factKey } from '../engine/formula.ts'
import type { Premises } from '../engine/premises.ts'
import type { GroundAnalysis, PairAnalysis } from './analyze.ts'
import { analyzeGround, analyzePair } from './analyze.ts'
import type { GroundCase } from './case.ts'
import { premisesFor } from './case.ts'
import { closedFormula, parseGroundJson } from './load.ts'
import type { GroundExpect, GroundPreset, PairExpect } from './schema.ts'

/**
 * Presets: one press sets premises and a query, and `expect` says what the engine should find. The
 * package's tests run `checkPresets` on every bundled case; a host runs it at build time too.
 */

export interface PresetMismatch {
  readonly preset: string
  readonly key: string
  readonly expected: unknown
  readonly actual: unknown
}

export function presetPremises(c: GroundCase, preset: GroundPreset): Premises {
  return premisesFor(c, preset.premises)
}

/** The pair query's results, keyed as `expect` writes them. */
export function pairActual(a: PairAnalysis): Required<PairExpect> {
  const d = a.discernment
  return {
    shared: d.sharesQualitative,
    propertyDiscernible: d.propertyDiscernible.holds,
    absolute: d.absolute.holds,
    relative: d.relative.holds,
    weak: d.weak.holds,
    irreflexiveWitness: d.irreflexiveWitness ?? null,
    allReflexive: d.allReflexive,
    proposals: Object.fromEntries(a.proposals.map((p) => [p.id, p.verdict])),
    clauses: Object.fromEntries(a.proposals.map((p) => [p.id, { identity: p.identity.holds, distinctness: p.distinctness.holds }])),
  }
}

function sameSet(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && [...a].sort().join('\u0000') === [...b].sort().join('\u0000')
}

function groundMismatches(c: GroundCase, premises: Premises, a: GroundAnalysis, expect: GroundExpect, preset: string): PresetMismatch[] {
  const out: PresetMismatch[] = []
  const miss = (key: string, expected: unknown, actual: unknown) => out.push({ preset, key, expected, actual })
  const keyOf = (src: string) => factKey(closedFormula(c, src, premises))
  const facts = a.graph.facts
  if (expect.selfGround !== undefined && expect.selfGround !== a.selfGrounding.length > 0) miss('selfGround', expect.selfGround, a.selfGrounding.length > 0)
  if (expect.selfGroundFact !== undefined) {
    const actual = a.cycleFact === undefined ? null : facts[a.cycleFact]?.key
    if (keyOf(expect.selfGroundFact) !== actual) miss('selfGroundFact', expect.selfGroundFact, actual)
  }
  if (expect.chainRules !== undefined) {
    const actual = (a.chain ?? []).filter((r) => r.rule !== 'transitivity').map((r) => r.rule)
    if (actual.join(',') !== expect.chainRules.join(',')) miss('chainRules', expect.chainRules, actual)
  }
  const partialKeys = new Set(a.partial.map((n) => facts[n]?.key))
  for (const f of expect.partial ?? []) if (!partialKeys.has(keyOf(f))) miss(`partial:${f}`, true, false)
  for (const f of expect.notPartial ?? []) if (partialKeys.has(keyOf(f))) miss(`notPartial:${f}`, false, true)
  if (expect.fullGrounds !== undefined) {
    const sets = a.target === undefined ? [] : (a.graph.groundsOf[a.target] ?? []).map((s) => a.graph.sets[s] as GroundSet).filter((s) => !s.partial)
    const actual = sets.map((s) => s.members.map((m) => facts[m]?.key as string))
    for (const want of expect.fullGrounds) {
      const keys = want.map(keyOf)
      if (!actual.some((got) => sameSet(got, keys))) miss(`fullGrounds:${want.join(', ')}`, true, false)
    }
  }
  if (expect.claimFails !== undefined) {
    const actual = [...new Set(a.graph.claimFailures.map((f) => f.claim))].sort()
    if (!sameSet(actual, expect.claimFails)) miss('claimFails', [...expect.claimFails].sort(), actual)
  }
  return out
}

function pairMismatches(a: PairAnalysis, expect: PairExpect, preset: string): PresetMismatch[] {
  const out: PresetMismatch[] = []
  const actual = pairActual(a)
  for (const key of ['shared', 'propertyDiscernible', 'absolute', 'relative', 'weak', 'irreflexiveWitness', 'allReflexive'] as const) {
    if (expect[key] !== undefined && expect[key] !== actual[key]) out.push({ preset, key, expected: expect[key], actual: actual[key] })
  }
  for (const [id, verdict] of Object.entries(expect.proposals ?? {})) {
    if (actual.proposals[id] !== verdict) out.push({ preset, key: `proposals.${id}`, expected: verdict, actual: actual.proposals[id] })
  }
  for (const [id, clauses] of Object.entries(expect.clauses ?? {})) {
    for (const clause of ['identity', 'distinctness'] as const) {
      const want = clauses[clause]
      if (want !== undefined && actual.clauses[id]?.[clause] !== want) out.push({ preset, key: `clauses.${id}.${clause}`, expected: want, actual: actual.clauses[id]?.[clause] })
    }
  }
  return out
}

/** What the preset's query gives: the pair analysis or the derivation. */
export function runPreset(c: GroundCase, preset: GroundPreset): { readonly kind: 'pair'; readonly result: PairAnalysis } | { readonly kind: 'ground'; readonly result: GroundAnalysis } {
  const premises = presetPremises(c, preset)
  const q = preset.query
  if (q.kind === 'pair') return { kind: 'pair', result: analyzePair(c, premises, q.pair[0], q.pair[1]) }
  return { kind: 'ground', result: analyzeGround(c, premises, q.target) }
}

/** The preset's expectations that the engine does not meet (empty: all met). */
export function checkPreset(c: GroundCase, preset: GroundPreset): PresetMismatch[] {
  const run = runPreset(c, preset)
  if (run.kind === 'pair') return pairMismatches(run.result, preset.expect as PairExpect, preset.id)
  return groundMismatches(c, presetPremises(c, preset), run.result, preset.expect as GroundExpect, preset.id)
}

/**
 * Run every preset of a case and return the expectations not met. Takes a compiled case, a document
 * value or its JSON text; a document that does not check throws a `GroundError` with its first problem.
 */
export function checkPresets(doc: GroundCase | unknown): PresetMismatch[] {
  let c: GroundCase
  if (typeof doc === 'object' && doc !== null && 'vocab' in doc && 'structure' in doc && 'doc' in doc) c = doc as GroundCase
  else {
    const parsed = parseGroundJson(doc)
    if (!parsed.ok) throw new GroundError(parsed.errors[0] as NonNullable<(typeof parsed.errors)[0]>)
    c = parsed.compiled
  }
  return c.doc.presets.flatMap((p) => checkPreset(c, p))
}
