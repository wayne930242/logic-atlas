import type { RelationCheck } from '../../logic/relations.ts'
import { checkRelation } from '../../logic/relations.ts'
import type { Automorphism, FiniteStructure, StructureRelation } from '../../logic/structure.ts'
import { automorphisms, finiteRelation, hasProperty, referent, relates, sameOrbit } from '../../logic/structure.ts'
import { groundFail } from './errors.ts'

/**
 * Discernibility of one pair of names on a finite structure: which properties they share, whether
 * a qualitative property, a qualitative formula (absolute), an asymmetric relation (relative) or a
 * relation one of them lacks to itself (weak) tells them apart, and which relations between them are
 * irreflexive or reflexive on the whole domain.
 */

export interface PropertyRow {
  readonly id: string
  readonly qualitative: boolean
  readonly haecceity: boolean
  readonly a: boolean
  readonly b: boolean
}

export interface RelationRow {
  readonly id: string
  readonly qualitative: boolean
  /** Wörner's four facts: Rab, Rba, ¬Raa, ¬Rbb. */
  readonly ab: boolean
  readonly ba: boolean
  readonly notAa: boolean
  readonly notBb: boolean
  readonly irreflexive: RelationCheck
  readonly reflexive: RelationCheck
}

/**
 * Why two individuals are absolutely discernible: a qualitative property one has; a relational
 * profile (∃y Rxy, ∃y Ryx, ∃y(Rxy ∧ Fy), ∃y(Ryx ∧ Fy)) one has; or only the whole structure, with the
 * number of colour-refinement rounds that separate them.
 */
export type AbsoluteWitness =
  | { readonly kind: 'property'; readonly property: string; readonly of: 'a' | 'b' }
  | { readonly kind: 'profile'; readonly relation: string; readonly direction: 'out' | 'in'; readonly property?: string; readonly of: 'a' | 'b' }
  | { readonly kind: 'structure'; readonly depth: number }

export interface Discernment {
  readonly a: string
  readonly b: string
  /** The two names refer to one individual. */
  readonly same: boolean
  readonly properties: readonly PropertyRow[]
  /** Every qualitative property is had by both or neither. */
  readonly sharesQualitative: boolean
  /** A qualitative property that one has and the other lacks. */
  readonly propertyDiscernible: { readonly holds: boolean; readonly witness?: string }
  readonly absolute: { readonly holds: boolean; readonly witness?: AbsoluteWitness }
  /** A qualitative relation with Rab ∧ ¬Rba. */
  readonly relative: { readonly holds: boolean; readonly witness?: string }
  /** A qualitative relation with Rab ∧ ¬Raa, or Rab ∧ ¬Rbb. */
  readonly weak: { readonly holds: boolean; readonly witness?: string }
  readonly relations: readonly RelationRow[]
  /** A relation with Rab that is irreflexive on the whole domain (Shumener's weak-discernibility ground). */
  readonly irreflexiveWitness?: string
  /** Every relation holding from a to b is reflexive (the weak proposal's identity clause). */
  readonly allReflexive: boolean
}

function relationRow(s: FiniteStructure, r: StructureRelation, a: string, b: string): RelationRow {
  const fr = finiteRelation(s, r)
  return {
    id: r.id,
    qualitative: r.qualitative,
    ab: relates(r, a, b),
    ba: relates(r, b, a),
    notAa: !relates(r, a, a),
    notBb: !relates(r, b, b),
    irreflexive: checkRelation(fr, 'irreflexive'),
    reflexive: checkRelation(fr, 'reflexive'),
  }
}

