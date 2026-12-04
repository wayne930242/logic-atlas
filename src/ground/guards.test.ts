import { describe, expect, it } from 'vitest'
import * as ground from './index.ts'
import * as cases from './cases/index.ts'
import { GROUND_EN } from './i18n/en.ts'
import { GROUND_ZH } from './i18n/zh.ts'

/** Interface text lives in i18n/ (zh.ts, en.ts). Any other ground source with a CJK character outside a comment is a forgotten string. */
const sources: Record<string, string> = import.meta.glob(['./**/*.ts', './**/*.tsx', '!./**/*.test.ts', '!./**/*.test.tsx', '!./**/i18n/*.ts'], {
  query: '?raw',
  import: 'default',
  eager: true,
})

const CJK = /[　-〿㐀-䶿一-鿿＀-￯]+/g

function withoutComments(code: string): string {
  return code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1')
}

describe('ground interface text', () => {
  it('comes only from the string tables', () => {
    expect(Object.keys(sources).length).toBeGreaterThan(15)
    const stray = Object.entries(sources).flatMap(([path, code]) => (withoutComments(code).match(CJK) ?? []).map((hit) => `${path}: ${hit}`))
    expect(stray).toEqual([])
  })

  it('has the same keys in both languages', () => {
    const keys = (o: object): string[] =>
      Object.entries(o)
        .flatMap(([k, v]) => (typeof v === 'object' && v !== null && !Array.isArray(v) && k !== 'problems' ? [k, ...keys(v).map((x) => `${k}.${x}`)] : [k]))
        .sort()
    expect(keys(GROUND_EN)).toEqual(keys(GROUND_ZH))
    expect(Object.keys(GROUND_EN.problems.messages).sort()).toEqual(Object.keys(GROUND_ZH.problems.messages).sort())
  })
})

describe('logic-atlas/ground/cases', () => {
  it('imports no figure or engine code', () => {
    const code = withoutComments(sources['./cases/index.ts'] ?? '')
    expect([...code.matchAll(/^import (?!type )[^;]*from '([^']+)'/gm)].map((m) => m[1])).toEqual([])
    expect(Object.keys(cases).sort()).toEqual(['getGroundCase', 'groundCaseIds', 'listGroundCases', 'loadIdentityComparisons'])
  })

  it('is not imported by the figures', () => {
    const offenders = Object.entries(sources).filter(([path, code]) => !path.startsWith('./cases/') && /from '\.{1,2}\/(\.\.\/)*cases\//.test(code))
    expect(offenders.map(([p]) => p)).toEqual([])
  })
})

describe('logic-atlas/ground', () => {
  it('exports these names', () => {
    expect(Object.keys(ground).sort()).toMatchInlineSnapshot(`
      [
        "BUILTIN_DEFS",
        "BUILTIN_PROPOSALS",
        "DEFAULT_LOCALE",
        "DiscernibilityPanel",
        "FIXED_PREMISES",
        "GROUND_PROBLEMS_EN",
        "GroundChecker",
        "GroundError",
        "IDENTIFIER_PATTERN",
        "LANGUAGE_NAMES",
        "LocaleProvider",
        "MAX_AUTOMORPHISM_INDIVIDUALS",
        "MAX_FACTS",
        "MAX_GROUND_DOC_CHARS",
        "MAX_SYMBOLS",
        "PLAIN_SYMBOLS",
        "PREMISE_VALUES",
        "PROPOSAL_VERDICTS",
        "ProposalTable",
        "RANGE_NAMES",
        "StructureView",
        "analyzeGround",
        "analyzePair",
        "applySettings",
        "automorphisms",
        "buildGroundGraph",
        "chainRows",
        "chainRules",
        "checkGroundDoc",
        "checkPreset",
        "checkPresets",
        "checkRelation",
        "closedFormula",
        "compileCase",
        "components",
        "defaultPremises",
        "discern",
        "equivalentOf",
        "factKey",
        "freeVariables",
        "groundCaseSchema",
        "groundProblem",
        "groundProblemOf",
        "groundProblemText",
        "groundText",
        "holds",
        "holdsWith",
        "interpretation",
        "logicalGrounds",
        "namesIn",
        "parseGroundJson",
        "parseRaw",
        "partialGrounds",
        "premiseDiff",
        "premiseKeys",
        "premiseValue",
        "premiseValues",
        "premisesFor",
        "presetSchema",
        "printFact",
        "printFormula",
        "printPred",
        "printTerm",
        "proposalVerdict",
        "resolveFormula",
        "runPreset",
        "sameOrbit",
        "selfGrounding",
        "shortestCycle",
        "substitute",
        "successors",
      ]
    `)
  })
})
