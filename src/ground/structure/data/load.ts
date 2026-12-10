import type { z } from 'zod'
import zhTW from 'zod/v4/locales/zh-TW.js'
import type { Locale } from '../../../engine/types.ts'
import type { GroundingReport, GroundingSpec } from '../engine/grounding.ts'
import { analyzeGrounding, groundingIssues } from '../engine/grounding.ts'
import type { ParthoodModel } from '../engine/parthood.ts'
import { analyzeParthood, parthoodPair } from '../engine/parthood.ts'
import { analyzeTruthmaker } from '../engine/truthmaker.ts'
import type { StructureProblem } from './problems.ts'
import { structureProblem } from './problems.ts'
import type { GroundingStructureDoc, ParthoodModelDoc, StructureCaseDoc, StructureText } from './schema.ts'
import { structureCaseSchema } from './schema.ts'

/** Reading, checking and analysing structure documents; what a figure draws comes from here. */

/** The longest JSON text `parseStructureJson` reads. */
export const MAX_STRUCTURE_DOC_CHARS = 100_000

export type StructureKind = StructureCaseDoc['kind']

export type StructureImportResult<D extends StructureCaseDoc = StructureCaseDoc> = { readonly ok: true; readonly doc: D } | { readonly ok: false; readonly errors: readonly StructureProblem[] }

const zhIssue = zhTW().localeError

function schemaProblems(error: { readonly issues: readonly z.core.$ZodIssue[] }): StructureProblem[] {
  return error.issues.map((issue) => {
    const zh = zhIssue(issue as unknown as z.core.$ZodRawIssue)
    const zhText = typeof zh === 'string' ? zh : (zh?.message ?? issue.message)
    return structureProblem('schema', { message: { 'zh-TW': zhText, en: issue.message } }, issue.path.map(String).join('.'))
  })
}

export function groundingSpec(doc: GroundingStructureDoc): GroundingSpec {
  return { nodes: doc.nodes.map((n) => n.id), tails: doc.tails, full: doc.full, partial: doc.partial }
}

export function parthoodModel(doc: ParthoodModelDoc): ParthoodModel {
  return { individuals: doc.individuals.map((o) => o.id), parts: doc.parts, reflexive: doc.reflexive, continues: doc.continues }
}

/** Repeated and unknown ids; for a grounding structure also a ground cycle and ties against Direction. */
export function checkStructureDoc(doc: StructureCaseDoc): StructureProblem[] {
  const problems: StructureProblem[] = []
  const names = new Set<string>()
  const add = (name: string, where: string, ids = names) => {
    if (ids.has(name)) problems.push(structureProblem('duplicate-id', { id: name }, where))
    ids.add(name)
  }
  const known = (name: string, where: string) => {
    if (!names.has(name)) problems.push(structureProblem('unknown-node', { id: name }, where))
  }
  const presetIds = new Set<string>()
  if (doc.kind === 'truthmaker-model') {
    const atoms = new Set<string>()
    doc.atoms.forEach((id, k) => add(id, `atoms.${k}`, atoms))
    doc.statements.forEach((s, k) => {
      add(s.id, `statements.${k}.id`)
      s.verifiers.forEach((state, i) => state.forEach((id, j) => {
        if (!atoms.has(id)) problems.push(structureProblem('unknown-atom', { id }, `statements.${k}.verifiers.${i}.${j}`))
      }))
    })
    const statement = (id: string, where: string) => {
      if (!names.has(id)) problems.push(structureProblem('unknown-statement', { id }, where))
    }
    doc.presets.forEach((p, k) => {
      add(p.id, `presets.${k}.id`, presetIds)
      p.grounds.forEach((id, j) => statement(id, `presets.${k}.grounds.${j}`))
      statement(p.grounded, `presets.${k}.grounded`)
    })
    return problems
  }
  if (doc.kind === 'grounding-structure') {
    doc.nodes.forEach((n, k) => add(n.id, `nodes.${k}.id`))
    doc.tails.forEach((t, k) => add(t, `tails.${k}`))
    doc.full.forEach((f, k) => {
      known(f.grounded, `full.${k}.grounded`)
      f.by.forEach((m, j) => known(m, `full.${k}.by.${j}`))
    })
    doc.partial.forEach((p, k) => {
      known(p.grounded, `partial.${k}.grounded`)
      known(p.by, `partial.${k}.by`)
    })
    doc.priorities.forEach((o, k) => o.ties.forEach((tie, j) => tie.forEach((name, m) => known(name, `priorities.${k}.ties.${j}.${m}`))))
    ;(doc.expect?.fundamental ?? []).forEach((name, k) => known(name, `expect.fundamental.${k}`))
  } else {
    doc.individuals.forEach((o, k) => add(o.id, `individuals.${k}.id`))
    doc.parts.forEach((pair, k) => pair.forEach((name, j) => known(name, `parts.${k}.${j}`)))
    doc.continues.forEach((name, k) => known(name, `continues.${k}`))
    ;(doc.expect?.atoms ?? []).forEach((name, k) => known(name, `expect.atoms.${k}`))
    doc.presets.forEach((p, k) => {
      add(p.id, `presets.${k}.id`, presetIds)
      p.pair.forEach((name, j) => known(name, `presets.${k}.pair.${j}`))
    })
  }
  for (const name of Object.keys(doc.columns)) known(name, `columns.${name}`)
  if (doc.kind === 'grounding-structure') for (const name of Object.keys(doc.rows)) known(name, `rows.${name}`)
  if (problems.length > 0 || doc.kind !== 'grounding-structure') return problems
  for (const issue of groundingIssues(groundingSpec(doc), doc.priorities)) {
    problems.push(issue.code === 'ground-cycle' ? structureProblem('ground-cycle', { node: issue.node }) : structureProblem('priority-direction', { order: issue.order, a: issue.a, b: issue.b }, 'priorities'))
  }
  return problems
}