/** Colour refinement on the qualitative vocabulary: the round at which `a` and `b` first get different colours, or undefined. */
function refinementDepth(s: FiniteStructure, a: string, b: string): number | undefined {
  const props = s.properties.filter((p) => p.qualitative)
  const rels = s.relations.filter((r) => r.qualitative)
  let colour = new Map(s.individuals.map((o) => [o, props.map((p) => (hasProperty(p, o) ? '1' : '0')).join('') + rels.map((r) => (relates(r, o, o) ? '1' : '0')).join('')]))
  for (let round = 0; round <= s.individuals.length; round++) {
    if (colour.get(a) !== colour.get(b)) return round
    const next = new Map<string, string>()
    for (const o of s.individuals) {
      const parts = rels.map((r) => {
        const out = s.individuals.filter((y) => y !== o && relates(r, o, y)).map((y) => colour.get(y)).sort()
        const inn = s.individuals.filter((y) => y !== o && relates(r, y, o)).map((y) => colour.get(y)).sort()
        return `${out.join(',')}|${inn.join(',')}`
      })
      next.set(o, `${colour.get(o)}{${parts.join(';')}}`)
    }
    colour = next
  }
  return undefined
}

function absoluteWitness(s: FiniteStructure, a: string, b: string): AbsoluteWitness {
  const props = s.properties.filter((p) => p.qualitative)
  const rels = s.relations.filter((r) => r.qualitative)
  for (const p of props) if (hasProperty(p, a) !== hasProperty(p, b)) return { kind: 'property', property: p.id, of: hasProperty(p, a) ? 'a' : 'b' }
  const profile = (r: StructureRelation, dir: 'out' | 'in', o: string, prop?: (y: string) => boolean): boolean =>
    s.individuals.some((y) => (dir === 'out' ? relates(r, o, y) : relates(r, y, o)) && (prop === undefined || prop(y)))
  for (const r of rels) {
    for (const dir of ['out', 'in'] as const) {
      const pa = profile(r, dir, a)
      if (pa !== profile(r, dir, b)) return { kind: 'profile', relation: r.id, direction: dir, of: pa ? 'a' : 'b' }
      for (const p of props) {
        const test = (y: string) => hasProperty(p, y)
        const qa = profile(r, dir, a, test)
        if (qa !== profile(r, dir, b, test)) return { kind: 'profile', relation: r.id, direction: dir, property: p.id, of: qa ? 'a' : 'b' }
      }
    }
  }
  return { kind: 'structure', depth: refinementDepth(s, a, b) ?? s.individuals.length }
}

/**
 * Discernibility of the names `a` and `b` on `s`. Absolute discernibility is decided by the
 * automorphisms of the qualitative structure (at most 8 individuals); pass them in when checking many
 * pairs of one structure.
 */
export function discern(s: FiniteStructure, a: string, b: string, auts?: readonly Automorphism[]): Discernment {
  const oa = referent(s, a)
  const ob = referent(s, b)
  if (oa === undefined) groundFail('unknown-individual', { id: a })
  if (ob === undefined) groundFail('unknown-individual', { id: b })
  const same = oa === ob
  const properties: PropertyRow[] = s.properties.map((p) => ({
    id: p.id,
    qualitative: p.qualitative,
    haecceity: p.haecceityOf !== undefined,
    a: hasProperty(p, oa),
    b: hasProperty(p, ob),
  }))
  const qualDiff = properties.find((p) => p.qualitative && p.a !== p.b)
  const relations = s.relations.map((r) => relationRow(s, r, oa, ob))
  const qualRel = relations.filter((r) => r.qualitative)
  const relative = qualRel.find((r) => r.ab && !r.ba)
  const weak = same ? undefined : qualRel.find((r) => r.ab && (r.notAa || r.notBb))
  const absolute = !same && !sameOrbit(s, oa, ob, auts ?? automorphisms(s))
  const irreflexive = relations.find((r) => r.ab && r.irreflexive.holds)
  return {
    a,
    b,
    same,
    properties,
    sharesQualitative: qualDiff === undefined,
    propertyDiscernible: qualDiff === undefined ? { holds: false } : { holds: true, witness: qualDiff.id },
    absolute: absolute ? { holds: true, witness: absoluteWitness(s, oa, ob) } : { holds: false },
    relative: relative === undefined ? { holds: false } : { holds: true, witness: relative.id },
    weak: weak === undefined ? { holds: false } : { holds: true, witness: weak.id },
    relations,
    ...(irreflexive === undefined ? {} : { irreflexiveWitness: irreflexive.id }),
    allReflexive: relations.filter((r) => r.ab).every((r) => r.reflexive.holds),
  }
}
