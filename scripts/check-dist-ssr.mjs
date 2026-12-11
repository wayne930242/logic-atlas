// Server rendering from the built package, as a host such as Astro runs it under Node: each component
// entry renders a bundled case by id with the figure in the markup, because `#case-preload` resolves to
// every case under Node; each modal figure renders an example model passed as a prop; each ground figure
// renders a case from logic-atlas/ground/cases. Run after
// `pnpm build:lib`: `node scripts/check-dist-ssr.mjs`.
import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToString } from 'react-dom/server'

const { preloadedCaseFiles } = await import('#case-preload')
if (preloadedCaseFiles === undefined || Object.keys(preloadedCaseFiles).length === 0) {
  throw new Error('#case-preload resolved to the browser target under Node')
}

const checks = [
  ['logic-atlas/causal', 'CausalPlayground', { caseId: 'rock-throwing' }, 'ca-graph'],
  ['logic-atlas/causal/playground', 'CausalPlayground', { caseId: 'rock-throwing' }, 'ca-graph'],
  ['logic-atlas/causal/probability', 'ProbabilityPanel', { caseId: 'smoking-lesion', view: 'compare' }, 'data-level'],
  ['logic-atlas/causal/identify', 'IdentifyPanel', { caseId: 'smoking-lesion' }, 'ca-identify'],
  ['logic-atlas/causal/lanes', 'WorldLanes', { caseId: 'rock-throwing', interventions: { SH: 0 }, initialStep: 2 }, 'data-lane="cf"'],
  ['logic-atlas/causal/case', 'CasePage', { caseId: 'rock-throwing', initialStep: 3 }, 'ca-graph'],
  ['logic-atlas/causal/extension', 'ConservativeExtension', { models: ['rock-throwing', 'rock-throwing'] }, 'ca-graph'],
  ['logic-atlas/causal/editor', 'ModelEditor', { initial: 'rock-throwing' }, 'ca-editor'],
]

// The modal figures take their documents as props: the example models from the demo.
const md = (id) => JSON.parse(readFileSync(new URL(`../src/demo/modal-models/${id}.json`, import.meta.url), 'utf8'))
checks.push(
  ['logic-atlas/modal', 'IntensionTable', { model: md('md-rain-intension') }, 'ca-modal-intension'],
  ['logic-atlas/modal', 'KripkeView', { model: md('md-rain-access') }, 'data-mark="counter"'],
  ['logic-atlas/modal', 'FrameConditions', { frame: md('md-time') }, 'data-condition="transitive"'],
  ['logic-atlas/modal', 'StrictImplication', { model: md('md-strict'), antecedent: 'rain', consequent: 'wet' }, 'data-kind="strict"'],
  ['logic-atlas/modal', 'TcsCheck', { items: [{ pattern: 'strengthening', model: md('md-umbrella'), a: 'rain', b: 'umbrella', c: 'stolen' }] }, 'data-counterexample="true"'],
  ['logic-atlas/modal', 'SphereView', { model: md('md-programmer'), locale: 'en' }, 'data-sphere="1"'],
  ['logic-atlas/modal', 'SurgeryVsSimilarity', { model: md('md-nixon') }, 'data-agree="false"'],
)

// The ground figures take bundled cases from logic-atlas/ground/cases.
const { getGroundCase, loadIdentityComparisons } = await import('logic-atlas/ground/cases')
const { journeys } = await import('logic-atlas/ground/spacetime/cases')
const gc = getGroundCase
checks.push(
  ['logic-atlas/ground/spacetime', 'LightConeView', { doc: journeys }, 'data-interval="spacelike"'],
  ['logic-atlas/ground', 'ProposalTable', await loadIdentityComparisons(), 'data-verdict="offers-no-ground"'],
  ['logic-atlas/ground', 'StructureView', { doc: gc('black-spheres-2mi') }, 'data-individual="castor"'],
  ['logic-atlas/ground', 'DiscernibilityPanel', { doc: gc('coinciding-spheres'), initialPreset: 'coinciding' }, 'data-verdict="no-ground"'],
  ['logic-atlas/ground', 'ProposalTable', { rows: [{ doc: gc('eiffel-self'), pair: ['eiffel', 'eiffel'] }, { doc: gc('black-spheres-2mi'), pair: ['castor', 'pollux'] }] }, 'data-verdict="necessitation-conflict"'],
  ['logic-atlas/ground', 'GroundChecker', { doc: gc('black-spheres-2mi'), initialPreset: 'irr-conditional' }, 'data-rule="claim:weak-distinct"'],
)

// The structure figures take bundled cases from logic-atlas/ground/structure/cases.
const { getStructureCase } = await import('logic-atlas/ground/structure/cases')
checks.push(
  ['logic-atlas/ground/structure', 'GroundStructureView', { doc: getStructureCase('dixon-s2') }, 'data-full-foundations="false"'],
  ['logic-atlas/ground/structure', 'TruthmakerView', { doc: getStructureCase('truthmaker-abstract'), presets: false, initialPreset: 'fails-c2' }, 'data-ground="false"'],
  ['logic-atlas/ground/structure', 'ParthoodView', { doc: getStructureCase('parthood-mutual') }, 'data-verdict="necessitation-conflict"'],
)

const { matchingCases, correspondenceCases, particleCase } = await import('logic-atlas/ground/pairing/cases')
const pairing = 'logic-atlas/ground/pairing'
checks.push(
  [pairing, 'IdentityHypotheses', { doc: matchingCases[0] }, 'data-maximal="true"'],
  [pairing, 'CorrespondenceView', { doc: correspondenceCases[1], locale: 'en' }, 'F has 3 members and G has 4'],
  [pairing, 'ParticleArrangements', { doc: particleCase }, 'data-rule="BE" data-count="3"'],
)

const failures = []
for (const [entry, name, props, expected] of checks) {
  const mod = await import(entry)
  const html = renderToString(createElement(mod[name], props))
  if (!html.includes(expected)) failures.push(`${entry} ${name}: markup lacks ${expected}`)
}
// The modal entry's own LocaleProvider sets its figures' language.
const modal = await import('logic-atlas/modal')
const english = renderToString(createElement(modal.LocaleProvider, { locale: 'en' }, createElement(modal.KripkeView, { model: md('md-rain-access') })))
if (!english.includes('a counterexample')) failures.push('logic-atlas/modal LocaleProvider: markup is not in English')
const ground = await import('logic-atlas/ground')
const groundEnglish = renderToString(createElement(ground.LocaleProvider, { locale: 'en' }, createElement(ground.GroundChecker, { doc: gc('black-spheres-2mi') })))
if (!groundEnglish.includes('partially grounds itself')) failures.push('logic-atlas/ground LocaleProvider: markup is not in English')
if (failures.length > 0) {
  console.error(`server render check failed:\n  ${failures.join('\n  ')}`)
  process.exit(1)
}
console.log(`server render check passed (${checks.length} figures)`)
