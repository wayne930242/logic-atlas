import type { CSSProperties } from 'react'
import type { TruthmakerReport } from '../engine/truthmaker.ts'
import { atomPlane, contour } from './atom-plane.ts'
import { extentText, stateText } from './verifier-text.ts'

type State = TruthmakerReport['groundedFusion']
interface Layer { label: string; role: 'target' | 'ground' | 'conjunction'; ink: string; states: readonly State[] }
const palette = ['var(--ca-amber-text)', 'var(--ca-green)', 'var(--ca-slate-text)']
const inkStyle = (ink: string): CSSProperties => ({ color: ink })

export function VerifierDiagram({ atoms, report: r, left, right }: { atoms: readonly string[]; report: TruthmakerReport; left: string; right: string }) {
  const loopRadius = Math.max(22, ...atoms.map(a => stateText([a]).length * 4.8 + 5))
  const { points, fusionRadius, bounds } = atomPlane(atoms, loopRadius)
  const vertices = (s: State) => s.map(id => points.get(id)!)
  const target: Layer = { label: right, role: 'target', ink: 'var(--ca-slate-text)', states: r.groundedVerifiers }
  const grounds: Layer[] = r.comparisons.map((g, i) => ({ label: `|${g.symbol}|`, role: 'ground', ink: palette[i % palette.length]!, states: g.verifiers }))
  const conjunction: Layer = { role: 'conjunction', label: left, ink: 'var(--foreground)', states: r.conjunction }
  const loops = [...(grounds.length > 1 ? grounds : []), conjunction, target]
  const fusions = [...grounds.map((g, i) => ({ ...g, state: r.comparisons[i]!.fusion })), { ...target, state: r.groundedFusion }]
  const emptyRow = loops.some(l => l.states.some(s => !s.length)) || fusions.some(f => !f.state.length)
  const emptyPoint = { x: (bounds.left + bounds.right) / 2, y: bounds.bottom + fusionRadius(1) }
  const bottom = emptyRow ? emptyPoint.y + fusionRadius(1) + 12 : bounds.bottom
  const leftEdge = Math.min(bounds.left, ...fusions.map(f => (points.get(f.state[0] ?? '')?.x ?? 0) - (f.label.length + 4) * 9))
  const rightEdge = Math.max(bounds.right, ...fusions.map(f => (points.get(f.state.at(-1) ?? '')?.x ?? 0) + (f.label.length + 4) * 9))
  const width = Math.max(280, rightEdge - leftEdge)
  // The key uses the same strokes as the verifier loops, including the dual reading of a shared loop.
  let keyX = 8, keyY = bottom + 8
  const keys = loops.map(l => {
    const w = 42 + l.label.length * 8
    if (keyX + w > width && keyX > 8) { keyX = 8; keyY += 24 }
    const p = { x: leftEdge + keyX, y: keyY }; keyX += w
    return p
  })
  // Keep coincident outlines legible as parallel ink tracks on the same mathematical boundary.
  const conjunctionKeys = new Set(r.conjunction.map(s => s.join(',')))
  const groundFusions = new Set(r.comparisons.map(c => c.fusion.join(',')))
  const fusionTrack = (s: State, role: Layer['role']) => fusionRadius(s.length) + (role === 'target' && groundFusions.has(s.join(',')) ? 5 : 0)
  return <svg className="ca-ground-structure ca-gs-svg ca-gs-atom-plane" role="img"
    aria-label={[...loops.map(l => `${l.label} = ${extentText(l.states)}`), ...fusions.map(f => `⊔${f.label} = ${stateText(f.state)}`)].join('; ')}
    viewBox={`${leftEdge} ${bounds.top} ${width} ${keyY + 17 - bounds.top}`} width={width}>
    {fusions.map((f, i) => f.state.length > 0 && <path key={i} className="ca-gs-fusion" data-fusion={f.role} data-members={f.state.join(',')}
      style={inkStyle(f.ink)} d={contour(vertices(f.state), fusionTrack(f.state, f.role))}>
      <title>{`⊔${f.label} = ${stateText(f.state)}`}</title>
    </path>)}
    {loops.map((l, i) => l.states.map(s => <path key={`${i}:${s}`} data-verifier={l.role} data-members={s.join(',')} className="ca-gs-verifier" style={inkStyle(l.ink)}
      d={contour(s.length ? vertices(s) : [emptyPoint], loopRadius + (l.role === 'ground' ? 7 : l.role === 'target' && conjunctionKeys.has(s.join(',')) ? 3.5 : 0))}
      strokeWidth="1.8">
      <title>{`${stateText(s)} ∈ ${l.label}`}</title>
    </path>))}
    {[...points].map(([atom, p]) => <g key={atom} data-atom={atom} className="ca-gs-plane-atom">
      <circle cx={p.x} cy={p.y} r="3.4" className="ca-gs-dot" />
      <text x={p.x} y={p.y+16} textAnchor="middle" className="ca-gs-name">{stateText([atom])}</text>
    </g>)}
    {emptyRow && <text x={emptyPoint.x} y={emptyPoint.y+5} textAnchor="middle" className="ca-gs-name">∅</text>}
    {fusions.map((f, i) => {
      const isTarget = f.role === 'target'
      const ps = vertices(f.state)
      const p = ps.length ? ps.reduce((a, b) => (isTarget ? b.y < a.y : b.y > a.y) ? b : a) : emptyPoint
      return <text key={i} x={p.x} y={p.y + (isTarget ? -1 : 1) * fusionTrack(f.state, f.role) + 5} textAnchor="middle" paintOrder="stroke fill"
        className="ca-gs-fusion-label" style={inkStyle(f.ink)}>{`⊔${f.label}${ps.length ? '' : ' = ∅'}`}</text>
    })}
    {loops.map((l, i) => <g key={i} transform={`translate(${keys[i]!.x} ${keys[i]!.y})`} style={inkStyle(l.ink)}>
      <path className="ca-gs-verifier" data-key={l.role} d="M0,0h22" strokeWidth="2" />
      <text className="ca-gs-name" x="27" y="5">{l.label}</text>
    </g>)}
  </svg>
}
