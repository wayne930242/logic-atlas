/**
 * Every error the ground engine and its data layer raise has a stable code and its parameters, so an
 * interface can word it in its own language. `Error.message` is the English wording below.
 */

/** Parameters per problem code. */
export interface GroundProblemParams {
  // formula syntax; positions are 0-based character offsets into `source`
  readonly 'parse-unexpected-character': { readonly source: string; readonly position: number; readonly character: string }
  readonly 'parse-unexpected-token': { readonly source: string; readonly position: number; readonly token: string }
  readonly 'parse-unexpected-end': { readonly source: string; readonly position: number }
  readonly 'parse-expected': { readonly source: string; readonly position: number; readonly expected: string }
  // formulas against the case
  /** A name that is no individual, property, relation, definition or bound variable. */
  readonly 'unknown-symbol': { readonly name: string; readonly formula: string }
  readonly 'wrong-arity': { readonly name: string; readonly expected: number; readonly got: number; readonly formula: string }
  /** A property or relation symbol where an individual is needed, or the other way round. */
  readonly 'wrong-sort': { readonly name: string; readonly expected: 'individual' | 'property' | 'relation'; readonly formula: string }
  /** A free variable in a formula that must be closed (a target, a preset's fact). */
  readonly 'free-variable': { readonly variable: string; readonly formula: string }
  readonly 'recursive-definition': { readonly name: string }
  // structures
  readonly 'duplicate-id': { readonly id: string }
  readonly 'unknown-individual': { readonly id: string }
  readonly 'unknown-relation': { readonly id: string }
  readonly 'absent-clause': { readonly id: string; readonly clause: 'identity' | 'distinctness' }
  readonly 'unknown-proposal': { readonly id: string }
  readonly 'unknown-claim': { readonly id: string }
  readonly 'unknown-variant': { readonly definition: string; readonly variant: string }
  readonly 'unknown-premise': { readonly key: string }
  readonly 'bad-premise-value': { readonly key: string; readonly value: string; readonly allowed: readonly string[] }
  readonly 'too-many-individuals': { readonly count: number; readonly limit: number }
  readonly 'too-many-symbols': { readonly count: number; readonly limit: number }
  readonly 'too-many-facts': { readonly count: number; readonly limit: number }
  // documents
  readonly 'not-json': { readonly detail: string }
  readonly 'too-large': Record<string, never>
  /** A component given a preset id the case does not have. */
  readonly 'unknown-preset': { readonly id: string }
  /** A preset's `expect` keys belong to another kind of query. */
  readonly 'expect-kind': { readonly preset: string; readonly kind: string }
  /** A property gives both or neither of `holds` and `define` (a relation: `pairs` and `define`). */
  readonly 'extension-source': { readonly id: string }
  /** Any other schema complaint, already worded per locale. */
  readonly schema: { readonly message: { readonly 'zh-TW': string; readonly en: string } }
}

export type GroundProblemCode = keyof GroundProblemParams

/** One problem: its code, parameters and, when known, where it sits (a path into the document, e.g. `ground.targets.0`). */
export type GroundProblem = {
  readonly [K in GroundProblemCode]: { readonly code: K; readonly params: GroundProblemParams[K]; readonly where?: string }
}[GroundProblemCode]

export function groundProblem<K extends GroundProblemCode>(code: K, params: GroundProblemParams[K], where?: string): GroundProblem {
  return (where === undefined ? { code, params } : { code, params, where }) as GroundProblem
}

/** Wording per code; the interface supplies one per locale. */
export interface GroundProblemWording {
  readonly messages: { readonly [K in GroundProblemCode]: (params: GroundProblemParams[K]) => string }
  readonly join: (where: string, message: string) => string
}

const at = (p: { readonly source: string; readonly position: number }): string => ` at position ${p.position + 1} of ${JSON.stringify(p.source)}`

export const GROUND_PROBLEMS_EN: GroundProblemWording = {
  join: (where, message) => `${where}: ${message}`,
  messages: {
    'parse-unexpected-character': (p) => `unexpected character ${p.character}${at(p)}`,
    'parse-unexpected-token': (p) => `unexpected ${p.token}${at(p)}`,
    'parse-unexpected-end': (p) => `the formula ends too early${at(p)}`,
    'parse-expected': (p) => `expected ${p.expected}${at(p)}`,
    'unknown-symbol': (p) => `${p.name} is no individual, property, relation, definition or bound variable in ${JSON.stringify(p.formula)}`,
    'wrong-arity': (p) => `${p.name} takes ${p.expected} argument(s), not ${p.got}, in ${JSON.stringify(p.formula)}`,
    'wrong-sort': (p) => `${p.name} must be ${p.expected === 'individual' ? 'an individual' : `a ${p.expected}`} in ${JSON.stringify(p.formula)}`,
    'free-variable': (p) => `${p.variable} is free in ${JSON.stringify(p.formula)}, which must be closed`,
    'recursive-definition': (p) => `the definition ${p.name} uses itself`,
    'duplicate-id': (p) => `${p.id} is used twice`,
    'unknown-individual': (p) => `no individual ${p.id}`,
    'unknown-relation': (p) => `no relation ${p.id}`,
    'absent-clause': (p) => `${p.id} has no ${p.clause} clause`,
    'unknown-proposal': (p) => `no proposal ${p.id}`,
    'unknown-claim': (p) => `no claim ${p.id}`,
    'unknown-variant': (p) => `the definition ${p.definition} has no variant ${p.variant}`,
    'unknown-premise': (p) => `no premise ${p.key}`,
    'bad-premise-value': (p) => `${p.key} cannot be ${p.value}; it is one of ${p.allowed.join(', ')}`,
    'too-many-individuals': (p) => `${p.count} individuals; the limit is ${p.limit}`,
    'too-many-symbols': (p) => `${p.count} properties and relations; the limit is ${p.limit}`,
    'too-many-facts': (p) => `${p.count} facts; the limit is ${p.limit}`,
    'not-json': (p) => `not JSON: ${p.detail}`,
    'too-large': () => 'the document is too large',
    'unknown-preset': (p) => `no preset ${p.id}`,
    'expect-kind': (p) => `preset ${p.preset} expects results a ${p.kind} query does not give`,
    'extension-source': (p) => `${p.id} needs exactly one of its extension and define`,
    schema: (p) => p.message.en,
  },
}

/** The problem worded by `wording` (English by default). */
export function groundProblemText(p: GroundProblem, wording: GroundProblemWording = GROUND_PROBLEMS_EN): string {
  const message = (wording.messages[p.code] as (params: unknown) => string)(p.params)
  return p.where === undefined ? message : wording.join(p.where, message)
}

/** An error carrying a {@link GroundProblem}; its message is the English wording. */
export class GroundError extends Error {
  readonly problem: GroundProblem

  constructor(p: GroundProblem) {
    super(groundProblemText(p))
    this.name = 'GroundError'
    this.problem = p
  }
}

export function groundFail<K extends GroundProblemCode>(code: K, params: GroundProblemParams[K], where?: string): never {
  throw new GroundError(groundProblem(code, params, where))
}

/** The problem behind `error`, when it is one of ours. */
export function groundProblemOf(error: unknown): GroundProblem | undefined {
  return error instanceof GroundError ? error.problem : undefined
}
