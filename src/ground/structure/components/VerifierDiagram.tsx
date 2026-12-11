import type { CSSProperties } from 'react'
import type { TruthmakerReport } from '../engine/truthmaker.ts'
import { ContourTooltip, Inspectable } from './ContourInspection.tsx'
import { useContourInspection } from './use-contour-inspection.ts'
import { atomPlane, contour } from './atom-plane.ts'
import { useStructureMessages } from '../i18n/messages.ts'

type State = TruthmakerReport['groundedFusion']
interface Layer { label: string; role: 'target' | 'ground' | 'conjunction'; ink: string; states: readonly State[] }
const palette = ['var(--ca-amber-text)', 'var(--ca-green)', 'var(--ca-slate-text)']
const inkStyle = (ink: string): CSSProperties => ({ color: ink })

export function VerifierDiagram({ atoms, report: r, left, right }: { atoms: readonly string[]; report: TruthmakerReport; left: string; right: string }) {
  const t = useStructureMessages()
  const inspection = useContourInspection()
  const loopRadius = 18
  const { points, fusionRadius, bounds } = atomPlane(atoms, loopRadius)
  const vertices = (s: State) => s.map(id => points.get(id)!)
  const target: Layer = { label: right, role: 'target', ink: 'var(--ca-slate-text)', states: r.groundedVerifiers }
  const grounds: Layer[] = r.comparisons.map((g, i) => ({ label: `|${g.symbol}|`, role: 'ground', ink: palette[i % palette.length]!, states: g.verifiers }))
  const conjunction: Layer = { role: 'conjunction', label: left, ink: 'var(--foreground)', states: r.conjunction }
  const loops = [...(grounds.length > 1 ? grounds : []), conjunction, target]
  const fusions = [...grounds.map((g, i) => ({ ...g, state: r.comparisons[i]!.fusion })), { ...target, state: r.groundedFusion }]
  // Atoms keep their document-wide places, but a claim shows only the atoms its verifiers use.
  // Every verifier lies inside some fusion, so the fusions name all used atoms.
  const shown = new Set(fusions.flatMap(f => f.state))
  const emptyRow = loops.some(l => l.states.some(s => !s.length)) || fusions.some(f => !f.state.length)
  const emptyPoint = { x: (bounds.left + bounds.right) / 2, y: bounds.bottom + fusionRadius(1) }
  const bottom = emptyRow ? emptyPoint.y + fusionRadius(1) + 12 : bounds.bottom
  const leftEdge = Math.min(bounds.left, ...fusions.map(f => (points.get(f.state[0] ?? '')?.x ?? 0) - (f.label.length + 4) * 9))
  const rightEdge = Math.max(bounds.right, ...fusions.map(f => (points.get(f.state.at(-1) ?? '')?.x ?? 0) + (f.label.length + 4) * 9))
  const verifierName = (layer: Layer) => t.truthmaker.verifier(layer.label.slice(1, -1))
  const keyWidths = loops.map(l => 40 + [...verifierName(l)].reduce((w, c) => w + (c.charCodeAt(0) > 0x2fff ? 15 : 8), 0))
  const width = Math.max(310, rightEdge - leftEdge, ...keyWidths.map(w => w + 16))
  // The key uses the same strokes as the verifier loops, including the dual reading of a shared loop.
  let keyX = 8, keyY = bottom + 8
  const keys = keyWidths.map(w => {
    if (keyX + w > width && keyX > 8) { keyX = 8; keyY += 24 }
    const p = { x: leftEdge + keyX, y: keyY }; keyX += w
    return p
  })
  // Keep coincident outlines legible as parallel ink tracks on the same mathematical boundary.
  const conjunctionKeys = new Set(r.conjunction.map(s => s.join(',')))
  const groundFusions = new Set(r.comparisons.map(c => c.fusion.join(',')))
  const fusionTrack = (s: State, role: Layer['role']) => fusionRadius(s.length) + (role === 'target' && groundFusions.has(s.join(',')) ? 5 : 0)
  const fusionOutline = (state: State, role: Layer['role']) => {
    const radius = fusionTrack(state, role)
    const inside = (v: State) => v.every(a => state.includes(a))
    const verifiers = loops.flatMap(l => l.states).filter(inside)
    // Stop the waist before the widest enclosed verifier or proper subregion. Equal
    // fusions use the same contributing verifiers, even when their statements differ.
    const nested = fusions.filter(f => f.state.length < state.length && inside(f.state))
    const inset = Math.max(0, fusionRadius(state.length) - 4 - Math.max(loopRadius + 7, ...nested.map(f => fusionTrack(f.state, f.role))))
    const spans = state.map((a, i) => verifiers.some(v => v.includes(a) && v.includes(state[(i+1) % state.length]!)) ? 0 : inset)
    return contour(vertices(state), radius, spans)
  }
  const itemAt = (id: string, name: string, s: State, radius: number) => {
    const ps = s.length ? vertices(s) : [emptyPoint]
    return { id, name, x: ps.reduce((sum, p) => sum+p.x, 0) / ps.length, top: Math.min(...ps.map(p => p.y))-radius, bottom: Math.max(...ps.map(p => p.y))+radius }
  }
  return <svg className="ca-ground-structure ca-gs-svg ca-gs-atom-plane" role="group"
    onPointerDown={e => { if (!(e.target as Element).closest('.ca-gs-inspectable')) inspection.clear() }}
    aria-label={[...loops.map(verifierName), ...fusions.map(f => `⊔${f.label}`)].join('; ')}
    viewBox={`${leftEdge} ${bounds.top} ${width} ${keyY + 17 - bounds.top}`} width={width}>
    {/* Paint larger regions first so each smaller interior is a pointer target too. */}
    {fusions.map((f, i) => ({ f, i })).sort((a, b) => fusionTrack(b.f.state, b.f.role) - fusionTrack(a.f.state, a.f.role)).map(({ f, i }) => f.state.length > 0 &&
      <Inspectable key={i} inspection={inspection} item={itemAt(`fusion-${i}`, t.truthmaker.fusion(f.label.slice(1,-1)), f.state, fusionTrack(f.state, f.role))}>
        <path className="ca-gs-fusion" data-fusion={f.role} style={inkStyle(f.ink)} d={fusionOutline(f.state, f.role)} />
      </Inspectable>)}
    {loops.map((l, i) => l.states.map((s, j) => {
      const radius = loopRadius + (l.role === 'ground' ? 7 : l.role === 'target' && conjunctionKeys.has(s.join(',')) ? 3.5 : 0)
      const d = contour(s.length ? vertices(s) : [emptyPoint], radius)
      return <Inspectable key={`${i}:${j}`} inspection={inspection} item={itemAt(`loop-${i}-${j}`, verifierName(l), s, radius)}>
        <path className="ca-gs-loop-hit" d={d} />
        <path data-verifier={l.role} className="ca-gs-verifier" style={inkStyle(l.ink)} d={d} strokeWidth="1.8" />
      </Inspectable>
    }))}
    {[...points].filter(([atom]) => shown.has(atom)).map(([atom, p]) => {
      const owners = (whole: boolean) => loops.filter(l => l.states.some(v => v.includes(atom) && (v.length === 1) === whole)).map(l => l.label.slice(1, -1))
      return <Inspectable key={atom} inspection={inspection} item={itemAt(`atom-${atom}`, t.truthmaker.atom(owners(true), owners(false)), [atom], 9)}>
        <circle className="ca-gs-atom-hit" cx={p.x} cy={p.y} r="9" />
        <g className="ca-gs-plane-atom"><circle cx={p.x} cy={p.y} r="3.4" className="ca-gs-dot" /></g>
      </Inspectable>
    })}
    {emptyRow && <text x={emptyPoint.x} y={emptyPoint.y+5} textAnchor="middle" className="ca-gs-name">∅</text>}
    {fusions.map((f, i) => {
      const isTarget = f.role === 'target'
      const ps = vertices(f.state)
      const p = ps.length ? ps.reduce((a, b) => (isTarget ? b.y < a.y : b.y > a.y) ? b : a) : emptyPoint
      return <text key={i} x={p.x} y={p.y + (isTarget ? -1 : 1) * fusionTrack(f.state, f.role) + 5} textAnchor="middle" paintOrder="stroke fill"
        className="ca-gs-fusion-label" data-muted={inspection.selected && inspection.selected.id !== `fusion-${i}` ? true : undefined} style={inkStyle(f.ink)}>{`⊔${f.label}${ps.length ? '' : ' = ∅'}`}</text>
    })}
    {loops.map((l, i) => <g key={i} transform={`translate(${keys[i]!.x} ${keys[i]!.y})`} style={inkStyle(l.ink)}>
      <path className="ca-gs-verifier" data-key={l.role} d="M6,-5h9a5,5 0 0 1 0,10H6a5,5 0 0 1 0,-10Z" strokeWidth="2" />
      <text className="ca-gs-name" x="27" y="5">{verifierName(l)}</text>
    </g>)}
    {inspection.selected && <ContourTooltip item={inspection.selected} id={inspection.tooltipId} left={leftEdge} width={width} top={bounds.top} bottom={bottom+4} />}
  </svg>
}
