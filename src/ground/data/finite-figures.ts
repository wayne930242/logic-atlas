import type { Correspondence } from '../../logic/relations.ts'
import type { MatchingGraph } from '../engine/classifications.ts'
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
}

export interface CorrespondenceCase extends Correspondence, FigureSource {
  readonly relation: string
  readonly concepts?: readonly [GroundText, GroundText]
  readonly remove?: readonly [string, string]
}
