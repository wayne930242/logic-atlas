/**
 * What can be wrong with a structure document: a stable code with its parameters and, when known, the
 * path where it sits. The interface words each code per language (English here, Chinese in i18n/zh.ts).
 */

export interface StructureProblemParams {
  readonly 'not-json': { readonly detail: string }
  readonly 'too-large': Record<string, never>
  /** Any schema complaint, already worded per locale. */
  readonly schema: { readonly message: { readonly 'zh-TW': string; readonly en: string } }
  /** The figure takes another kind of document. */
  readonly 'wrong-kind': { readonly expected: string; readonly got: string }
  readonly 'duplicate-id': { readonly id: string }
  readonly 'unknown-node': { readonly id: string }
  readonly 'unknown-atom': { readonly id: string }
  readonly 'unknown-statement': { readonly id: string }
  readonly 'unknown-preset': { readonly id: string }
  /** A node partially grounds itself (only a tail may list itself among its grounds). */
  readonly 'ground-cycle': { readonly node: string }
  /** A priority order ties a node with one it partially grounds or is grounded by (Bevan's Direction). */
  readonly 'priority-direction': { readonly order: string; readonly a: string; readonly b: string }
}

export type StructureProblemCode = keyof StructureProblemParams

export type StructureProblem = {
  readonly [K in StructureProblemCode]: { readonly code: K; readonly params: StructureProblemParams[K]; readonly where?: string }
}[StructureProblemCode]

export function structureProblem<K extends StructureProblemCode>(code: K, params: StructureProblemParams[K], where?: string): StructureProblem {
  return (where === undefined ? { code, params } : { code, params, where }) as StructureProblem
}

export interface StructureProblemWording {
  readonly messages: { readonly [K in StructureProblemCode]: (params: StructureProblemParams[K]) => string }
  readonly join: (where: string, message: string) => string
}

export const STRUCTURE_PROBLEMS_EN: StructureProblemWording = {
  join: (where, message) => `${where}: ${message}`,
  messages: {
    'not-json': (p) => `not JSON: ${p.detail}`,
    'too-large': () => 'the document is too large',
    schema: (p) => p.message.en,
    'wrong-kind': (p) => `this figure draws a ${p.expected} document, not a ${p.got}`,
    'duplicate-id': (p) => `${p.id} is used twice`,
    'unknown-atom': (p) => `no atom ${p.id}`,
    'unknown-statement': (p) => `no statement ${p.id}`,
    'unknown-node': (p) => `no node or individual ${p.id}`,
    'unknown-preset': (p) => `no preset ${p.id}`,
    'ground-cycle': (p) => `${p.node} partially grounds itself; ground is irreflexive (only a tail may list itself)`,
    'priority-direction': (p) => `${p.order} ranks ${p.a} and ${p.b} as equally fundamental, but one partially grounds the other`,
  },
}

export function structureProblemText(p: StructureProblem, wording: StructureProblemWording = STRUCTURE_PROBLEMS_EN): string {
  const message = (wording.messages[p.code] as (params: unknown) => string)(p.params)
  return p.where === undefined ? message : wording.join(p.where, message)
}
