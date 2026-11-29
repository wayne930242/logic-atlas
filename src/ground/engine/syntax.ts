import { groundFail } from './errors.ts'

/**
 * The authoring syntax of the ground figures, ASCII and Unicode alike: atoms `Iron(castor)`,
 * `d2(castor, pollux)`, `E(a)`; identity `a = b`, `a != b`, `a ≠ b`; `~` `¬`, `&` `∧`, `|` `∨`,
 * `->` `→`, `<->` `↔`; `forall x φ` `∀x φ`, `exists x φ` `∃x φ`; restricted `(forall x : ψ) φ`;
 * second-order `forall X in Prop φ` over `Qual`, `Prop` or `Rel`; `true`, `false`.
 *
 * A quantifier binds as tightly as ¬: its scope is the one formula after it, so
 * `exists X in Qual (X(x) & ~X(y)) | exists X in Qual (~X(x) & X(y))` is a disjunction of two
 * quantified formulas. Then ∧, ∨, → (to the right) and ↔ (to the right), loosest last.
 *
 * The parser builds a raw tree of names. What a name means (an individual, a property, a relation, a
 * definition, a bound variable) is settled against a case by `resolve`.
 */

/** The second-order ranges: qualitative properties, the properties the `scope` premise admits, all relations. */
export type RangeName = 'Qual' | 'Prop' | 'Rel'

export const RANGE_NAMES: readonly RangeName[] = ['Qual', 'Prop', 'Rel']

export type RawBinary = 'and' | 'or' | 'imp' | 'iff'

export type RawFormula =
  | { readonly op: 'true' }
  | { readonly op: 'false' }
  /** `name(args)`: a property, a relation, `E`, a definition, or a second-order variable applied. */
  | { readonly op: 'app'; readonly name: string; readonly args: readonly string[] }
  | { readonly op: 'eq'; readonly left: string; readonly right: string }
  | { readonly op: 'not'; readonly arg: RawFormula }
  | { readonly op: RawBinary; readonly left: RawFormula; readonly right: RawFormula }
  | { readonly op: 'forall' | 'exists'; readonly variable: string; readonly restrict?: RawFormula; readonly body: RawFormula }
  | { readonly op: 'forall2' | 'exists2'; readonly variable: string; readonly range: RangeName; readonly body: RawFormula }

/** Identifiers: a letter or underscore, then letters, digits or underscores. */
export const IDENTIFIER_PATTERN = /^[A-Za-z_][A-Za-z0-9_]*$/

/** Words with a fixed meaning in formulas. */
export const RESERVED_WORDS: ReadonlySet<string> = new Set(['forall', 'exists', 'in', 'true', 'false', 'E', ...RANGE_NAMES])

type TokenKind = 'id' | 'forall' | 'exists' | 'in' | 'true' | 'false' | 'not' | RawBinary | 'eq' | 'neq' | '(' | ')' | ',' | ':'

interface Token {
  readonly kind: TokenKind
  readonly text: string
  readonly position: number
}

/** Symbols longest first, so `<->` wins over `->`. */
const SYMBOLS: readonly (readonly [string, TokenKind])[] = [
  ['<->', 'iff'],
  ['->', 'imp'],
  ['!=', 'neq'],
  ['~', 'not'],
  ['¬', 'not'],
  ['&', 'and'],
  ['∧', 'and'],
  ['|', 'or'],
  ['∨', 'or'],
  ['→', 'imp'],
  ['↔', 'iff'],
  ['≠', 'neq'],
  ['=', 'eq'],
  ['∀', 'forall'],
  ['∃', 'exists'],
  ['(', '('],
  [')', ')'],
  [',', ','],
  [':', ':'],
]

const WORDS: Readonly<Record<string, TokenKind>> = { forall: 'forall', exists: 'exists', in: 'in', true: 'true', false: 'false' }

function tokenize(source: string): Token[] {
  const tokens: Token[] = []
  let i = 0
  outer: while (i < source.length) {
    const ch = source[i] as string
    if (/\s/.test(ch)) {
      i += 1
      continue
    }
    const word = /^[A-Za-z_][A-Za-z0-9_]*/.exec(source.slice(i))
    if (word !== null) {
      const text = word[0]
      tokens.push({ kind: WORDS[text] ?? 'id', text, position: i })
      i += text.length
      continue
    }
    for (const [symbol, kind] of SYMBOLS) {
      if (source.startsWith(symbol, i)) {
        tokens.push({ kind, text: symbol, position: i })
        i += symbol.length
        continue outer
      }
    }
    groundFail('parse-unexpected-character', { source, position: i, character: ch })
  }
  return tokens
}

