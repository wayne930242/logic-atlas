import type { GroundText } from '../data/schema.ts'

/** Schematic 1+1-dimensional slice, in light units. The first event is the cone vertex. */
export interface ConePoint { readonly t: number; readonly x: number }
export interface ConeEvent extends ConePoint { readonly id: string; readonly label?: GroundText }
export interface ConeWorldline { readonly label: GroundText; readonly points: readonly ConePoint[] }
export interface ConePanel {
  readonly title: GroundText
  readonly events: readonly [ConeEvent, ...ConeEvent[]]
  readonly worldlines?: readonly ConeWorldline[]
  /** Intervals to state besides those from the vertex, as pairs of event ids (Fig. 2: from Event 2 to Event 3). */
  readonly pairs?: readonly (readonly [string, string])[]
}
export interface LightConeDoc {
  readonly source: string
  readonly panels: readonly ConePanel[]
}