/**
 * Read a document from JSON text or a parsed value; with `kind`, only that kind. Never throws: what is
 * wrong comes back as `errors`, each with the path where it sits.
 */
export function parseStructureJson<K extends StructureKind>(input: unknown, kind?: K): StructureImportResult<Extract<StructureCaseDoc, { kind: K }>> {
  let raw: unknown = input
  if (typeof input === 'string') {
    if (input.length > MAX_STRUCTURE_DOC_CHARS) return { ok: false, errors: [structureProblem('too-large', {})] }
    try {
      raw = JSON.parse(input)
    } catch (error) {
      return { ok: false, errors: [structureProblem('not-json', { detail: (error as Error).message })] }
    }
  }
  const got = typeof raw === 'object' && raw !== null && 'kind' in raw ? String((raw as { kind: unknown }).kind) : ''
  if (kind !== undefined && got !== kind) return { ok: false, errors: [structureProblem('wrong-kind', { expected: kind, got }, 'kind')] }
  const parsed = structureCaseSchema.safeParse(raw)
  if (!parsed.success) return { ok: false, errors: schemaProblems(parsed.error) }
  const problems = checkStructureDoc(parsed.data)
  return problems.length > 0 ? { ok: false, errors: problems } : { ok: true, doc: parsed.data as Extract<StructureCaseDoc, { kind: K }> }
}

export function analyzeStructureGrounding(doc: GroundingStructureDoc): GroundingReport {
  return analyzeGrounding(groundingSpec(doc))
}

export interface StructureMismatch {
  /** The preset, or `expect` for the document's own expectation. */
  readonly preset: string
  readonly key: string
  readonly expected: unknown
  readonly actual: unknown
}

/** The document's expectations (its `expect` and each preset's) that the engine does not meet. */
export function checkStructureExpectations(doc: StructureCaseDoc): StructureMismatch[] {
  const out: StructureMismatch[] = []
  const miss = (preset: string, key: string, expected: unknown, actual: unknown) => out.push({ preset, key, expected, actual })
  if (doc.kind === 'grounding-structure') {
    const e = doc.expect
    if (e === undefined) return out
    const r = analyzeStructureGrounding(doc)
    if (e.fullFoundations !== undefined && e.fullFoundations !== r.fullFoundations) miss('expect', 'fullFoundations', e.fullFoundations, r.fullFoundations)
    if (e.descent !== undefined && e.descent !== (r.descent !== undefined)) miss('expect', 'descent', e.descent, r.descent !== undefined)
    if (e.fundamental !== undefined && e.fundamental.join(',') !== r.fundamental.join(',')) miss('expect', 'fundamental', e.fundamental, r.fundamental)
    return out
  }
  if (doc.kind === 'truthmaker-model') {
    for (const p of doc.presets) {
      const r = analyzeTruthmaker(doc, p)
      for (const key of ['c1', 'c2', 'ground'] as const) if (p.expect[key] !== r[key]) miss(p.id, key, p.expect[key], r[key])
    }
    return out
  }
  const m = parthoodModel(doc)
  const r = analyzeParthood(m)
  if (doc.expect?.antisymmetric !== undefined && doc.expect.antisymmetric !== r.antisymmetry.holds) miss('expect', 'antisymmetric', doc.expect.antisymmetric, r.antisymmetry.holds)
  if (doc.expect?.atoms !== undefined && doc.expect.atoms.join(',') !== r.atoms.join(',')) miss('expect', 'atoms', doc.expect.atoms, r.atoms)
  for (const p of doc.presets) {
    const a = parthoodPair(m, p.pair[0], p.pair[1])
    for (const key of ['verdict', 'mutual', 'overlap'] as const) {
      const want = p.expect[key]
      if (want !== undefined && want !== a[key]) miss(p.id, key, want, a[key])
    }
  }
  return out
}

/** Document text in `locale`. */
export function structureText(text: StructureText | undefined, locale: Locale): string | undefined {
  if (text === undefined) return undefined
  return typeof text === 'string' ? text : text[locale]
}
