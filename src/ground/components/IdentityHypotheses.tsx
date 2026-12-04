import { classifications } from '../engine/classifications.ts'
import { matchingProblems } from '../engine/finite-problems.ts'
import type { MatchingCase } from '../data/finite-figures.ts'
import { usePairingMessages } from '../i18n/pairing.ts'
import { GroundRoot, ProblemBox, type GroundCommonProps } from './root.tsx'

export interface IdentityHypothesesProps extends GroundCommonProps {
  readonly doc: MatchingCase
  readonly mode?: 'classifications'
}

/** Williamson, Identity and Discrimination, pp. 71, 72, 85: matching above, fineness below. */
export function IdentityHypotheses({ doc, locale, caption }: IdentityHypothesesProps) {
  return (
    <GroundRoot name="classifications" locale={locale} caption={caption ?? doc.source}>
      <Diagram doc={doc} />
    </GroundRoot>
  )
}

function Diagram({ doc }: { readonly doc: MatchingCase }) {
  const t = usePairingMessages()
  const problems = matchingProblems(doc, doc.order)
  if (problems.length > 0) return <ProblemBox heading={t.docInvalid} problems={problems.map((p) => ({ code: p.code, message: t.problem(p) }))} />
  const nodes = classifications(doc, doc.showExcluded, doc.order)
  const pts = doc.items.map((_, i) => doc.positions?.[i] ?? ([36 + (328 * i) / Math.max(1, doc.items.length - 1), 60] as const))
  const levels = [...new Set(nodes.map((n) => n.blocks.length))].map((k) => nodes.filter((n) => n.blocks.length === k))
  const label = (blocks: readonly (readonly string[])[]) => `{${blocks.map((b) => `{${b.join(',')}}`).join(',')}}`
  const width = Math.max(260, ...levels.map((row) => row.length * Math.max(145, ...row.map((n) => label(n.blocks).length * 8 + 18))))
  const height = levels.length * 88
  const locations = levels.flatMap((row, i) => row.map((_, j) => ({ x: ((j + 0.5) * width) / row.length, y: i * 88 + 21 })))
  const matching = `${t.matching} ${doc.edges.map((p) => p.join('–')).join(', ')}${doc.division ? ` ${t.division}` : ''}`
  return (
    <>
      <strong>{t.classifications}</strong>
      <svg className="ca-ground-match-graph" viewBox="0 0 400 120" role="img" aria-label={matching}>
        {doc.edges.map(([a, b], i) => {
          const [x1, y1] = pts[doc.items.indexOf(a)]!,
            [x2, y2] = pts[doc.items.indexOf(b)]!
          return <line key={i} {...{ x1, y1, x2, y2 }} stroke="currentColor" />
        })}
        {doc.division && (
          <line x1={doc.division[0]} y1={doc.division[1]} x2={doc.division[2]} y2={doc.division[3]} stroke="currentColor" strokeDasharray="6 5" />
        )}
        {doc.items.map((x, i) => (
          <text key={x} x={pts[i]![0]} y={pts[i]![1] + 5} textAnchor="middle" className="ca-ground-node-label">
            {x}
          </text>
        ))}
      </svg>
      <small>
        {t.matching} {doc.division && t.division}
      </small>
      <div className="ca-ground-scroll">
        <svg className="ca-ground-refinement" width={width} height={height} role="group" aria-label={t.order}>
          {nodes.flatMap((n, i) =>
            n.coarser.map((j) => (
              <line
                key={`${i}-${j}`}
                x1={locations[i]!.x}
                y1={locations[i]!.y + 35}
                x2={locations[j]!.x}
                y2={locations[j]!.y - 14}
                stroke="currentColor"
                opacity=".45"
              />
            )),
          )}
          {nodes.map((n, i) => {
            const { x, y } = locations[i]!
            return (
              <g key={i} transform={`translate(${x} ${y})`} textAnchor="middle" fill="currentColor" data-maximal={n.maximal}>
                <text fontSize="15">{label(n.blocks)}</text>
                <text y="16" fontSize="12">
                  {[t.classes(n.blocks.length), !n.admissible ? t.excluded : n.maximal ? t.maximal : ''].filter(Boolean).join(' · ')}
                </text>
                {n.fewest && (
                  <text y="31" fontSize="12">
                    {t.fewest}
                  </text>
                )}
              </g>
            )
          })}
        </svg>
      </div>
      <small>{t.order}</small>
    </>
  )
}
