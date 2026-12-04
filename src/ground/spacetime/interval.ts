/** Coordinates in one inertial frame. Space and c·time must use the same unit. */
export interface SpacetimePoint {
  readonly t: number
  readonly x: number
  readonly y?: number
  readonly z?: number
}

/** Shumener (2026), Fig. 1: S = (cΔt)² − Δx² − Δy² − Δz² (c = 1 in the figures). */
export function spacetimeInterval(a: SpacetimePoint, b: SpacetimePoint, c = 1) {
  const value = (c * (b.t - a.t)) ** 2 - (b.x - a.x) ** 2 - ((b.y ?? 0) - (a.y ?? 0)) ** 2 - ((b.z ?? 0) - (a.z ?? 0)) ** 2
  if (!Number.isFinite(value) || c <= 0) throw new RangeError('Expected a finite interval and positive finite light speed')
  const kind = value > 0 ? 'timelike' : value < 0 ? 'spacelike' : 'lightlike'
  return { value, kind } as const
}
