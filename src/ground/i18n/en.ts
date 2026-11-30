import type { Locale } from '../../engine/types.ts'
import { GROUND_PROBLEMS_EN } from '../engine/errors.ts'
import type { Printed } from '../engine/print.ts'
import type { ProposalVerdict } from '../engine/proposals.ts'
import type { GroundMessages } from './zh.ts'

/** The ground figures' interface text in English. */

const list = (xs: readonly string[]): string => xs.join(', ')

const VERDICT: Readonly<Record<ProposalVerdict, string>> = {
  explained: 'explained',
  'no-ground': 'no ground',
  'necessitation-conflict': 'conflicts with the case',
  trivial: 'trivial',
  'same-ground': 'same ground',
}

const tex = (text: string): Printed => ({ text, latex: `\\text{${text}}` })

export const GROUND_EN: GroundMessages = {
  locale: 'en' as Locale,
  problems: GROUND_PROBLEMS_EN,
  docInvalid: 'This case cannot be drawn:',
  yes: 'yes',
  no: 'no',
  structure: (n: number) => `Case structure, ${n} individuals`,
  individual: (name: string, props: readonly string[]) => (props.length === 0 ? name : `${name}: ${list(props)}`),
  selectIndividual: (name: string) => `Select ${name}`,
  relationLabel: (symbol: string, label: string) => (label === symbol ? symbol : `${symbol}: ${label}`),
  relationLegend: 'Relations',
  nonQualitative: 'non-qualitative',
  holdsFacts: 'Holds:',
  pairHeading: (a: string, b: string) => `${a} and ${b}`,
  sameIndividual: 'The two names refer to one individual',
  distinctIndividuals: 'The two names refer to different individuals',
  details: 'Calculation details',
  download: 'Download image',
  modes: { structure: 'Structure', discern: 'Discernibility', proposals: 'Proposal comparison', checker: 'Grounding' },
  shared: 'shared',
  differs: 'distinctive',
  reflexive: 'reflexive',
  irreflexive: 'irreflexive',
  neither: 'neither',
  moreSteps: (n: number) => `${n} more steps`,
  grounds: 'Grounds',
  selfCycle: 'partially grounds itself',
  fullGround: (grounds: string, target: string) => `${grounds} fully grounds ${target}`,
  noFullGround: 'No full ground',
  answered: (label: string, value: string) => `${label}: ${value}`,
  propertiesHeading: 'Properties',
  propertyColumn: 'Property',
  kindColumn: 'Kind',
  qualitative: 'qualitative',
  haecceity: 'haecceity',
  sharesAll: 'They share every qualitative property',
  sharesNotAll: 'A qualitative property belongs to one of them only',
  discernHeading: 'Discernibility',
  discernKinds: {
    property: 'Discernible by a property',
    absolute: 'Absolutely discernible',
    relative: 'Relatively discernible',
    weak: 'Weakly discernible',
  },
  witnessProperty: (p: string, who: string) => `only ${who} is “${p}”`,
  witnessProfile: (r: string, out: boolean, p: string | undefined, who: string) =>
    `only ${who} ${out ? 'bears' : 'is borne'} “${r}” ${out ? 'to' : 'by'} ${p === undefined ? 'something' : `something “${p}”`}`,
  witnessStructure: (depth: number) => `only by the whole structure (profile round ${depth})`,
  witnessRelation: (r: string) => `by “${r}”`,
  relationsHeading: 'Relations between them',
  relationColumn: 'Relation',
  woerner: 'Wörner’s four facts',
  irreflexiveCheck: 'Irreflexive on the domain',
  reflexiveCheck: 'Reflexive on the domain',
  checkHolds: 'holds',
  checkFails: (who: string) => `fails: ${who} bears it to itself`,
  checkFailsReflexive: (who: string) => `fails: ${who} does not bear it to itself`,
  irreflexiveWitness: (r: string) => `Irreflexive witness: ${r}`,
  noIrreflexiveWitness: 'No irreflexive relation holds between them',
  proposalsHeading: 'Verdicts of the proposals',
  proposalColumn: 'Proposal',
  verdictColumn: 'Verdict',
  identityClause: 'Identity clause',
  distinctnessClause: 'Distinctness clause',
  clauseHolds: 'ground obtains',
  clauseFails: 'ground does not obtain',
  proposalNames: { property: 'property proposal', weak: 'weak-discernibility proposal', existence: 'existence proposal' },
  verdict: VERDICT,
  verdictReason: (v: ProposalVerdict, same: boolean, necessitationOff: boolean): string => {
    switch (v) {
      case 'explained':
        return same ? 'the identity clause’s ground obtains' : 'the distinctness clause’s ground obtains'
      case 'no-ground':
        if (necessitationOff) return 'identity no longer follows, but there is still no ground for distinctness'
        return same ? 'the identity clause’s ground does not obtain' : 'the distinctness clause’s ground does not obtain'
      case 'necessitation-conflict':
        return 'the identity clause’s ground obtains; by grounding necessitation they would be identical, against the case'
      case 'trivial':
        return 'it obtains only through non-qualitative properties or haecceities'
      case 'same-ground':
        return 'identity and distinctness have the same full ground'
    }
  },
  scopeNote: '“All properties” and “all relations” cover only the properties and relations this case lists.',
  premisesHeading: 'Premises',
  premiseNames: {
    conjunction: 'Conjuncts ground a conjunction',
    disjunction: 'True disjuncts ground a disjunction',
    existential: 'Instances ground an existential',
    universal: 'Range of universals',
    equivalents: 'Equivalents share grounds',
    transitivity: 'Partial ground is transitive',
    necessitation: 'Grounding necessitation',
    existence: 'Reading of existence',
    scope: 'Range of properties',
  },
  defNoun: (name: string) => (name === 'Irr' ? 'irreflexivity' : name === 'Refl' ? 'reflexivity' : name),
  defPremise: (name: string) => (name === 'Irr' ? 'Definition of irreflexivity' : name === 'Refl' ? 'Definition of reflexivity' : `Definition of ${name}`),
  claimPremise: (label: string) => label,
  premiseValues: {
    on: 'on',
    off: 'off',
    unrestricted: 'unrestricted',
    restricted: 'restricted',
    quantified: '∃y(y=a)',
    predicate: 'Ea',
    qualitative: 'qualitative',
    nonhaecceitistic: 'with non-qualitative',
    all: 'with haecceities',
    conditional: '∀x∀y(Rxy→x≠y)',
    negation: '∀x¬Rxx',
  },
  defLabels: {
    Irr: (args: readonly Printed[]): Printed => {
      const r = args[0] ?? tex('R')
      return { text: `${r.text} is irreflexive`, latex: `${r.latex}\\text{ is irreflexive}` }
    },
    Refl: (args: readonly Printed[]): Printed => {
      const r = args[0] ?? tex('R')
      return { text: `${r.text} is reflexive`, latex: `${r.latex}\\text{ is reflexive}` }
    },
  },
  targetHeading: 'Target',
  selfGrounds: 'partially grounds itself, against the irreflexivity of ground',
  otherSelfGrounds: (fact: string) => `The target does not ground itself, but ${fact} partially grounds itself, against the irreflexivity of ground`,
  noSelfGround: 'No fact partially grounds itself',
  chainHeading: 'Chain',
  rules: {
    conjunction: 'conjuncts ground a conjunction',
    disjunction: 'a true disjunct grounds a disjunction',
    existential: 'an instance grounds an existential fact',
    universal: 'instances partially ground a universal fact',
    equivalents: 'equivalents have the same grounds',
    transitivity: 'transitivity',
  },
  mergedSteps: (n: number) => ` (${n} steps merged)`,
  claimRule: (label: string) => label,
  clauseClaim: (proposal: string, clause: 'identity' | 'distinctness') => `${proposal} (${clause})`,
  directGrounds: 'Direct grounds of',
  zeroGround: 'the empty set',
  partialHeading: (n: number) => `Partial grounds of the target (${n})`,
  noPartial: 'The target has no ground',
  claimFailure: (claim: string, fact: string) => `“${claim}”: ${fact} is true, but the claim’s ground does not obtain`,
  variantsAgree: (noun: string) => `The definitions of ${noun} agree on this structure`,
  variantsDiffer: (noun: string) => `The definitions of ${noun} differ on this structure`,
  showGrounds: (fact: string) => `Show the grounds of ${fact}`,
  presetsHeading: 'Presets',
  presetCheck: (test: string, expected: boolean, actual: boolean) => `Check “${test}”: expected ${expected ? 'yes' : 'no'}, got ${actual ? 'yes' : 'no'}`,
  presetMatches: 'match',
  presetDiffers: 'mismatch',
  presetResult: (test: string, ok: boolean) => `Check “${test}”: ${ok ? 'the result matches the expectation' : 'the result does not match the expectation'}`,
  finiteNote: 'Computed under the current premises on this finite structure.',
  tableCaption: 'Verdicts of the proposals',
  caseColumn: 'Case',
  expand: (row: string, proposal: string) => `Show the details of ${row} under the ${proposal}`,
}
