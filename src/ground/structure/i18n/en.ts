import type { Locale } from '../../../engine/types.ts'
import { STRUCTURE_PROBLEMS_EN } from '../data/problems.ts'
import type { ParthoodVerdict } from '../engine/parthood.ts'
import type { StructureMessages } from './zh.ts'

/** The structure figures' interface text in English. */

export const STRUCTURE_EN: StructureMessages = {
  locale: 'en' as Locale,
  problems: STRUCTURE_PROBLEMS_EN,
  docInvalid: 'This case cannot be drawn:',
  details: 'Calculation details',
  download: 'Download image',
  presetsHeading: 'Presets',
  presetMismatch: 'The result differs from what this step expects.',
  list: (xs: readonly string[]) => xs.join(', '),
  none: 'none',
  modes: { grounding: 'Grounding structure', parthood: 'Parthood model', truthmaker: 'Truthmaker model' },
  truthmaker: { first: 'First condition: ', second: 'Second condition: ', verifier: (symbol: string) => `verifier of ${symbol}`, fusion: (symbol: string) => `⊔|${symbol}|: fusion of all verifiers of ${symbol}`, atom: (whole: string[], part: string[]) => [whole.length ? `verifier of ${whole.join(', ')}` : '', part.length ? `part of a verifier of ${part.join(', ')}` : ''].filter(Boolean).join('; '), holds: 'Ground', fails: 'Not ground' },
  grounding: {
    figure: (n: number) => `Grounding structure, ${n} nodes`,
    holds: 'Fundamental nodes alone fully ground every non-fundamental node.',
    fails: 'Some non-fundamental nodes have no full ground consisting solely of fundamental nodes.',
    fundamental: 'Fundamental nodes: ',
    noFundamental: 'No node is fundamental.',
    unfounded: 'Nodes without such a ground: ',
    descent: 'Infinite descent: ',
    noDescent: 'No infinite descent.',
    finite: 'Only the first few nodes are drawn. An ellipsis means the sequence continues indefinitely. A node in a full ground can be replaced by its own full ground, and a chain of partial grounds gives a further partial ground. No other grounding relations are assumed.',
    legend: {
      full: 'Solid line: the upper node is fully grounded by the lower',
      partial: 'Dashed: partially grounded',
      proper: 'Dotted: properly partially grounded',
      box: 'Line to a box: fully grounded by the boxed nodes jointly',
      arrow: 'Arrow: the node at its tail grounds the node it points to',
    },
    priorities: 'Priority orders',
    showPriority: (label: string) => `Show ${label}`,
    listedHeading: 'Full grounds listed',
    cutHeading: 'Full grounds made only of fundamental nodes',
    tail: '⋯',
    /** Between a node and the none text when Full Cut finds no fundamental ground for it. */
    noCut: ': ',
  },
  parthood: {
    figure: (n: number) => `Parthood model, ${n} individuals`,
    selectIndividual: (name: string) => `Select ${name}`,
    verdict: (v: ParthoodVerdict, same: boolean): string => {
      switch (v) {
        case 'explained':
          return same ? 'This individual is part of itself and meets the identity condition.' : 'At least one individual is not part of the other, so the distinctness condition holds.'
        case 'no-ground':
          return 'This individual is not part of itself and does not meet the identity condition.'
        case 'necessitation-conflict':
          return 'The two individuals are parts of each other, so the identity clause counts them as one.'
      }
    },
    relation: (a: string, b: string, aInB: boolean, bInA: boolean) => `${a} is ${aInB ? '' : 'not '}part of ${b}; ${b} is ${bInA ? '' : 'not '}part of ${a}.`,
    self: (a: string, own: boolean) => `${a} is ${own ? '' : 'not '}part of itself.`,
    shared: 'Shared parts: ',
    noShared: 'They share no part.',
    antisymmetric: 'Antisymmetry holds: no two distinct individuals are part of each other.',
    notAntisymmetric: (a: string, b: string) => `Antisymmetry fails: ${a} and ${b} are part of each other yet two, so ${a} = ${b} does not follow.`,
    atoms: 'Atoms (no part but themselves): ',
    noAtoms: 'No atoms.',
    legend: 'Line: the lower individual is part of the upper (parthood is transitive; self-parthood is not drawn). Horizontal line: part of each other.',
    continues: '⋯: it has more parts than are drawn.',
    partsHeading: 'Each individual’s parts',
    partsOf: (x: string, parts: string) => `${x}: ${parts}`,
    linesHeading: 'Lines drawn (transitive reduction)',
  },
}
