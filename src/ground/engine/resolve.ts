import { groundFail } from './errors.ts'
import type { DefArg, Formula, Pred, PredSort, Term } from './formula.ts'
import type { Premises } from './premises.ts'
import type { RawFormula } from './syntax.ts'
import { parseRaw } from './syntax.ts'

/**
 * Settles what each name in a raw formula means against a case's vocabulary, and expands
 * definitions (with the variant the premises choose). Built in: `Refl(R)` (∀x Rxx), `Irr(R)` with the
 * variants `conditional` (∀x∀y(Rxy → x ≠ y), the default) and `negation` (∀x¬Rxx), chosen by
 * `def:Irr`, and `Exists(x)`, read as ∃y(y = x) or Ex by the `existence` premise. A case may override
 * them.
 */

export interface DefSpec {
  readonly name: string
  readonly params: readonly string[]
  /** Variant → body source; a definition without variants has the one variant `default`. */
  readonly variants: Readonly<Record<string, string>>
  readonly defaultVariant: string
  /** The premise that picks the variant: `def:<name>`, or `existence` for `Exists`. */
  readonly premise: string
}

export interface Vocabulary {
  /** Individual names. */
  readonly names: ReadonlySet<string>
  readonly properties: ReadonlySet<string>
  readonly relations: ReadonlySet<string>
  readonly defs: ReadonlyMap<string, DefSpec>
}

export const BUILTIN_DEFS: readonly DefSpec[] = [
  { name: 'Refl', params: ['R'], variants: { default: 'forall x R(x, x)' }, defaultVariant: 'default', premise: 'def:Refl' },
  {
    name: 'Irr',
    params: ['R'],
    variants: { conditional: 'forall x forall y (R(x, y) -> x != y)', negation: 'forall x ~R(x, x)' },
    defaultVariant: 'conditional',
    premise: 'def:Irr',
  },
  { name: 'Exists', params: ['x'], variants: { quantified: 'exists y (y = x)', predicate: 'E(x)' }, defaultVariant: 'quantified', premise: 'existence' },
]

/** A definition key as a case writes it, `Name(p1, p2)`, split into name and parameters. */
export function parseDefHead(head: string): { readonly name: string; readonly params: readonly string[] } | undefined {
  const m = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*\(\s*([A-Za-z_][A-Za-z0-9_]*(?:\s*,\s*[A-Za-z_][A-Za-z0-9_]*)*)\s*\)\s*$/.exec(head)
  if (m === null) return undefined
  return { name: m[1] as string, params: (m[2] as string).split(',').map((p) => p.trim()) }
}

/** The variant of `def` the premises choose. */
export function chosenVariant(def: DefSpec, premises: Premises): string {
  if (def.premise === 'existence') return def.variants[premises.existence] === undefined ? def.defaultVariant : premises.existence
  return premises.defs[def.name] ?? def.defaultVariant
}

export type Binding = { readonly kind: 'term'; readonly term: Term } | { readonly kind: 'pred'; readonly pred: Pred }

/** Variables already in force: schema variables of a claim or proposal, or a definition's parameters. */
export type Env = ReadonlyMap<string, Binding>

const rawCache = new Map<string, RawFormula>()

function raw(source: string): RawFormula {
  let f = rawCache.get(source)
  if (f === undefined) {
    f = parseRaw(source)
    if (rawCache.size > 500) rawCache.clear()
    rawCache.set(source, f)
  }
  return f
}

/** Schema variables as an environment: first-order ones (`x`, `y`) and second-order ones by sort. */
export function schemaEnv(vars: Readonly<Record<string, 'individual' | PredSort>>): Env {
  return new Map(
    Object.entries(vars).map(([name, sort]): [string, Binding] =>
      sort === 'individual' ? [name, { kind: 'term', term: { kind: 'var', name } }] : [name, { kind: 'pred', pred: { kind: 'var', name, sort } }],
    ),
  )
}

class Resolver {
  private readonly vocab: Vocabulary
  private readonly premises: Premises
  private readonly source: string
  constructor(vocab: Vocabulary, premises: Premises, source: string) {
    this.vocab = vocab
    this.premises = premises
    this.source = source
  }

  run(f: RawFormula, env: Env, stack: readonly string[]): Formula {
    switch (f.op) {
      case 'true':
      case 'false':
        return { op: f.op }
      case 'eq':
        return { op: 'eq', left: this.term(f.left, env), right: this.term(f.right, env) }
      case 'not':
        return { op: 'not', arg: this.run(f.arg, env, stack) }
      case 'and':
      case 'or':
      case 'imp':
      case 'iff':
        return { op: f.op, left: this.run(f.left, env, stack), right: this.run(f.right, env, stack) }
      case 'forall':
      case 'exists': {
        const variable = fresh(f.variable, env)
        const inner = new Map(env).set(f.variable, { kind: 'term', term: { kind: 'var', name: variable } })
        const restrict = f.restrict === undefined ? undefined : this.run(f.restrict, inner, stack)
        return { op: f.op, variable, ...(restrict === undefined ? {} : { restrict }), body: this.run(f.body, inner, stack) }
      }
      case 'forall2':
      case 'exists2': {
        const variable = fresh(f.variable, env)
        const sort: PredSort = f.range === 'Rel' ? 'relation' : 'property'
        const inner = new Map(env).set(f.variable, { kind: 'pred', pred: { kind: 'var', name: variable, sort } })
        return { op: f.op, variable, sort, range: f.range, body: this.run(f.body, inner, stack) }
      }
      case 'app':
        return this.app(f.name, f.args, env, stack)
    }
  }

