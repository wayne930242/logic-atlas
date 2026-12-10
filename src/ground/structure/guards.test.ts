import { describe, expect, it } from 'vitest'
import * as structure from './index.ts'
import * as cases from './cases/index.ts'
import { STRUCTURE_EN } from './i18n/en.ts'
import { STRUCTURE_ZH } from './i18n/zh.ts'

/** Interface text lives in i18n/; the cases entry loads no figure code and no figure loads the cases. */
const sources: Record<string, string> = import.meta.glob(['./**/*.ts', './**/*.tsx', '!./**/*.test.ts', '!./**/*.test.tsx', '!./i18n/*.ts'], { query: '?raw', import: 'default', eager: true })

function withoutComments(code: string): string {
  return code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1')
}

describe('structure interface text', () => {
  it('comes only from the string tables', () => {
    const CJK = /[　-〿㐀-䶿一-鿿＀-￯]+/g
    const stray = Object.entries(sources).flatMap(([path, code]) => (withoutComments(code).match(CJK) ?? []).map((hit) => `${path}: ${hit}`))
    expect(stray).toEqual([])
  })

  it('has the same keys in both languages', () => {
    const keys = (o: object): string[] =>
      Object.entries(o)
        .flatMap(([k, v]) => (typeof v === 'object' && v !== null && !Array.isArray(v) && k !== 'problems' ? [k, ...keys(v).map((x) => `${k}.${x}`)] : [k]))
        .sort()
    expect(keys(STRUCTURE_EN)).toEqual(keys(STRUCTURE_ZH))
    expect(Object.keys(STRUCTURE_EN.problems.messages).sort()).toEqual(Object.keys(STRUCTURE_ZH.problems.messages).sort())
  })
})

describe('logic-atlas/ground/structure/cases', () => {
  it('imports no figure or engine code', () => {
    const code = withoutComments(sources['./cases/index.ts'] ?? '')
    expect([...code.matchAll(/^import (?!type )[^;]*from '([^']+)'/gm)].map((m) => m[1])).toEqual([])
    expect(Object.keys(cases).sort()).toEqual(['getStructureCase', 'listStructureCases', 'structureCaseIds'])
  })

  it('is not imported by the figures, nor do they load logic-atlas/ground', () => {
    const offenders = Object.entries(sources).filter(([path, code]) => !path.startsWith('./cases/') && (/from '\.{1,2}\/(\.\.\/)*cases\//.test(code) || /from '\.\.\/(index|cases\/index)\.ts'/.test(code)))
    expect(offenders.map(([p]) => p)).toEqual([])
    const groundValues = Object.entries(sources).filter(([, code]) => /^import (?!type )[^\n]*from '\.\.\/\.\.\/(engine|data|i18n)\//m.test(code))
    expect(groundValues.map(([p]) => p)).toEqual([])
  })
})

describe('logic-atlas/ground/structure', () => {
  it('exports these names', () => {
    expect(Object.keys(structure).sort()).toMatchInlineSnapshot(`
      [
        "DEFAULT_LOCALE",
        "GroundStructureView",
        "LANGUAGE_NAMES",
        "LocaleProvider",
        "MAX_STRUCTURE_DOC_CHARS",
        "PARTHOOD_VERDICTS",
        "ParthoodView",
        "STRUCTURE_PROBLEMS_EN",
        "TruthmakerView",
        "analyzeGrounding",
        "analyzeParthood",
        "analyzeStructureGrounding",
        "analyzeTruthmaker",
        "checkAntisymmetry",
        "checkRelation",
        "checkStructureDoc",
        "checkStructureExpectations",
        "groundingIssues",
        "groundingSpec",
        "groundingStructureSchema",
        "parseStructureJson",
        "parthoodModel",
        "parthoodModelSchema",
        "parthoodPair",
        "parthoodRelation",
        "partialGroundRelation",
        "structureCaseSchema",
        "structureProblemText",
        "structureText",
        "transitiveClosure",
        "transitiveReduction",
        "truthmakerModelSchema",
      ]
    `)
  })
})
