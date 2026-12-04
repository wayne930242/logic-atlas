import type { FiniteStructure, StructureProperty, StructureRelation } from '../../logic/structure.ts'
import { MAX_AUTOMORPHISM_INDIVIDUALS, haecceities } from '../../logic/structure.ts'
import { groundFail } from '../engine/errors.ts'
import type { Interpretation } from '../engine/evaluate.ts'
import { holdsWith, interpretation } from '../engine/evaluate.ts'
import type { ClaimInstance } from '../engine/facts.ts'
import type { Formula, Pred } from '../engine/formula.ts'
import { freeVariables, substitute } from '../engine/formula.ts'
import type { PremiseSpace, Premises } from '../engine/premises.ts'
import { applySettings, defaultPremises } from '../engine/premises.ts'
import type { ProposalSpec } from '../engine/proposals.ts'
import { BUILTIN_PROPOSALS } from '../engine/proposals.ts'
import type { DefSpec, Vocabulary } from '../engine/resolve.ts'
import { BUILTIN_DEFS, parseDefHead, resolveFormula, schemaEnv } from '../engine/resolve.ts'
import type { RangeName, RawFormula } from '../engine/syntax.ts'
import { RESERVED_WORDS, parseRaw } from '../engine/syntax.ts'
import type { GroundCaseDoc, GroundText } from './schema.ts'

/**
 * A checked document made ready for the engine: its structure with defined extensions computed (and
 * haecceities added when available), its vocabulary and definitions, the premises it can take, its
 * proposals (built-in ones first) and its claims in one shape.
 */

/** The most properties and relations a case may list. */
export const MAX_SYMBOLS = 24

export interface ClaimSpec {
  readonly id: string
  readonly grounded: string
  readonly full?: readonly string[]
  readonly partial?: readonly string[]
  readonly some?: Readonly<Record<string, RangeName>>
  /** The schema's first-order variables, ranging over the names. */
  readonly vars: readonly string[]
  readonly label?: GroundText
  /** For a claim written as a proposal's clause. */
  readonly proposal?: { readonly id: string; readonly clause: 'identity' | 'distinctness' }
}

export interface CaseProposal extends ProposalSpec {
  readonly label?: GroundText
  readonly builtin: boolean
}

export interface GroundCase {
  readonly doc: GroundCaseDoc
  readonly structure: FiniteStructure
  readonly vocab: Vocabulary
  readonly space: PremiseSpace
  /** The built-in premises with the case's own defaults applied. */
  readonly defaults: Premises
  readonly proposals: readonly CaseProposal[]
  readonly claims: readonly ClaimSpec[]
  /** Definition labels the case gives (`{R} is irreflexive`). */
  readonly defLabels: Readonly<Record<string, GroundText>>
}

function defsOf(doc: GroundCaseDoc): { defs: Map<string, DefSpec>; labels: Record<string, GroundText> } {
  const defs = new Map<string, DefSpec>(BUILTIN_DEFS.map((d) => [d.name, d]))
  const labels: Record<string, GroundText> = {}
  for (const [head, body] of Object.entries(doc.defs)) {
    const parsed = parseDefHead(head)
    if (parsed === undefined) groundFail('parse-expected', { source: head, position: 0, expected: 'Name(params)' }, `defs.${head}`)
    if (typeof body === 'string') {
      defs.set(parsed.name, { name: parsed.name, params: parsed.params, variants: { default: body }, defaultVariant: 'default', premise: `def:${parsed.name}` })
      continue
    }
    if (!(body.default in body.variants)) groundFail('unknown-variant', { definition: parsed.name, variant: body.default }, `defs.${head}.default`)
    defs.set(parsed.name, { name: parsed.name, params: parsed.params, variants: body.variants, defaultVariant: body.default, premise: `def:${parsed.name}` })
    if (body.label !== undefined) labels[parsed.name] = body.label
  }
  return { defs, labels }
}

/** Identifiers in term positions of a raw formula that are free and not in the vocabulary: a claim's schema variables. */
function schemaVars(f: RawFormula, vocab: Vocabulary): string[] {
  const out: string[] = []
  const known = (n: string) => vocab.names.has(n) || vocab.properties.has(n) || vocab.relations.has(n) || vocab.defs.has(n) || RESERVED_WORDS.has(n)
  const add = (n: string, bound: ReadonlySet<string>) => {
    if (!bound.has(n) && !known(n) && !out.includes(n)) out.push(n)
  }
  const walk = (g: RawFormula, bound: ReadonlySet<string>): void => {
    switch (g.op) {
      case 'app':
        for (const a of g.args) add(a, bound)
        return
      case 'eq':
        add(g.left, bound)
        add(g.right, bound)
        return
      case 'not':
        walk(g.arg, bound)
        return
      case 'and':
      case 'or':
      case 'imp':
      case 'iff':
        walk(g.left, bound)
        walk(g.right, bound)
        return
      case 'forall':
      case 'exists':
      case 'forall2':
      case 'exists2': {
        const inner = new Set(bound).add(g.variable)
        if ('restrict' in g && g.restrict !== undefined) walk(g.restrict, inner)
        walk(g.body, inner)
        return
      }
      default:
    }
  }
  walk(f, new Set())
  return out
}

