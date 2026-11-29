import type { Formula, Pred, Term } from './formula.ts'

/**
 * Facts and formulas written out for display, in plain text and in LaTeX, with the letters the case
 * gives its names, properties and relations (`symbol`), so a fact reads [Rab] as the article writes it.
 * A predicate and its arguments run together when every symbol is one letter (Rab), else take
 * brackets (Iron(a)). A definition such as Irr(R) may be shown by its label ([R is irreflexive]).
 */

export interface Printed {
  readonly text: string
  readonly latex: string
}

export interface Symbols {
  /** An individual name's symbol. */
  readonly term: (name: string) => string
  /** A property or relation id's symbol; haecceities `=o` are written λx.(x = o) by the printer. */
  readonly pred: (id: string) => string
  /** A definition's label with its arguments printed, or undefined to write the expansion. */
  readonly defLabel?: (name: string, args: readonly Printed[]) => Printed | undefined
}

/** Symbols that are the ids themselves. */
export const PLAIN_SYMBOLS: Symbols = { term: (n) => n, pred: (id) => id }

const LEVEL: Readonly<Record<Formula['op'], number>> = {
  true: 5,
  false: 5,
  pred: 5,
  eq: 5,
  E: 5,
  not: 5,
  forall: 5,
  exists: 5,
  forall2: 5,
  exists2: 5,
  and: 4,
  or: 3,
  imp: 2,
  iff: 1,
}

const TEXT = { not: '¬', and: ' ∧ ', or: ' ∨ ', imp: ' → ', iff: ' ↔ ', forall: '∀', exists: '∃', eq: ' = ', neq: ' ≠ ', true: '⊤', false: '⊥' }
const LATEX = { not: '\\neg ', and: ' \\land ', or: ' \\lor ', imp: ' \\to ', iff: ' \\leftrightarrow ', forall: '\\forall ', exists: '\\exists ', eq: ' = ', neq: ' \\neq ', true: '\\top', false: '\\bot' }

const SUBSCRIPT = '₀₁₂₃₄₅₆₇₈₉'

/** A symbol in text: trailing digits as subscripts (y1 → y₁). */
function symbolText(s: string): string {
  const m = /^(.*?[^0-9])([0-9]+)$/.exec(s)
  if (m === null) return s
  return `${m[1]}${[...(m[2] as string)].map((d) => SUBSCRIPT[Number(d)]).join('')}`
}

