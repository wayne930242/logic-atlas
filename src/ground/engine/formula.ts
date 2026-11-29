import type { RangeName } from './syntax.ts'

/**
 * Formulas after `resolve`: every name is known to be an individual's name, a property, a relation
 * or a variable, and every definition is expanded (the expansion keeps a `def` note, so a fact such as
 * Irr(R) can still be shown as [R is irreflexive]). Pure data; equality of facts goes through
 * {@link factKey}.
 */

export type Term = { readonly kind: 'var'; readonly name: string } | { readonly kind: 'name'; readonly name: string }

export type PredSort = 'property' | 'relation'

export type Pred =
  | { readonly kind: 'prop'; readonly id: string }
  | { readonly kind: 'rel'; readonly id: string }
  | { readonly kind: 'var'; readonly name: string; readonly sort: PredSort }

/** What a definition was applied to, for display. */
export type DefArg = Term | Pred

export interface DefNote {
  readonly name: string
  readonly args: readonly DefArg[]
}

export type Binary = 'and' | 'or' | 'imp' | 'iff'

type Node =
  | { readonly op: 'true' }
  | { readonly op: 'false' }
  | { readonly op: 'pred'; readonly pred: Pred; readonly args: readonly Term[] }
  | { readonly op: 'eq'; readonly left: Term; readonly right: Term }
  /** The existence predicate Ea. */
  | { readonly op: 'E'; readonly arg: Term }
  | { readonly op: 'not'; readonly arg: Formula }
  | { readonly op: Binary; readonly left: Formula; readonly right: Formula }
  | { readonly op: 'forall' | 'exists'; readonly variable: string; readonly restrict?: Formula; readonly body: Formula }
  | { readonly op: 'forall2' | 'exists2'; readonly variable: string; readonly sort: PredSort; readonly range: RangeName; readonly body: Formula }

export type Formula = Node & { readonly def?: DefNote }

export const isQuantifier1 = (f: Formula): f is Extract<Formula, { op: 'forall' | 'exists' }> => f.op === 'forall' || f.op === 'exists'
export const isQuantifier2 = (f: Formula): f is Extract<Formula, { op: 'forall2' | 'exists2' }> => f.op === 'forall2' || f.op === 'exists2'

/** A value a variable can be replaced by: a name for a first-order variable, a predicate for a second-order one. */
export type Value = Term | Pred

function substTerm(t: Term, variable: string, value: Value): Term {
  return t.kind === 'var' && t.name === variable ? (value as Term) : t
}

function substPred(p: Pred, variable: string, value: Value): Pred {
  return p.kind === 'var' && p.name === variable ? (value as Pred) : p
}

function substArg(a: DefArg, variable: string, value: Value): DefArg {
  return a.kind === 'name' || a.kind === 'prop' || a.kind === 'rel' ? a : a.kind === 'var' && 'sort' in a ? substPred(a, variable, value) : substTerm(a as Term, variable, value)
}

/**
 * `f` with the free occurrences of `variable` replaced by `value`. Values are closed (names and
 * predicate constants), so no capture can happen.
 */
export function substitute(f: Formula, variable: string, value: Value): Formula {
  const def = f.def === undefined ? undefined : { name: f.def.name, args: f.def.args.map((a) => substArg(a, variable, value)) }
  const withDef = (g: Node): Formula => (def === undefined ? g : { ...g, def })
  switch (f.op) {
    case 'true':
    case 'false':
      return f
    case 'pred':
      return withDef({ op: 'pred', pred: substPred(f.pred, variable, value), args: f.args.map((t) => substTerm(t, variable, value)) })
    case 'eq':
      return withDef({ op: 'eq', left: substTerm(f.left, variable, value), right: substTerm(f.right, variable, value) })
    case 'E':
      return withDef({ op: 'E', arg: substTerm(f.arg, variable, value) })
    case 'not':
      return withDef({ op: 'not', arg: substitute(f.arg, variable, value) })
    case 'and':
    case 'or':
    case 'imp':
    case 'iff':
      return withDef({ op: f.op, left: substitute(f.left, variable, value), right: substitute(f.right, variable, value) })
    case 'forall':
    case 'exists':
      if (f.variable === variable) return f
      return withDef({
        op: f.op,
        variable: f.variable,
        ...(f.restrict === undefined ? {} : { restrict: substitute(f.restrict, variable, value) }),
        body: substitute(f.body, variable, value),
      })
    case 'forall2':
    case 'exists2':
      if (f.variable === variable) return f
      return withDef({ op: f.op, variable: f.variable, sort: f.sort, range: f.range, body: substitute(f.body, variable, value) })
  }
}