/**
 * The structure with every `define` computed (under the default premises): extensional properties and
 * relations first, then the defined properties and relations in list order, each seeing those before
 * it. Haecceities are added when available.
 */
function buildStructure(doc: GroundCaseDoc, vocab: Vocabulary, premises: Premises): FiniteStructure {
  const s = doc.structure
  const individuals = s.individuals.map((o) => o.id)
  const props = new Map<string, StructureProperty>()
  const rels = new Map<string, StructureRelation>()
  s.properties.forEach((p, k) => {
    if ((p.holds === undefined) === (p.define === undefined)) groundFail('extension-source', { id: p.id }, `structure.properties.${k}`)
    if (p.holds !== undefined) props.set(p.id, { id: p.id, qualitative: p.qualitative, extension: p.holds })
  })
  s.relations.forEach((r, k) => {
    if ((r.pairs === undefined) === (r.define === undefined)) groundFail('extension-source', { id: r.id }, `structure.relations.${k}`)
    if (r.pairs !== undefined) rels.set(r.id, { id: r.id, qualitative: r.qualitative, pairs: r.pairs })
  })
  const current = (): Interpretation => interpretation({ individuals, names: s.names, properties: [...props.values()], relations: [...rels.values()] }, premises)
  const defined = (source: string, vars: readonly string[], where: string): Formula => {
    const f = resolveFormula(source, vocab, premises, schemaEnv(Object.fromEntries(vars.map((v) => [v, 'individual' as const]))))
    const extra = freeVariables(f).find((v) => !vars.includes(v))
    if (extra !== undefined) groundFail('free-variable', { variable: extra, formula: source }, where)
    return f
  }
  s.properties.forEach((p, k) => {
    if (p.define === undefined) return
    const f = defined(p.define, ['x'], `structure.properties.${k}.define`)
    const i = current()
    props.set(p.id, { id: p.id, qualitative: p.qualitative, extension: individuals.filter((o) => holdsWith(i, f, { x: o })) })
  })
  s.relations.forEach((r, k) => {
    if (r.define === undefined) return
    const f = defined(r.define, ['x', 'y'], `structure.relations.${k}.define`)
    const i = current()
    const pairs = individuals.flatMap((a) => individuals.filter((b) => holdsWith(i, f, { x: a, y: b })).map((b): [string, string] => [a, b]))
    rels.set(r.id, { id: r.id, qualitative: r.qualitative, pairs })
  })
  const base: FiniteStructure = {
    individuals,
    names: s.names,
    properties: s.properties.map((p) => props.get(p.id) as StructureProperty),
    relations: s.relations.map((r) => rels.get(r.id) as StructureRelation),
  }
  return s.haecceities === 'available' ? { ...base, properties: [...base.properties, ...haecceities(base)] } : base
}

