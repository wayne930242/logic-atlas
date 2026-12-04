import { automorphisms } from '../../logic/structure.ts'

export type ParticleRule = 'MB' | 'BE' | 'FD'
/** Box occupied by particle a, then box occupied by b. The boxes are never permuted. */
type Placement = readonly [0 | 1, 0 | 1]

export function particleOrbits(rule: ParticleRule): Placement[][] {
  const particles = ['a', 'b'] as const
  // Classical labels fix each particle. In the quantum count, the swap is an automorphism too.
  const group = automorphisms(
    { individuals: particles, names: {}, relations: [], properties: rule === 'MB' ? [{ id: 'tagA', extension: ['a'], qualitative: false }] : [] },
    false,
  )
  const orbits: Placement[][] = []
  const seen = new Set<string>()
  for (const a of [0, 1] as const)
    for (const b of [0, 1] as const) {
      if ((rule === 'FD' && a === b) || seen.has(`${a}${b}`)) continue
      const placement = { a, b }
      const orbit: Placement[] = []
      for (const g of group) {
        const p: Placement = [placement[g.a as 'a' | 'b'], placement[g.b as 'a' | 'b']]
        const key = p.join('')
        if (!seen.has(key)) {
          seen.add(key)
          orbit.push(p)
        }
      }
      orbits.push(orbit)
    }
  // Source order: both in the first box, both in the second, then the split occupancy.
  return orbits.sort(([p], [q]) => Number(p![0] !== p![1]) - Number(q![0] !== q![1]))
}
