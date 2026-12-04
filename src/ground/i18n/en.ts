import type { Locale } from '../../engine/types.ts'
import { GROUND_PROBLEMS_EN } from '../engine/errors.ts'
import type { Printed } from '../engine/print.ts'
import type { ProposalVerdict } from '../engine/proposals.ts'
import type { GroundMessages } from './zh.ts'

/** The ground figures' interface text in English. */

const VERDICT: Readonly<Record<ProposalVerdict, string>> = {
  explained: 'explained',
  'no-ground': 'no ground found',
  'offers-no-ground': 'offers no ground',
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
  selectIndividual: (name: string) => `Select ${name}`,
  relationLabel: (symbol: string, label: string) => (label === symbol ? symbol : `${symbol}: ${label}`),
  relationLegend: 'Relations',
  nonQualitative: 'non-qualitative',
  pairHeading: (a: string, b: string) => `${a} and ${b}`,
  oneObject: 'one object',
  twoObjects: 'two objects',
  noClause: 'no clause',
  sameIndividual: 'The two names refer to one individual',
  distinctIndividuals: 'The two names refer to different individuals',
  details: 'Calculation details',
  download: 'Download image',
  modes: { structure: 'Structure', discern: 'Discernibility', proposals: 'Proposal comparison', checker: 'Grounding' },
  reflexive: 'reflexive',
  irreflexive: 'irreflexive',
  neither: 'neither',
  grounds: 'Grounds',
  identicalTo: (name: string) => `identical to ${name}`,
  assumesName: 'You must already know which individual the name picks out.',
  relationQ: 'Can a relation distinguish them?',
  groundsQ: 'Is there a full ground for this fact?',
  propertyQ: 'Can a qualitative property tell these individuals apart?',
  proposalQ: (name: string, same: boolean) => `Can the ${name} explain ${same ? 'this individual’s self-identity' : 'why these individuals differ'}?`,
  alike: 'No: they share every qualitative property',
  apart: 'Yes: only one has the property',
  missing: 'There is no qualitative difference to explain their distinctness.',
  counted: 'They share every property counted by the identity condition.',
  distinctTest: 'The proposal needs a property that belongs to one but not the other.',
  identityTest: 'Meeting this condition does not by itself entail identity.',
  relationYes: (r: string) => `Yes: the relation “${r}” tells them apart`,
  relationNo: 'No: this relation does not distinguish them',
  distanceWhy: 'They bear this relation to one another, but at least one does not bear it to itself.',
  circularIdentity: (n: string) => `No: “identical to ${n}” assumes the answer`,
  cycleQ: 'Does the explanation rely on the fact it set out to explain?',
  cycleYes: 'Yes: the explanation comes full circle',
  cycleNo: 'No: this derivation does not come full circle',
  circleMeaning: 'If nothing partially grounds itself, at least one premise must go.',
  separateMeaning: 'Blocking the circle does not justify the new premise.',
  existGrounds: 'Yes: their respective existences suffice on this proposal',
  existMeaning: 'The grounds are their existences, not the fact that those existences differ.',
  presetSet: 'Set by this step',
  noFullGround: 'No full ground',
  answered: (label: string, value: string) => `${label}: ${value}`,
  propertiesHeading: 'Properties',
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
  noIrreflexiveWitness: 'No relation links them that nothing can bear to itself.',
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
        return same ? 'Yes: the proposal accounts for identity' : 'Yes: the proposal accounts for distinctness'
      case 'offers-no-ground':
        return 'This position declines to give an explanatory criterion.'
      case 'no-ground':
        if (necessitationOff) return 'No: identity no longer follows, but the difference remains unexplained'
        return same ? 'No: it gives no reason for identity' : 'No: it gives no reason for distinctness'
      case 'necessitation-conflict':
        return 'It says they are one, although the case stipulates two'
      case 'trivial':
        return 'it obtains only through non-qualitative properties or haecceities'
      case 'same-ground':
        return 'identity and distinctness have the same full ground'
    }
  },
  scopeNote: 'Only the properties and relations in this case are counted.',
  premisesHeading: 'Premises',
  premiseNames: {
    conjunction: 'Conjuncts ground a conjunction',
    disjunction: 'True disjuncts ground a disjunction',
    existential: 'Instances ground an existential',
    universal: 'Range of universals',
    equivalents: 'Equivalents share grounds',
    transitivity: 'Partial ground is transitive',
    necessitation: 'Full grounds guarantee the conclusion',
    existence: 'Reading of existence',
    scope: 'Properties counted',
  },
  defNoun: (name: string) => (name === 'Irr' ? 'irreflexivity' : name === 'Refl' ? 'reflexivity' : name),
  defPremise: (name: string) => (name === 'Irr' ? 'Definition of irreflexivity' : name === 'Refl' ? 'Definition of reflexivity' : `Definition of ${name}`),
  premiseValues: {
    on: 'on',
    off: 'off',
    unrestricted: 'unrestricted',
    restricted: 'restricted',
    quantified: 'something is identical to it',
    predicate: 'a property of the individual',
    qualitative: 'qualitative',
    nonhaecceitistic: 'with non-qualitative',
    all: 'with haecceities',
    conditional: 'related individuals must differ',
    negation: 'nothing relates to itself',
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
  presetMismatch: 'The result differs from this step’s prediction.',
  tableCaption: 'Verdicts of the proposals',
  caseColumn: 'Case',
  expand: (row: string, proposal: string) => `Show the details of ${row} under the ${proposal}`,
}