  private app(name: string, args: readonly string[], env: Env, stack: readonly string[]): Formula {
    const bound = env.get(name)
    if (bound !== undefined) {
      if (bound.kind === 'term') groundFail('wrong-sort', { name, expected: 'property', formula: this.source })
      return this.atom(name, bound.pred, args, env)
    }
    const def = this.vocab.defs.get(name)
    if (def !== undefined) return this.expand(def, args, env, stack)
    if (name === 'E') {
      this.arity(name, 1, args)
      return { op: 'E', arg: this.term(args[0] as string, env) }
    }
    if (this.vocab.properties.has(name)) return this.atom(name, { kind: 'prop', id: name }, args, env)
    if (this.vocab.relations.has(name)) return this.atom(name, { kind: 'rel', id: name }, args, env)
    if (this.vocab.names.has(name)) groundFail('wrong-sort', { name, expected: 'property', formula: this.source })
    groundFail('unknown-symbol', { name, formula: this.source })
  }

  private atom(name: string, pred: Pred, args: readonly string[], env: Env): Formula {
    const sort = pred.kind === 'var' ? pred.sort : pred.kind === 'prop' ? 'property' : 'relation'
    this.arity(name, sort === 'property' ? 1 : 2, args)
    return { op: 'pred', pred, args: args.map((a) => this.term(a, env)) }
  }

  private arity(name: string, expected: number, args: readonly string[]): void {
    if (args.length !== expected) groundFail('wrong-arity', { name, expected, got: args.length, formula: this.source })
  }

  private term(name: string, env: Env): Term {
    const bound = env.get(name)
    if (bound !== undefined) {
      if (bound.kind === 'pred') groundFail('wrong-sort', { name, expected: 'individual', formula: this.source })
      return bound.term
    }
    if (this.vocab.names.has(name)) return { kind: 'name', name }
    if (this.vocab.properties.has(name) || this.vocab.relations.has(name)) groundFail('wrong-sort', { name, expected: 'individual', formula: this.source })
    groundFail('unknown-symbol', { name, formula: this.source })
  }

  private argument(name: string, env: Env): Binding {
    const bound = env.get(name)
    if (bound !== undefined) return bound
    if (this.vocab.names.has(name)) return { kind: 'term', term: { kind: 'name', name } }
    if (this.vocab.properties.has(name)) return { kind: 'pred', pred: { kind: 'prop', id: name } }
    if (this.vocab.relations.has(name)) return { kind: 'pred', pred: { kind: 'rel', id: name } }
    groundFail('unknown-symbol', { name, formula: this.source })
  }

  private expand(def: DefSpec, args: readonly string[], env: Env, stack: readonly string[]): Formula {
    if (stack.includes(def.name)) groundFail('recursive-definition', { name: def.name })
    this.arity(def.name, def.params.length, args)
    const values = args.map((a) => this.argument(a, env))
    const inner: Env = new Map(def.params.map((p, i) => [p, values[i] as Binding]))
    const body = def.variants[chosenVariant(def, this.premises)] as string
    const expanded = new Resolver(this.vocab, this.premises, body).run(raw(body), inner, [...stack, def.name])
    const noteArgs: DefArg[] = values.map((v) => (v.kind === 'term' ? v.term : v.pred))
    return { ...expanded, def: { name: def.name, args: noteArgs } }
  }
}

/** `name`, or `name1`, `name2`… when a variable in force (other than `name` itself) is already called that. */
function fresh(name: string, env: Env): string {
  const taken = new Set<string>()
  for (const [key, b] of env) {
    if (key === name) continue
    if (b.kind === 'term' && b.term.kind === 'var') taken.add(b.term.name)
    if (b.kind === 'pred' && b.pred.kind === 'var') taken.add(b.pred.name)
  }
  if (!taken.has(name)) return name
  for (let i = 1; ; i++) if (!taken.has(`${name}${i}`)) return `${name}${i}`
}

/** Parse and resolve `source` against `vocab`, with `env` in force (schema variables). Throws a `GroundError`. */
export function resolveFormula(source: string, vocab: Vocabulary, premises: Premises, env: Env = new Map()): Formula {
  return new Resolver(vocab, premises, source).run(raw(source), env, [])
}
