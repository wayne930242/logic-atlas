import type { Correspondence } from '../../logic/relations.ts'
import type { MatchingGraph, Partition } from '../engine/classifications.ts'
import type { GroundText } from './schema.ts'

export interface FigureSource {
  readonly id: string
  readonly source: string
}

export interface MatchingCase extends MatchingGraph, FigureSource {
  /** Include excluded partitions for comparison, as on p. 71. */
  readonly showExcluded?: boolean
  /** Source's optional drawing coordinates, in a 400 × 120 frame. */
  readonly positions?: readonly (readonly [number, number])[]
  readonly division?: readonly [number, number, number, number]
  /** Partitions in the source's left-to-right order within their row (p. 72's middle row); the rest follow. */
  readonly order?: readonly Partition[]
}

export interface CorrespondenceCase extends Correspondence, FigureSource {
  readonly relation: string
  readonly concepts?: readonly [GroundText, GroundText]
  readonly remove?: readonly [string, string]
}
