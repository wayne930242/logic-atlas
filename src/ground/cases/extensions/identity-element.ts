import type { GroundCaseInput } from '../../data/schema.ts'
import text from './identity-text.json'

/** Shumener, Identity (2022), §4, and “Identity” (2020), in The Routledge Handbook of Metaphysical Grounding. */
const sources = [{ cite: 'shumener2022identity', pages: '§4, 42–49' }, { cite: 'shumener2020identity', pages: '§IV, The Zero-Ground Proposal' }]
const empty = { full: [] }
const proposals = [
  { id: 'parthood', label: text.parthood, identity: { full: ['P(x,y) & P(y,x)'] }, distinctness: { full: ['~P(x,y) | ~P(y,x)'] } },
  { id: 'zeroIdentity', label: text.zeroIdentity, identity: empty, distinctness: null },
  { id: 'zeroExtended', label: text.zeroExtended, identity: empty, distinctness: empty },
  { id: 'refusal', label: text.refusal, identity: null, distinctness: null },
] satisfies GroundCaseInput['proposals']

const bosons: GroundCaseInput = {
  kind: 'ground-case', id: 'symmetric-bosons', title: text.bosons, description: text.bosonAssumption,
  structure: {
    individuals: [{ id: 'a' }, { id: 'b' }],
    properties: [{ id: 'Boson', label: text.boson, qualitative: true, holds: ['a', 'b'] }],
  },
}
const bundle: GroundCaseInput = {
  kind: 'ground-case', id: 'multilocated-bundle', title: text.bundle, description: text.bundleQuestion,
  structure: {
    individuals: [{ id: 'bundle' }], names: { castor: 'bundle', pollux: 'bundle' },
    properties: [
      { id: 'AtFirst', qualitative: false, label: text.here, holds: ['bundle'] },
      { id: 'AtSecond', qualitative: false, label: text.there, holds: ['bundle'] },
    ],
  },
}

/** Add the article's premises on copies: the original article presets keep their own relation vocabulary. */
export function identityComparisons(black: GroundCaseInput, coinciding: GroundCaseInput) {
  const row = (base: GroundCaseInput, pair: [string, string]) => {
    const pairs = base.structure.individuals.map(({ id }): [string, string] => [id, id])
    const doc: GroundCaseInput = {
      ...base, sources: [...(base.sources ?? []), ...sources], proposals,
      structure: { ...base.structure, relations: [...(base.structure.relations ?? []), { id: 'P', label: text.part, qualitative: true, pairs }] },
    }
    return { doc, pair }
  }
  return {
    reading: { label: text.reading, rowMap: { 0: 3, 3: 3 } },
    proposals: ['property', 'weak', 'existence', ...proposals.map(p => p.id)],
    rows: [row(black, ['castor', 'pollux']), row(coinciding, ['castor', 'pollux']), row(bosons, ['a', 'b']), row(bundle, ['castor', 'pollux'])],
  }
}
