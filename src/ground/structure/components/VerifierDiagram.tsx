import type { TruthmakerReport } from '../engine/truthmaker.ts'
import { extentText, stateText } from './verifier-text.ts'

type States = TruthmakerReport['conjunction']

type Zone = 'left' | 'both' | 'right'

/** Rounded regions span columns of verifier states. Coincident sets share one outline, not a fictitious gap. */
export function VerifierDiagram({ report, left, right }: { report: TruthmakerReport; left: string; right: string }) {
  const l = report.conjunction
  const r = report.groundedVerifiers
  // Canonical states contain only identifiers; commas cannot occur inside an identifier.
  const keys = (xs: States) => new Set(xs.map(x => x.join(',')))
  const lk = keys(l), rk = keys(r)
  const groups = { left: l.filter(x => !rk.has(x.join(','))), both: l.filter(x => rk.has(x.join(','))), right: r.filter(x => !lk.has(x.join(','))) }
  const relation = !groups.left.length ? (!groups.right.length ? 'equal' : 'subset') : !groups.right.length ? 'superset' : groups.both.length ? 'overlap' : 'disjoint'
  const zones: Zone[] = relation === 'equal' ? ['both'] : relation === 'subset' ? ['both', 'right'] : relation === 'superset' ? ['left', 'both'] : relation === 'overlap' ? ['left', 'both', 'right'] : ['left', 'right']
  const equalLabel = `${left} = ${right}`
  const words = [left, right, ...(relation === 'equal' ? [equalLabel] : []), ...l.map(stateText), ...r.map(stateText)]
  const cell = Math.max(108, ...words.map(s => 46 + s.length * 11))
  const w = cell * zones.length + 20
  const h = 110 + Math.max(1, ...zones.map(zone => groups[zone].length)) * 26
  // x range is expressed in columns. The inner box is inset on all four sides.
  const region = (from: number, to: number, labelCol: number, label: string, kind: string, inset = 0, shift = 0) => (
    <g className="ca-gs-region" data-region={kind}>
      <rect x={12 + from * cell + inset} y={10 + inset + shift} width={(to - from) * cell - 4 - 2 * inset} height={h - 20 - 2 * inset - shift} rx="17" />
      <text x={10 + (labelCol + 0.5) * cell} y={34 + inset + shift} textAnchor="middle" className="ca-gs-name">{label}</text>
    </g>
  )
  return (
    <svg className="ca-ground-structure ca-gs-svg" role="img" aria-label={`${left} = ${extentText(l)}; ${right} = ${extentText(r)}`} data-relation={relation} viewBox={`0 0 ${w} ${h}`} width={w}>
      {relation === 'equal' ? region(0, 1, 0, equalLabel, 'both') :
        relation === 'subset' ? <>{region(0, 2, 1, right, 'right')}{region(0, 1, 0, left, 'left', 10)}</> :
        relation === 'superset' ? <>{region(0, 2, 0, left, 'left')}{region(1, 2, 1, right, 'right', 10)}</> :
        relation === 'overlap' ? <>{region(0, 2, 0, left, 'left')}{region(1, 3, 2, right, 'right', 0, 8)}</> :
        <>{region(0, 1, 0, left, 'left')}{region(1, 2, 1, right, 'right')}</>}
      {zones.map((zone, i) => groups[zone].map((s, j) => {
        const text = stateText(s)
        const x = 10 + (i + 0.5) * cell - text.length * 4.5
        const y = 73 + j * 26
        return <g key={s.join(',')} data-state={s.join(',')} data-zone={zone}>
          <circle cx={x - 6} cy={y} r="3.6" className="ca-gs-dot" />
          <text x={x + 3} y={y + 5} className="ca-gs-name">{text}</text>
        </g>
      }))}
    </svg>
  )
}