/** Compile a checked document; throws a `GroundError` (with `where`) on what the schema cannot catch. */
export function compileCase(doc: GroundCaseDoc): GroundCase {
  const s = doc.structure
  if (s.individuals.length > MAX_AUTOMORPHISM_INDIVIDUALS) groundFail('too-many-individuals', { count: s.individuals.length, limit: MAX_AUTOMORPHISM_INDIVIDUALS }, 'structure.individuals')
  if (s.properties.length + s.relations.length > MAX_SYMBOLS) groundFail('too-many-symbols', { count: s.properties.length + s.relations.length, limit: MAX_SYMBOLS }, 'structure')
  const { defs, labels } = defsOf(doc)
  const seen = new Set<string>()
  const unique = (name: string, where: string) => {
    if (seen.has(name) || RESERVED_WORDS.has(name) || defs.has(name)) groundFail('duplicate-id', { id: name }, where)
    seen.add(name)
  }
  s.individuals.forEach((o, k) => unique(o.id, `structure.individuals.${k}.id`))
  for (const name of Object.keys(s.names)) unique(name, `structure.names.${name}`)
  s.properties.forEach((p, k) => unique(p.id, `structure.properties.${k}.id`))
  s.relations.forEach((r, k) => unique(r.id, `structure.relations.${k}.id`))
  const individualIds = new Set(s.individuals.map((o) => o.id))
  const knownIndividual = (o: string, where: string) => {
    if (!individualIds.has(o)) groundFail('unknown-individual', { id: o }, where)
  }
  for (const [name, o] of Object.entries(s.names)) knownIndividual(o, `structure.names.${name}`)
  s.properties.forEach((p, k) => p.holds?.forEach((o, j) => knownIndividual(o, `structure.properties.${k}.holds.${j}`)))
  s.relations.forEach((r, k) => r.pairs?.forEach(([a, b], j) => (knownIndividual(a, `structure.relations.${k}.pairs.${j}.0`), knownIndividual(b, `structure.relations.${k}.pairs.${j}.1`))))
  const vocab: Vocabulary = {
    names: new Set([...individualIds, ...Object.keys(s.names)]),
    properties: new Set(s.properties.map((p) => p.id)),
    relations: new Set(s.relations.map((r) => r.id)),
    defs,
  }
  const proposals: CaseProposal[] = [...BUILTIN_PROPOSALS.map((p) => ({ ...p, builtin: true })), ...doc.proposals.map((p) => ({ ...p, builtin: false }))]
  const proposalIds = new Set<string>()
  proposals.forEach((p, k) => {
    if (proposalIds.has(p.id)) groundFail('duplicate-id', { id: p.id }, `proposals.${k - BUILTIN_PROPOSALS.length}.id`)
    proposalIds.add(p.id)
  })
  const claimIds = new Set<string>()
  const claims: ClaimSpec[] = doc.ground.claims.map((c, k) => {
    if (claimIds.has(c.id)) groundFail('duplicate-id', { id: c.id }, `ground.claims.${k}.id`)
    claimIds.add(c.id)
    const label = c.label === undefined ? {} : { label: c.label }
    if ('proposal' in c) {
      const p = proposals.find((q) => q.id === c.proposal)
      if (p === undefined) groundFail('unknown-proposal', { id: c.proposal }, `ground.claims.${k}.proposal`)
      const clause = p[c.clause]
      if (clause === null) groundFail('absent-clause', { id: p.id, clause: c.clause }, `ground.claims.${k}.clause`)
      return {
        id: c.id,
        grounded: c.clause === 'identity' ? 'x = y' : 'x != y',
        full: clause.full,
        ...(clause.some === undefined ? {} : { some: clause.some }),
        vars: ['x', 'y'],
        proposal: { id: p.id, clause: c.clause },
        ...label,
      }
    }
    return {
      id: c.id,
      grounded: c.grounded,
      ...(c.full === undefined ? {} : { full: c.full }),
      ...(c.partial === undefined ? {} : { partial: c.partial }),
      ...(c.some === undefined ? {} : { some: c.some }),
      vars: schemaVars(parseRaw(c.grounded), vocab),
      ...label,
    }
  })
  const space: PremiseSpace = {
    defs: Object.fromEntries(
      [...defs.values()].filter((d) => Object.keys(d.variants).length > 1 && d.premise.startsWith('def:')).map((d) => [d.name, { variants: Object.keys(d.variants), default: d.defaultVariant }]),
    ),
    claims: Object.fromEntries(claims.map((c) => [c.id, true])),
  }
  const defaults = applySettings(defaultPremises(space), doc.premises, space)
  const structure = buildStructure(doc, vocab, defaults)
  return { doc, structure, vocab, space, defaults, proposals, claims, defLabels: labels }
}

/** The claim resolved under `premises` and instantiated over every assignment of its variables to names. */
export function claimInstances(c: GroundCase, claim: ClaimSpec, premises: Premises, i: Interpretation): ClaimInstance[] {
  const vars: Record<string, 'individual' | 'property' | 'relation'> = Object.fromEntries(claim.vars.map((v) => [v, 'individual' as const]))
  for (const [v, range] of Object.entries(claim.some ?? {})) vars[v] = range === 'Rel' ? 'relation' : 'property'
  const env = schemaEnv(vars)
  const grounded = resolveFormula(claim.grounded, c.vocab, premises, env)
  const partial = claim.partial !== undefined
  const sources = claim.partial ?? claim.full ?? []
  const members = sources.map((src) => resolveFormula(src, c.vocab, premises, env))
  let assignments: Record<string, string>[] = [{}]
  for (const v of claim.vars) assignments = assignments.flatMap((a) => i.names.map((n) => ({ ...a, [v]: n })))
  return assignments.map((a) => {
    const fill = (f: Formula) => Object.entries(a).reduce((g, [v, n]) => substitute(g, v, { kind: 'name', name: n }), f)
    let alternatives: Formula[][] = [members.map(fill)]
    for (const [v, range] of Object.entries(claim.some ?? {})) {
      alternatives = alternatives.flatMap((alt) => i.ranges[range].map((p: Pred) => alt.map((f) => substitute(f, v, p))))
    }
    return { claim: claim.id, grounded: fill(grounded), alternatives, partial }
  })
}

/** The case's premises with `settings` applied over its defaults. */
export function premisesFor(c: GroundCase, settings?: Readonly<Record<string, string>>): Premises {
  return applySettings(c.defaults, settings, c.space)
}