/** A symbol in LaTeX: one letter italic, longer words upright, trailing digits as a subscript. */
function symbolLatex(s: string): string {
  const m = /^(.*?[^0-9])([0-9]+)$/.exec(s)
  const base = m === null ? s : (m[1] as string)
  const digits = m === null ? '' : `_{${m[2]}}`
  const escaped = base.replace(/([#$%&_{}])/g, '\\$1')
  const body = /^[A-Za-z]$/.test(base) ? base : /^[A-Za-z][A-Za-z']*$/.test(base) ? `\\mathrm{${escaped}}` : `\\text{${escaped}}`
  return `${body}${digits}`
}

class Printer {
  private readonly symbols: Symbols
  constructor(symbols: Symbols) {
    this.symbols = symbols
  }

  private termSym(t: Term): string {
    return t.kind === 'var' ? t.name : this.symbols.term(t.name)
  }

  private predSym(p: Pred): string {
    if (p.kind === 'var') return p.name
    return p.id.startsWith('=') ? '' : this.symbols.pred(p.id)
  }

  /** The definition label `f` is shown by, if any. */
  private labelOf(f: Formula): Printed | undefined {
    if (f.def === undefined || this.symbols.defLabel === undefined) return undefined
    const args = f.def.args.map((a): Printed => {
      const s = 'sort' in a || a.kind === 'prop' || a.kind === 'rel' ? this.predSym(a as Pred) : this.termSym(a as Term)
      return { text: symbolText(s), latex: symbolLatex(s) }
    })
    return this.symbols.defLabel(f.def.name, args)
  }

  formula(f: Formula): Printed {
    const label = this.labelOf(f)
    if (label !== undefined) return label
    switch (f.op) {
      case 'true':
      case 'false':
        return { text: TEXT[f.op], latex: LATEX[f.op] }
      case 'pred':
        return this.atom(f.pred, f.args)
      case 'eq':
        return this.eq(f.left, f.right, false)
      case 'E': {
        const a = this.termSym(f.arg)
        return a.length === 1 ? { text: `E${a}`, latex: `E${symbolLatex(a)}` } : { text: `E(${symbolText(a)})`, latex: `E(${symbolLatex(a)})` }
      }
      case 'not': {
        if (f.arg.op === 'eq' && this.labelOf(f.arg) === undefined) return this.eq(f.arg.left, f.arg.right, true)
        const inner = this.child(f.arg, 5, false)
        return { text: `${TEXT.not}${inner.text}`, latex: `${LATEX.not}${inner.latex}` }
      }
      case 'and':
      case 'or':
      case 'imp':
      case 'iff': {
        const level = LEVEL[f.op]
        const assocLeft = f.op === 'and' || f.op === 'or'
        const l = this.child(f.left, level, !assocLeft)
        const r = this.child(f.right, level, assocLeft || f.op === 'imp' || f.op === 'iff')
        return { text: `${l.text}${TEXT[f.op]}${r.text}`, latex: `${l.latex}${LATEX[f.op]}${r.latex}` }
      }
      case 'forall':
      case 'exists': {
        const q = f.op
        const v = symbolText(f.variable)
        const vl = symbolLatex(f.variable)
        const body = this.quantBody(f.body)
        if (f.restrict !== undefined) {
          const r = this.formula(f.restrict)
          return { text: `(${TEXT[q]}${v} : ${r.text})${body.text}`, latex: `(${LATEX[q]}${vl}{:}\\,${r.latex})${body.latex}` }
        }
        return { text: `${TEXT[q]}${v}${body.text}`, latex: `${LATEX[q]}${vl}${body.latex}` }
      }
      case 'forall2':
      case 'exists2': {
        const q = f.op === 'forall2' ? 'forall' : 'exists'
        const body = this.quantBody(f.body)
        return { text: `${TEXT[q]}${symbolText(f.variable)}${body.text}`, latex: `${LATEX[q]}${symbolLatex(f.variable)}${body.latex}` }
      }
    }
  }

  /** A quantifier's scope: another quantifier or an atom runs on, anything else takes brackets. */
  private quantBody(body: Formula): Printed {
    const inner = this.formula(body)
    const labelled = this.labelOf(body) !== undefined
    const bare = labelled || (LEVEL[body.op] === 5 && body.op !== 'eq' && !(body.op === 'not' && body.arg.op === 'eq'))
    if (bare) return !labelled && (body.op === 'forall' || body.op === 'exists' || body.op === 'forall2' || body.op === 'exists2' || body.op === 'not') ? inner : { text: ` ${inner.text}`, latex: `\\,${inner.latex}` }
    return { text: `(${inner.text})`, latex: `\\,(${inner.latex})` }
  }

  private child(f: Formula, parent: number, bracketSame: boolean): Printed {
    const inner = this.formula(f)
    const labelled = this.labelOf(f) !== undefined
    const level = labelled ? 5 : LEVEL[f.op]
    const eqLike = !labelled && (f.op === 'eq' || (f.op === 'not' && f.arg.op === 'eq'))
    // An identity under ¬ keeps its brackets: ¬(a = b) is written a ≠ b only at the top of a negation.
    const need = level < parent || (level === parent && bracketSame && level < 5) || (eqLike && parent === 5)
    return need ? { text: `(${inner.text})`, latex: `(${inner.latex})` } : inner
  }

  private eq(left: Term, right: Term, negated: boolean): Printed {
    const a = this.termSym(left)
    const b = this.termSym(right)
    const op = negated ? 'neq' : 'eq'
    return { text: `${symbolText(a)}${TEXT[op]}${symbolText(b)}`, latex: `${symbolLatex(a)}${LATEX[op]}${symbolLatex(b)}` }
  }

  private atom(pred: Pred, args: readonly Term[]): Printed {
    const syms = args.map((t) => this.termSym(t))
    if (pred.kind === 'prop' && pred.id.startsWith('=')) {
      const o = this.symbols.term(pred.id.slice(1))
      const lam = { text: `λx.(x = ${symbolText(o)})`, latex: `\\lambda x.(x = ${symbolLatex(o)})` }
      return { text: `[${lam.text}]${syms.map(symbolText).join('')}`, latex: `[${lam.latex}]${syms.map(symbolLatex).join('')}` }
    }
    const p = this.predSym(pred)
    if (p.length === 1 && syms.every((s) => s.length === 1)) return { text: `${p}${syms.join('')}`, latex: `${p}${syms.join('')}` }
    return { text: `${symbolText(p)}(${syms.map(symbolText).join(', ')})`, latex: `${symbolLatex(p)}(${syms.map(symbolLatex).join(', ')})` }
  }
}

/** A formula without the fact brackets. */
export function printFormula(f: Formula, symbols: Symbols = PLAIN_SYMBOLS): Printed {
  return new Printer(symbols).formula(f)
}

/** A fact: the formula in square brackets, [Rab]. */
export function printFact(f: Formula, symbols: Symbols = PLAIN_SYMBOLS): Printed {
  const p = printFormula(f, symbols)
  return { text: `[${p.text}]`, latex: `[${p.latex}]` }
}

/** A predicate by itself (a witness relation or property): its symbol, or λx.(x = a) for a haecceity. */
export function printPred(id: string, symbols: Symbols = PLAIN_SYMBOLS): Printed {
  if (id.startsWith('=')) {
    const o = symbols.term(id.slice(1))
    return { text: `λx.(x = ${symbolText(o)})`, latex: `\\lambda x.(x = ${symbolLatex(o)})` }
  }
  const s = symbols.pred(id)
  return { text: symbolText(s), latex: symbolLatex(s) }
}

/** An individual name by its symbol. */
export function printTerm(name: string, symbols: Symbols = PLAIN_SYMBOLS): Printed {
  const s = symbols.term(name)
  return { text: symbolText(s), latex: symbolLatex(s) }
}
