import { useMemo } from 'react'
import type { GroundProblem } from '../engine/errors.ts'
import { groundProblem } from '../engine/errors.ts'
import type { Printed, Symbols } from '../engine/print.ts'
import { printPred } from '../engine/print.ts'
import type { GroundCase } from '../data/case.ts'
import { groundText, parseGroundJson } from '../data/load.ts'
import type { GroundPreset } from '../data/schema.ts'
import { presetSchema } from '../data/schema.ts'
import type { GroundMessages } from '../i18n/messages.ts'
import type { GroundDocInput, GroundPresetsProp } from './parts.tsx'

/** Loading a figure's case and presets, and the case's names, symbols and labels in the interface language. */

export type LoadedCase = { readonly ok: true; readonly c: GroundCase } | { readonly ok: false; readonly errors: readonly GroundProblem[] }

/** The case checked and compiled once per value. */
export function useGroundCase(doc: GroundDocInput): LoadedCase {
  return useMemo(() => {
    const r = parseGroundJson(doc)
    return r.ok ? { ok: true, c: r.compiled } : { ok: false, errors: r.errors }
  }, [doc])
}

/** The presets a figure shows, or the problem with the prop. */
export function resolvePresets(c: GroundCase, prop: GroundPresetsProp | undefined, kinds: readonly GroundPreset['query']['kind'][]): { readonly presets: readonly GroundPreset[]; readonly errors: readonly GroundProblem[] } {
  const own = c.doc.presets.filter((p) => kinds.includes(p.query.kind))
  if (prop === undefined || prop === true) return { presets: own, errors: [] }
  if (prop === false) return { presets: [], errors: [] }
  const errors: GroundProblem[] = []
  const presets: GroundPreset[] = []
  prop.forEach((item, k) => {
    if (typeof item === 'string') {
      const p = c.doc.presets.find((q) => q.id === item)
      if (p === undefined) errors.push(groundProblem('unknown-preset', { id: item }, `presets.${k}`))
      else presets.push(p)
      return
    }
    const parsed = presetSchema.safeParse(item)
    if (parsed.success) presets.push(parsed.data)
    else errors.push(groundProblem('schema', { message: { 'zh-TW': parsed.error.issues[0]?.message ?? '', en: parsed.error.issues[0]?.message ?? '' } }, `presets.${k}`))
  })
  return { presets, errors }
}

/** How the case writes its names, properties, relations and definitions, in `t`'s language. */
export function caseSymbols(c: GroundCase, t: GroundMessages): Symbols {
  const s = c.doc.structure
  const term = new Map<string, string>(s.individuals.map((o) => [o.id, o.symbol ?? o.id]))
  const pred = new Map<string, string>([...s.properties, ...s.relations].map((p) => [p.id, p.symbol ?? p.id]))
  return {
    term: (name) => term.get(name) ?? name,
    pred: (id) => pred.get(id) ?? id,
    defLabel: (name, args) => {
      const own = groundText(c.defLabels[name], t.locale)
      if (own !== undefined) return fillLabel(own, c.vocab.defs.get(name)?.params ?? [], args)
      return t.defLabels[name]?.(args)
    },
  }
}

/** A label template `{R} is irreflexive` with its parameters printed: text pieces in LaTeX go in `\text{}`. */
export function fillLabel(template: string, params: readonly string[], args: readonly Printed[]): Printed {
  const parts = template.split(/\{([A-Za-z_][A-Za-z0-9_]*)\}/)
  let text = ''
  let latex = ''
  parts.forEach((part, k) => {
    if (k % 2 === 0) {
      text += part
      if (part !== '') latex += `\\text{${part.replace(/([\\{}])/g, '\\$1')}}`
      return
    }
    const arg = args[params.indexOf(part)]
    text += arg?.text ?? part
    latex += arg?.latex ?? part
  })
  return { text, latex }
}

/** A name, property or relation's display label in `t`'s language (else its symbol). */
export function labelOf(c: GroundCase, id: string, t: GroundMessages): string {
  const s = c.doc.structure
  const found = [...s.individuals, ...s.properties, ...s.relations].find((x) => x.id === id)
  if (found !== undefined) return groundText(found.label, t.locale) ?? found.symbol ?? id
  if (id.startsWith('=')) return printPred(id, caseSymbols(c, t)).text
  return id
}

/** The label of premise `key`: its name in the table, a definition's, or a claim's label. */
export function premiseLabel(c: GroundCase, key: string, t: GroundMessages): string {
  if (key.startsWith('def:')) return t.defPremise(key.slice(4))
  if (key.startsWith('claim:')) return claimLabel(c, key.slice(6), t)
  return t.premiseNames[key] ?? key
}

/** A claim's label: its own, or its proposal and clause. */
export function claimLabel(c: GroundCase, id: string, t: GroundMessages): string {
  const claim = c.claims.find((x) => x.id === id)
  if (claim === undefined) return id
  const own = groundText(claim.label, t.locale)
  if (own !== undefined) return own
  if (claim.proposal !== undefined) return t.clauseClaim(proposalLabel(c, claim.proposal.id, t), claim.proposal.clause)
  return id
}

export function proposalLabel(c: GroundCase, id: string, t: GroundMessages): string {
  const p = c.proposals.find((x) => x.id === id)
  return groundText(p?.label, t.locale) ?? t.proposalNames[id] ?? id
}

