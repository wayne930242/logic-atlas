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
  modes: { grounding: 'Grounding structure', parthood: 'Parthood model' },
  grounding: {
    figure: (n: number) => `Grounding structure, ${n} nodes`,
    question: 'Is every non-fundamental node fully grounded by fundamental nodes alone?',
    holds: 'Yes: every non-fundamental node is fully grounded by fundamental nodes',
    fails: 'No: some node has no full ground made of fundamental nodes only',
    fundamental: 'Fundamental nodes: ',
    noFundamental: 'No node is fundamental.',
    unfounded: 'Nodes without such a ground: ',
    descent: 'Infinite descent: ',
    noDescent: 'No infinite descent.',
    finite: 'Only a finite front section is drawn; an ellipsis stands for the infinitely many other nodes, and only grounds that follow by Full Cut and transitivity are assumed among them.',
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
    cutHeading: 'Full grounds of fundamental nodes only, found by Full Cut',
    tail: '⋯',
    /** Between a node and the none text when Full Cut finds no fundamental ground for it. */
    noCut: ': ',
  },
  parthood: {
    figure: (n: number) => `Parthood model, ${n} individuals`,
    selectIndividual: (name: string) => `Select ${name}`,
    question: (a: string, b: string, same: boolean) => (same ? `Can the parthood proposal account for ${a} being identical to itself?` : `Can the parthood proposal account for ${a} and ${b} being distinct?`),
    verdict: (v: ParthoodVerdict, same: boolean): string => {
      switch (v) {
        case 'explained':
          return same ? 'Yes: it is part of itself, so the identity clause’s ground holds' : 'Yes: one of them is not part of the other'
        case 'no-ground':
          return 'No: it is not part of itself, so the identity clause’s ground fails'
        case 'necessitation-conflict':
          return 'It would count the two as one, but the model has two'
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
