import type { MatchingCase, CorrespondenceCase, FigureSource } from '../../data/finite-figures.ts'
import cutlery from './cutlery.json'

const williamson = 'T. Williamson, Identity and Discrimination (2013), '
export const matchingCases: readonly MatchingCase[] = [
  {
    id: 'matching-xyz',
    source: williamson + 'p. 71',
    items: ['x', 'y', 'z'],
    edges: [
      ['x', 'y'],
      ['y', 'z'],
    ],
    showExcluded: true,
  },
  {
    id: 'matching-wxyz',
    source: williamson + 'p. 72',
    items: ['w', 'x', 'y', 'z'],
    edges: [
      ['w', 'x'],
      ['x', 'y'],
      ['y', 'z'],
    ],
    order: [
      [['w'], ['x', 'y'], ['z']],
      [['w', 'x'], ['y'], ['z']],
      [['w'], ['x'], ['y', 'z']],
    ],
  },
  {
    id: 'matching-middle-pair',
    source: williamson + 'pp. 85–86',
    items: ['x', 'y₁', 'y₂', 'z'],
    edges: [
      ['x', 'y₁'],
      ['x', 'y₂'],
      ['y₁', 'y₂'],
      ['y₁', 'z'],
      ['y₂', 'z'],
    ],
    positions: [
      [36, 60],
      [200, 20],
      [200, 100],
      [364, 60],
    ],
    division: [50, 112, 350, 8],
  },
]

const zalta = 'E. N. Zalta, “Frege’s Theorem and Foundations for Arithmetic”, SEP, '
const example = {
  left: ['a', 'c', 'b'],
  right: ['e', 'g', 'f'],
  pairs: [
    ['a', 'f'],
    ['b', 'g'],
    ['c', 'e'],
  ],
  relation: 'R₁',
} as const
export const correspondenceCases: readonly CorrespondenceCase[] = [
  { ...example, id: 'frege-witness', source: zalta + '§3.1, Fig. 1' },
  // Fig. 2 draws no arrows: the sizes alone rule out a bijection.
  { ...example, right: [...example.right, 'h'], pairs: [], id: 'frege-unequal', source: zalta + '§3.1, Fig. 2' },
  {
    left: ['x', 'a', 'b'],
    right: ['y', 'c', 'd'],
    pairs: [
      ['x', 'c'],
      ['a', 'y'],
      ['b', 'd'],
    ],
    remove: ['x', 'y'],
    relation: 'R',
    id: 'frege-removal',
    source: zalta + '§5.3, Fig. 3',
  },
  {
    left: ['k₁', 'k₂'],
    right: ['f₁', 'f₂'],
    pairs: [
      ['k₁', 'f₁'],
      ['k₂', 'f₂'],
    ],
    relation: 'R',
    concepts: [cutlery.knives, cutlery.forks],
    id: 'knives-forks',
    source: zalta + '§3.1, Fig. 1; deRosset & Linnebo (2024), pp. 1–3',
  },
]

export const particleCase: FigureSource = {
  id: 'two-particles-two-boxes',
  source: 'S. French & T. Bigaj, “Identity and Individuality in Quantum Theory”, SEP, §2, (1)–(3)',
}
