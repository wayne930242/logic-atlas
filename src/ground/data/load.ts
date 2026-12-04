import type { z } from 'zod'
import zhTW from 'zod/v4/locales/zh-TW.js'
import type { Locale } from '../../engine/types.ts'
import type { GroundProblem } from '../engine/errors.ts'
import { groundFail, groundProblem, groundProblemOf } from '../engine/errors.ts'
import type { Formula } from '../engine/formula.ts'
import { freeVariables } from '../engine/formula.ts'
import type { Premises } from '../engine/premises.ts'
import { applySettings, premiseValues } from '../engine/premises.ts'
import { BUILTIN_PROPOSALS } from '../engine/proposals.ts'
import { resolveFormula, schemaEnv } from '../engine/resolve.ts'
import type { GroundCase } from './case.ts'
import { compileCase } from './case.ts'
import type { GroundCaseDoc, GroundText } from './schema.ts'
import { PAIR_EXPECT_KEYS, groundCaseSchema } from './schema.ts'

/** The longest JSON text `parseGroundJson` reads. */
export const MAX_GROUND_DOC_CHARS = 200_000

export type GroundImportResult = { readonly ok: true; readonly doc: GroundCaseDoc; readonly compiled: GroundCase } | { readonly ok: false; readonly errors: readonly GroundProblem[] }

const zhIssue = zhTW().localeError

function schemaProblems(error: { readonly issues: readonly z.core.$ZodIssue[] }): GroundProblem[] {
  return error.issues.map((issue) => {
    const zh = zhIssue(issue as unknown as z.core.$ZodRawIssue)
    const zhText = typeof zh === 'string' ? zh : (zh?.message ?? issue.message)
    return groundProblem('schema', { message: { 'zh-TW': zhText, en: issue.message } }, issue.path.map(String).join('.'))
  })
}

/** Runs `f`; one of our errors comes back as a problem at `where` (unless it names its own place). */
function attempt<T>(problems: GroundProblem[], where: string, f: () => T): T | undefined {
  try {
    return f()
  } catch (error) {
    const p = groundProblemOf(error)
    if (p === undefined) throw error
    problems.push(p.where === undefined ? { ...p, where } : p)
    return undefined
  }
}

/** A closed formula of the case, resolved under `premises`; throws `free-variable` when it is not closed. */
export function closedFormula(c: GroundCase, source: string, premises: Premises = c.defaults): Formula {
  const f = resolveFormula(source, c.vocab, premises)
  const free = freeVariables(f)[0]
  if (free !== undefined) groundFail('free-variable', { variable: free, formula: source })
  return f
}

