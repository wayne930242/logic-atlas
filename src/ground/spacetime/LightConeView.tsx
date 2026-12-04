import { useId } from 'react'
import { useLocale } from '../../components/i18n/messages.ts'
import { CONE_TEXT } from '../i18n/spacetime.ts'
import type { GroundCommonProps } from '../components/parts.tsx'
import type { GroundText } from '../data/schema.ts'
import type { Locale } from '../../engine/types.ts'
import type { ConePanel, LightConeDoc } from './model.ts'
import { spacetimeInterval } from './interval.ts'

const local = (text: GroundText, locale: Locale) => typeof text === 'string' ? text : text[locale]

export interface LightConeViewProps extends GroundCommonProps { readonly doc: LightConeDoc }

/** Shumener, “The Distinctness of Objects Near and Far” (PPR, 2026), Figs 1–2. Distances on the page are schematic. */
export function LightConeView({ doc, locale, caption }: LightConeViewProps) {
  const inherited = useLocale()
  const language = locale ?? inherited
  return <figure className="ca-root not-prose ca-panel ca-ground ca-ground-cone" lang={language}>
    <div className="ca-cone-panels">{doc.panels.map((panel, i) => <Panel key={i} panel={panel} locale={language} />)}</div>
    <cite className="ca-muted ca-small">{doc.source}</cite>
    {caption !== undefined && <figcaption className="ca-ground-caption ca-muted">{caption}</figcaption>}
  </figure>
}

function Panel({ panel, locale }: { readonly panel: ConePanel; readonly locale: Locale }) {
  const msg = CONE_TEXT[locale]
  const marker = useId()
  const center = panel.events[0]
  const points = [...panel.events, ...(panel.worldlines ?? []).flatMap(w => w.points)]
  const extent = Math.max(1, ...points.flatMap(p => [Math.abs(p.x - center.x), Math.abs(p.t - center.t)]))
  const scale = 95 / extent
  const x = (n: number) => 144 + (n - center.x) * scale
  const y = (n: number) => 119 - (n - center.t) * scale
  const title = local(panel.title, locale)
  const eventRows = panel.events.map((p, i) => ({ p, name: msg.event(p.id), interval: i === 0 ? null : spacetimeInterval(center, p) }))
  const byId = new Map(panel.events.map(p => [p.id, p]))
  const pairRows = (panel.pairs ?? []).flatMap(([a, b]) => {
    const from = byId.get(a), to = byId.get(b)
    return from && to ? [{ key: `${a}-${b}`, name: msg.pair(a, b), interval: spacetimeInterval(from, to) }] : []
  })
  return <section>
    <h3>{title}</h3>
    <svg viewBox="0 0 288 240" role="img" aria-label={title}>
      <defs><marker id={marker} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0 L8 4 L0 8 Z" fill="context-stroke" /></marker></defs>
      <path d="M38 225 L250 13 M38 13 L250 225" stroke="currentColor" fill="none" strokeWidth="1.7" />
      {!panel.worldlines && <path d="M144 231 V8" className="ca-cone-axis" markerEnd={`url(#${marker})`} />}
      {panel.worldlines?.map((w, i) => <g key={i}>
        <polyline className="ca-cone-line" points={w.points.map(p => `${x(p.x)},${y(p.t)}`).join(' ')} markerEnd={`url(#${marker})`} />
        <text x={x(w.points[0]?.x ?? center.x)} y="235" textAnchor={i === 0 ? 'end' : 'start'}>{local(w.label, locale)}</text>
      </g>)}
      {eventRows.map(({ p, name }, i) => <g key={p.id}>
        <circle cx={x(p.x)} cy={y(p.t)} r="4" fill="currentColor" />
        <text x={x(p.x) + (i === 0 ? -7 : 6)} y={y(p.t) - 5} textAnchor={i === 0 ? 'end' : 'start'}>{name}</text>
      </g>)}
    </svg>
    <ul className="ca-small">{eventRows.map(({ p, name, interval }) => <li key={p.id} data-interval={interval?.kind}>
      <b>{name}</b> · {p.label && <>{local(p.label, locale)} · </>}{interval ? msg[interval.kind] : msg.vertex}
    </li>)}
    {pairRows.map(({ key, name, interval }) => <li key={key} data-pair={key} data-interval={interval.kind}><b>{name}</b> · {msg[interval.kind]}</li>)}</ul>
    <details className="ca-small"><summary>{msg.details}</summary>
      <p>S = (cΔt)² − Δx² − Δy² − Δz²</p>
      {eventRows.map(({ p, name, interval }) => <div key={p.id}>{name}: (x, t) = ({p.x}, {p.t}){interval && `; S = ${interval.value}`}</div>)}
      {pairRows.map(({ key, name, interval }) => <div key={key}>{name}: S = {interval.value}</div>)}
    </details>
  </section>
}
