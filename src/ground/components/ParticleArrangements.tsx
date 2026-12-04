import type { FigureSource } from '../data/finite-figures.ts'
import { particleOrbits } from '../engine/particle-orbits.ts'
import { usePairingMessages } from '../i18n/pairing.ts'
import { GroundRoot, type GroundCommonProps } from './root.tsx'

export interface ParticleArrangementsProps extends GroundCommonProps {
  readonly doc: FigureSource
}

/** French & Bigaj, SEP, Identity and Individuality in Quantum Theory, §2, (1)–(3): count occupancies, not discernibility. */
export function ParticleArrangements({ doc, locale, caption }: ParticleArrangementsProps) {
  return (
    <GroundRoot name="arrangements" locale={locale} caption={caption ?? doc.source}>
      <Diagram />
    </GroundRoot>
  )
}

const rules = { MB: 'Maxwell–Boltzmann', BE: 'Bose–Einstein', FD: 'Fermi–Dirac' } as const
function Diagram() {
  const t = usePairingMessages()
  return (
    <>
      <strong>{t.particles}</strong>
      {(['MB', 'BE', 'FD'] as const).map((rule) => {
        const orbits = particleOrbits(rule)
        return (
          <div key={rule} data-rule={rule} data-count={orbits.length}>
            <b>
              {rules[rule]} · {t.count(orbits.length)}
            </b>
            <div className="ca-ground-boxes">
              {orbits.map(([allocation]) => {
                const boxes = [0, 1].map((box) => ['a', 'b'].filter((_, i) => allocation![i] === box))
                const alt = boxes.map((p, i) => t.box(i + 1, p.length === 0 ? t.empty : rule === 'MB' ? p.join(', ') : t.occupancy(p.length))).join('; ')
                return (
                  <svg key={allocation!.join('')} width="106" height="48" viewBox="0 0 106 48" role="img" aria-label={alt}>
                    {boxes.map((p, i) => (
                      <g key={i}>
                        <rect x={2 + i * 51} y="3" width="51" height="40" fill="none" stroke="currentColor" />
                        {p.map((id, j) => {
                          const x = 28 + i * 51 + (j - (p.length - 1) / 2) * 21
                          return (
                            <g key={id}>
                              <circle cx={x} cy="23" r="9" stroke="currentColor" fill="none" />
                              {rule === 'MB' && (
                                <text x={x} y="27" fontSize="13" textAnchor="middle" fill="currentColor">
                                  {id}
                                </text>
                              )}
                            </g>
                          )
                        })}
                      </g>
                    ))}
                  </svg>
                )
              })}
            </div>
            <small>{t[rule]}</small>
          </div>
        )
      })}
    </>
  )
}