/** Everything the schema cannot say: the case compiles, every formula resolves, every premise and preset is known. */
export function checkGroundDoc(doc: GroundCaseDoc): { readonly problems: GroundProblem[]; readonly compiled?: GroundCase } {
  const problems: GroundProblem[] = []
  const c = attempt(problems, 'structure', () => compileCase(doc))
  if (c === undefined) return { problems }
  c.proposals.forEach((p, k) => {
    if (p.builtin) return
    for (const clause of ['identity', 'distinctness'] as const) {
      const spec = p[clause]
      if (spec === null) continue
      const vars: Record<string, 'individual' | 'property' | 'relation'> = { x: 'individual', y: 'individual' }
      for (const [v, r] of Object.entries(spec.some ?? {})) vars[v] = r === 'Rel' ? 'relation' : 'property'
      spec.full.forEach((src, j) => attempt(problems, `proposals.${k - BUILTIN_PROPOSALS.length}.${clause}.full.${j}`, () => resolveFormula(src, c.vocab, c.defaults, schemaEnv(vars))))
    }
  })
  c.claims.forEach((claim, k) => {
    const vars: Record<string, 'individual' | 'property' | 'relation'> = Object.fromEntries(claim.vars.map((v) => [v, 'individual' as const]))
    for (const [v, r] of Object.entries(claim.some ?? {})) vars[v] = r === 'Rel' ? 'relation' : 'property'
    const env = schemaEnv(vars)
    if (claim.proposal !== undefined) return
    attempt(problems, `ground.claims.${k}.grounded`, () => resolveFormula(claim.grounded, c.vocab, c.defaults, env))
    for (const key of ['full', 'partial'] as const) claim[key]?.forEach((src, j) => attempt(problems, `ground.claims.${k}.${key}.${j}`, () => resolveFormula(src, c.vocab, c.defaults, env)))
  })
  doc.ground.targets.forEach((t, k) => attempt(problems, `ground.targets.${k}`, () => closedFormula(c, t)))
  if (doc.switches !== undefined) {
    doc.switches.forEach((key, k) => attempt(problems, `switches.${k}`, () => premiseValues(c.space, key)))
  }
  const presetIds = new Set<string>()
  doc.presets.forEach((preset, k) => {
    const where = `presets.${k}`
    if (presetIds.has(preset.id)) problems.push(groundProblem('duplicate-id', { id: preset.id }, `${where}.id`))
    presetIds.add(preset.id)
    const premises = attempt(problems, `${where}.premises`, () => applySettings(c.defaults, preset.premises, c.space))
    if (premises === undefined) return
    const expect = preset.expect as Record<string, unknown>
    const isPair = preset.query.kind === 'pair'
    if (Object.keys(expect).some((key) => PAIR_EXPECT_KEYS.includes(key) !== isPair)) {
      problems.push(groundProblem('expect-kind', { preset: preset.id, kind: preset.query.kind }, `${where}.expect`))
    }
    if (preset.query.kind === 'pair') {
      for (const [j, name] of preset.query.pair.entries()) if (!c.vocab.names.has(name)) problems.push(groundProblem('unknown-individual', { id: name }, `${where}.query.pair.${j}`))
      for (const key of ['proposals', 'clauses'] as const) {
        for (const pid of Object.keys((expect[key] as Record<string, unknown> | undefined) ?? {})) {
          if (!c.proposals.some((p) => p.id === pid)) problems.push(groundProblem('unknown-proposal', { id: pid }, `${where}.expect.${key}.${pid}`))
        }
      }
      return
    }
    const target = preset.query.target
    if (target !== undefined) attempt(problems, `${where}.query.target`, () => closedFormula(c, target, premises))
    const formulas: [string, string][] = []
    if (typeof expect.selfGroundFact === 'string') formulas.push(['selfGroundFact', expect.selfGroundFact])
    for (const key of ['partial', 'notPartial'] as const) ((expect[key] as string[] | undefined) ?? []).forEach((f, j) => formulas.push([`${key}.${j}`, f]))
    ;((expect.fullGrounds as string[][] | undefined) ?? []).forEach((set, j) => set.forEach((f, m) => formulas.push([`fullGrounds.${j}.${m}`, f])))
    for (const [path, f] of formulas) attempt(problems, `${where}.expect.${path}`, () => closedFormula(c, f, premises))
    ;((expect.claimFails as string[] | undefined) ?? []).forEach((id, j) => {
      if (!c.claims.some((claim) => claim.id === id)) problems.push(groundProblem('unknown-claim', { id }, `${where}.expect.claimFails.${j}`))
    })
  })
  return problems.length === 0 ? { problems, compiled: c } : { problems }
}

/**
 * Read a case from JSON text or an already parsed value. Never throws: what is wrong comes back as
 * `errors`, each a {@link GroundProblem} with the path where it sits.
 */
export function parseGroundJson(input: string | unknown): GroundImportResult {
  let raw: unknown = input
  if (typeof input === 'string') {
    if (input.length > MAX_GROUND_DOC_CHARS) return { ok: false, errors: [groundProblem('too-large', {})] }
    try {
      raw = JSON.parse(input)
    } catch (error) {
      return { ok: false, errors: [groundProblem('not-json', { detail: (error as Error).message })] }
    }
  }
  const parsed = groundCaseSchema.safeParse(raw)
  if (!parsed.success) return { ok: false, errors: schemaProblems(parsed.error) }
  const { problems, compiled } = checkGroundDoc(parsed.data)
  return compiled === undefined ? { ok: false, errors: problems } : { ok: true, doc: parsed.data, compiled }
}

/** Document text in `locale`. */
export function groundText(text: GroundText | undefined, locale: Locale): string | undefined {
  if (text === undefined) return undefined
  return typeof text === 'string' ? text : text[locale]
}
