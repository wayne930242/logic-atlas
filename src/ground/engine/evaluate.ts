import type { FiniteStructure } from '../../logic/structure.ts'
import { hasProperty, namesOf, propertyById, referent, relates, relationById } from '../../logic/structure.ts'
import type { Formula, Pred, Term } from './formula.ts'
import type { Premises } from './premises.ts'
import type { RangeName } from './syntax.ts'

/**
 * Truth on a finite structure. First-order quantifiers range over the individuals; second-order
 * ones over the case's listed properties or relations only, as the `scope` premise admits them (a
 * finite stand-in for "all properties", which the figures say in words).
 */

export interface Interpretation {
  /** The structure, its haecceities (`=o`) appended to the properties when the case makes them available. */
  readonly structure: FiniteStructure
  /** What each second-order range covers under the premises. */
  readonly ranges: Readonly<Record<RangeName, readonly Pred[]>>
  /** The names instances are taken over, in order (every individual's id first). */
  readonly names: readonly string[]
}

/** The ranges `scope` gives: Qual the qualitative properties; Prop those, every listed property, or those and the haecceities; Rel every relation. */
export function interpretation(structure: FiniteStructure, premises: Pick<Premises, 'scope'>): Interpretation {
  const listed = structure.properties.filter((p) => p.haecceityOf === undefined)
  const qual: Pred[] = listed.filter((p) => p.qualitative).map((p) => ({ kind: 'prop', id: p.id }))
  const prop: Pred[] =
    premises.scope === 'qualitative'
      ? qual
      : (premises.scope === 'nonhaecceitistic' ? listed : structure.properties).map((p) => ({ kind: 'prop', id: p.id }))
  const rel: Pred[] = structure.relations.map((r) => ({ kind: 'rel', id: r.id }))
  return { structure, ranges: { Qual: qual, Prop: prop, Rel: rel }, names: namesOf(structure) }
}

type Value = string | Pred
type Assignment = ReadonlyMap<string, Value>

function individual(i: Interpretation, t: Term, env: Assignment): string {
  if (t.kind === 'var') {
    const v = env.get(t.name)
    if (typeof v !== 'string') throw new Error(`unbound variable ${t.name}`)
    return v
  }
  const o = referent(i.structure, t.name)
  if (o === undefined) throw new Error(`no individual named ${t.name}`)
  return o
}

function predicate(p: Pred, env: Assignment): Exclude<Pred, { kind: 'var' }> {
  if (p.kind !== 'var') return p
  const v = env.get(p.name)
  if (v === undefined || typeof v === 'string' || v.kind === 'var') throw new Error(`unbound variable ${p.name}`)
  return v
}

function truth(i: Interpretation, f: Formula, env: Assignment): boolean {
  switch (f.op) {
    case 'true':
      return true
    case 'false':
      return false
    case 'pred': {
      const p = predicate(f.pred, env)
      const args = f.args.map((t) => individual(i, t, env))
      if (p.kind === 'prop') {
        const prop = propertyById(i.structure, p.id)
        return prop !== undefined && hasProperty(prop, args[0] as string)
      }
      const rel = relationById(i.structure, p.id)
      return rel !== undefined && relates(rel, args[0] as string, args[1] as string)
    }
    case 'eq':
      return individual(i, f.left, env) === individual(i, f.right, env)
    case 'E':
      // Every individual of the structure exists.
      return i.structure.individuals.includes(individual(i, f.arg, env))
    case 'not':
      return !truth(i, f.arg, env)
    case 'and':
      return truth(i, f.left, env) && truth(i, f.right, env)
    case 'or':
      return truth(i, f.left, env) || truth(i, f.right, env)
    case 'imp':
      return !truth(i, f.left, env) || truth(i, f.right, env)
    case 'iff':
      return truth(i, f.left, env) === truth(i, f.right, env)
    case 'forall':
    case 'exists': {
      const test = (o: string): boolean => {
        const inner = new Map(env).set(f.variable, o)
        if (f.restrict !== undefined && !truth(i, f.restrict, inner)) return f.op === 'forall'
        return truth(i, f.body, inner)
      }
      return f.op === 'forall' ? i.structure.individuals.every(test) : i.structure.individuals.some(test)
    }
    case 'forall2':
    case 'exists2': {
      const test = (p: Pred): boolean => truth(i, f.body, new Map(env).set(f.variable, p))
      const range = i.ranges[f.range]
      return f.op === 'forall2' ? range.every(test) : range.some(test)
    }
  }
}

/** Whether the closed formula `f` is true on the interpretation. */
export function holds(i: Interpretation, f: Formula): boolean {
  return truth(i, f, new Map())
}

/** Whether `f` is true with its free variables assigned (individual ids for first-order ones, predicates for second-order ones). */
export function holdsWith(i: Interpretation, f: Formula, assignment: Readonly<Record<string, Value>>): boolean {
  return truth(i, f, new Map(Object.entries(assignment)))
}