const BINARY_LEVEL: Readonly<Record<RawBinary, number>> = { and: 4, or: 3, imp: 2, iff: 1 }

class Parser {
  private i = 0
  private readonly source: string
  private readonly tokens: readonly Token[]
  constructor(source: string, tokens: readonly Token[]) {
    this.source = source
    this.tokens = tokens
  }

  parse(): RawFormula {
    const f = this.binary(1)
    const extra = this.tokens[this.i]
    if (extra !== undefined) groundFail('parse-unexpected-token', { source: this.source, position: extra.position, token: extra.text })
    return f
  }

  private peek(offset = 0): Token | undefined {
    return this.tokens[this.i + offset]
  }

  private expect(kind: TokenKind, expected: string): Token {
    const t = this.peek()
    if (t === undefined) groundFail('parse-unexpected-end', { source: this.source, position: this.source.length })
    if (t.kind !== kind) groundFail('parse-expected', { source: this.source, position: t.position, expected })
    this.i += 1
    return t
  }

  private identifier(expected = 'a name'): string {
    return this.expect('id', expected).text
  }

  /** Precedence climbing; → and ↔ group to the right, ∧ and ∨ to the left. */
  private binary(min: number): RawFormula {
    let left = this.unary()
    for (;;) {
      const t = this.peek()
      if (t === undefined || !(t.kind in BINARY_LEVEL)) return left
      const op = t.kind as RawBinary
      const level = BINARY_LEVEL[op]
      if (level < min) return left
      this.i += 1
      const right = this.binary(op === 'imp' || op === 'iff' ? level : level + 1)
      left = { op, left, right }
    }
  }

  private unary(): RawFormula {
    const t = this.peek()
    if (t === undefined) groundFail('parse-unexpected-end', { source: this.source, position: this.source.length })
    if (t.kind === 'not') {
      this.i += 1
      return { op: 'not', arg: this.unary() }
    }
    if (t.kind === 'forall' || t.kind === 'exists') {
      this.i += 1
      return this.quantifier(t.kind)
    }
    if (t.kind === '(') {
      const q = this.peek(1)
      const v = this.peek(2)
      if ((q?.kind === 'forall' || q?.kind === 'exists') && v?.kind === 'id' && this.peek(3)?.kind === ':') {
        this.i += 4
        const restrict = this.binary(1)
        this.expect(')', ')')
        return { op: q.kind, variable: v.text, restrict, body: this.unary() }
      }
      this.i += 1
      const inner = this.binary(1)
      this.expect(')', ')')
      return inner
    }
    if (t.kind === 'true' || t.kind === 'false') {
      this.i += 1
      return { op: t.kind }
    }
    if (t.kind === 'id') return this.atomic()
    groundFail('parse-unexpected-token', { source: this.source, position: t.position, token: t.text })
  }

  private quantifier(kind: 'forall' | 'exists'): RawFormula {
    const variable = this.identifier('a variable')
    if (this.peek()?.kind === 'in') {
      this.i += 1
      const range = this.identifier('Qual, Prop or Rel')
      if (!(RANGE_NAMES as readonly string[]).includes(range)) {
        groundFail('parse-expected', { source: this.source, position: (this.tokens[this.i - 1] as Token).position, expected: 'Qual, Prop or Rel' })
      }
      return { op: kind === 'forall' ? 'forall2' : 'exists2', variable, range: range as RangeName, body: this.unary() }
    }
    return { op: kind, variable, body: this.unary() }
  }

  private atomic(): RawFormula {
    const name = this.identifier()
    const t = this.peek()
    if (t?.kind === '(') {
      this.i += 1
      const args = [this.identifier('an argument')]
      while (this.peek()?.kind === ',') {
        this.i += 1
        args.push(this.identifier('an argument'))
      }
      this.expect(')', ')')
      return { op: 'app', name, args }
    }
    if (t?.kind === 'eq' || t?.kind === 'neq') {
      this.i += 1
      const right = this.identifier('a name')
      const eq: RawFormula = { op: 'eq', left: name, right }
      return t.kind === 'eq' ? eq : { op: 'not', arg: eq }
    }
    if (t === undefined) groundFail('parse-unexpected-end', { source: this.source, position: this.source.length })
    groundFail('parse-expected', { source: this.source, position: t.position, expected: '( or =' })
  }
}

/** Parse the authoring syntax into a raw tree; throws a `GroundError` with the position on bad input. */
export function parseRaw(source: string): RawFormula {
  return new Parser(source, tokenize(source)).parse()
}
