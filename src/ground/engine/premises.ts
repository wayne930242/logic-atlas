import { groundFail } from './errors.ts'

/**
 * The premises (rule switches) a reader turns on and off. Each fixed key has its values, the
 * default first; a case overrides the defaults and a preset overrides the case. Definitions with
 * variants add `def:<name>` keys and every claim a `claim:<id>` key.
 */

export type OnOff = 'on' | 'off'

/** Fixed premise keys and their values, the default first. */
export const PREMISE_VALUES = {
  /** A, B < A ∧ B. */
  conjunction: ['on', 'off'],
  /** Each true disjunct fully grounds a disjunction; both together too. */
  disjunction: ['on', 'off'],
  /** Each true instance fully grounds an existential. */
  existential: ['on', 'off'],
  /** All instances fully ground a universal; `restricted` reads ∀x(ψ → φ) as (∀x : ψ)φ and ∃x(ψ ∧ φ) as (∃x : ψ)φ. */
  universal: ['unrestricted', 'restricted'],
  /** A → B shares the grounds of ¬A ∨ B, A ↔ B those of (A ∧ B) ∨ (¬A ∧ ¬B). */
  equivalents: ['on', 'off'],
  /** Partial ground is transitive. */
  transitivity: ['on', 'off'],
  /** A full ground that obtains necessitates what it grounds (the discernibility verdicts). */
  necessitation: ['on', 'off'],
  /** "a exists": ∃y(y = a), or the predicate Ea. */
  existence: ['quantified', 'predicate'],
  /** The properties `Prop` ranges over: the qualitative ones, every listed one, or those and the haecceities. */
  scope: ['qualitative', 'nonhaecceitistic', 'all'],
} as const satisfies Readonly<Record<string, readonly string[]>>

export type FixedPremise = keyof typeof PREMISE_VALUES

export const FIXED_PREMISES = Object.keys(PREMISE_VALUES) as FixedPremise[]

export type Premises = { readonly [K in FixedPremise]: (typeof PREMISE_VALUES)[K][number] } & {
  /** Definition name → its chosen variant. */
  readonly defs: Readonly<Record<string, string>>
  /** Claim id → on. */
  readonly claims: Readonly<Record<string, boolean>>
}

/** Premises as a case or preset writes them: `{ "equivalents": "off", "def:Irr": "negation", "claim:weak-distinct": "on" }`. */
export type PremiseSettings = Readonly<Record<string, string>>

/** What the premises of one case can be: its definitions' variants and its claims. */
export interface PremiseSpace {
  readonly defs: Readonly<Record<string, { readonly variants: readonly string[]; readonly default: string }>>
  readonly claims: Readonly<Record<string, boolean>>
}

export function defaultPremises(space: PremiseSpace): Premises {
  const fixed = Object.fromEntries(FIXED_PREMISES.map((k) => [k, PREMISE_VALUES[k][0]])) as { [K in FixedPremise]: (typeof PREMISE_VALUES)[K][number] }
  return {
    ...fixed,
    defs: Object.fromEntries(Object.entries(space.defs).map(([name, d]) => [name, d.default])),
    claims: { ...space.claims },
  }
}

/** Every premise key of `space`: the fixed ones, then `def:` and `claim:` keys. */
export function premiseKeys(space: PremiseSpace): string[] {
  return [...FIXED_PREMISES, ...Object.keys(space.defs).map((d) => `def:${d}`), ...Object.keys(space.claims).map((c) => `claim:${c}`)]
}

/** The values premise `key` takes in `space`, the default first. */
export function premiseValues(space: PremiseSpace, key: string): readonly string[] {
  if (key in PREMISE_VALUES) return PREMISE_VALUES[key as FixedPremise]
  if (key.startsWith('def:')) {
    const d = space.defs[key.slice(4)]
    if (d === undefined) groundFail('unknown-premise', { key })
    return [d.default, ...d.variants.filter((v) => v !== d.default)]
  }
  if (key.startsWith('claim:')) {
    if (!(key.slice(6) in space.claims)) groundFail('unknown-premise', { key })
    return ['on', 'off']
  }
  groundFail('unknown-premise', { key })
}

/** `base` with `settings` applied; throws on an unknown key or value. */
export function applySettings(base: Premises, settings: PremiseSettings | undefined, space: PremiseSpace): Premises {
  if (settings === undefined) return base
  let out: Premises = base
  for (const [key, value] of Object.entries(settings)) {
    const allowed = premiseValues(space, key)
    if (!allowed.includes(value)) groundFail('bad-premise-value', { key, value, allowed })
    if (key.startsWith('def:')) out = { ...out, defs: { ...out.defs, [key.slice(4)]: value } }
    else if (key.startsWith('claim:')) out = { ...out, claims: { ...out.claims, [key.slice(6)]: value === 'on' } }
    else out = { ...out, [key]: value }
  }
  return out
}

/** The value of premise `key` in `p`, as written. */
export function premiseValue(p: Premises, key: string): string {
  if (key.startsWith('def:')) return p.defs[key.slice(4)] ?? ''
  if (key.startsWith('claim:')) return p.claims[key.slice(6)] === true ? 'on' : 'off'
  return (p as unknown as Record<string, string>)[key] ?? ''
}

/** The keys on which `a` and `b` differ. */
export function premiseDiff(space: PremiseSpace, a: Premises, b: Premises): string[] {
  return premiseKeys(space).filter((k) => premiseValue(a, k) !== premiseValue(b, k))
}