/** The free variables of `f`, first and second order, in order of first appearance. */
export function freeVariables(f: Formula): string[] {
  const out: string[] = []
  const add = (name: string, bound: ReadonlySet<string>) => {
    if (!bound.has(name) && !out.includes(name)) out.push(name)
  }
  const term = (t: Term, bound: ReadonlySet<string>) => {
    if (t.kind === 'var') add(t.name, bound)
  }
  const walk = (g: Formula, bound: ReadonlySet<string>): void => {
    switch (g.op) {
      case 'true':
      case 'false':
        return
      case 'pred':
        if (g.pred.kind === 'var') add(g.pred.name, bound)
        for (const t of g.args) term(t, bound)
        return
      case 'eq':
        term(g.left, bound)
        term(g.right, bound)
        return
      case 'E':
        term(g.arg, bound)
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
      default: {
        const inner = new Set(bound).add(g.variable)
        if (isQuantifier1(g) && g.restrict !== undefined) walk(g.restrict, inner)
        walk(g.body, inner)
      }
    }
  }
  walk(f, new Set())
  return out
}

function termKey(t: Term): string {
  return t.kind === 'var' ? `?${t.name}` : t.name
}

function predKey(p: Pred): string {
  return p.kind === 'var' ? `?${p.name}` : p.id
}

/**
 * A fact's identity when facts are individuated by the sentences that state them (`terms`): the
 * structure of the formula with its names, ignoring display notes, and with the two sides of every
 * identity in a fixed order, so [a = b] and [b = a] are one fact. Bound variables are renamed by
 * depth, so ∃y(y = a) and ∃z(z = a) are one fact too.
 */
export function factKey(f: Formula): string {
  const walk = (g: Formula, bound: readonly string[]): string => {
    const v = (t: Term): string => (t.kind === 'var' && bound.includes(t.name) ? `#${bound.length - bound.lastIndexOf(t.name)}` : termKey(t))
    const p = (q: Pred): string => (q.kind === 'var' && bound.includes(q.name) ? `#${bound.length - bound.lastIndexOf(q.name)}` : predKey(q))
    switch (g.op) {
      case 'true':
      case 'false':
        return g.op
      case 'pred':
        return `${p(g.pred)}(${g.args.map(v).join(',')})`
      case 'eq': {
        const [a, b] = [v(g.left), v(g.right)].sort()
        return `${a}=${b}`
      }
      case 'E':
        return `E(${v(g.arg)})`
      case 'not':
        return `~${walk(g.arg, bound)}`
      case 'and':
      case 'or':
      case 'imp':
      case 'iff':
        return `(${walk(g.left, bound)} ${g.op} ${walk(g.right, bound)})`
      case 'forall':
      case 'exists': {
        const inner = [...bound, g.variable]
        const r = g.restrict === undefined ? '' : `:${walk(g.restrict, inner)}`
        return `${g.op}${r}.${walk(g.body, inner)}`
      }
      case 'forall2':
      case 'exists2':
        return `${g.op}[${g.range}].${walk(g.body, [...bound, g.variable])}`
    }
  }
  return walk(f, [])
}

/** The names (individual names) that occur in `f`, in order of appearance. */
export function namesIn(f: Formula): string[] {
  const out: string[] = []
  const term = (t: Term) => {
    if (t.kind === 'name' && !out.includes(t.name)) out.push(t.name)
  }
  const walk = (g: Formula): void => {
    switch (g.op) {
      case 'pred':
        g.args.forEach(term)
        return
      case 'eq':
        term(g.left)
        term(g.right)
        return
      case 'E':
        term(g.arg)
        return
      case 'not':
        walk(g.arg)
        return
      case 'and':
      case 'or':
      case 'imp':
      case 'iff':
        walk(g.left)
        walk(g.right)
        return
      case 'forall':
      case 'exists':
        if (g.restrict !== undefined) walk(g.restrict)
        walk(g.body)
        return
      case 'forall2':
      case 'exists2':
        walk(g.body)
        return
      default:
    }
  }
  walk(f)
  return out
}

export const not = (arg: Formula): Formula => ({ op: 'not', arg })
export const and = (left: Formula, right: Formula): Formula => ({ op: 'and', left, right })
export const or = (left: Formula, right: Formula): Formula => ({ op: 'or', left, right })
