import { useMemo, useState } from 'react'
import { analyzeStructureGrounding, structureText } from '../data/load.ts'
import type { GroundingStructureDoc } from '../data/schema.ts'
import type { GroundingReport } from '../engine/grounding.ts'
import { useStructureMessages } from '../i18n/messages.ts'
import type { StructureCommonProps, StructureDocInput } from './frame.tsx'
import { Answer, Drawer, NodeList, NodeMath, StructureHead, StructureProblems, StructureRoot, SvgSymbol } from './frame.tsx'
import { useStructureDoc } from './use-structure-doc.ts'
import type { GroundingLayout } from './grounding-layout.ts'
import { DOT_R, groundingLayout } from './grounding-layout.ts'

export interface GroundStructureViewProps extends StructureCommonProps {
  /** A `grounding-structure` document (value or JSON text), e.g. `getStructureCase("dixon-s2")`. */
  readonly doc: StructureDocInput
  /** The priority orders drawn at first, by id; default all of the document's. */
  readonly priorities?: readonly string[]
}

/**
 * A grounding structure as its source draws it: Dixon's lines (Fig. 16.2 of Raven 2020: solid, dashed,
 * dotted for full, partial, properly partial ground; a box for a joint full ground) or Bevan's arrows
 * (2025, Figs 1–2) with priority orders as dashed or dotted ties. The infinite part is a finite front
 * section ending in an ellipsis. The answer, computed by Full Cut, says whether every non-fundamental
 * node is fully grounded by fundamental nodes (Full Foundations), and names the infinite descent.
 */
export function GroundStructureView(props: GroundStructureViewProps) {
  return (
    <StructureRoot locale={props.locale} name="grounding" caption={props.caption}>
      <Body {...props} />
    </StructureRoot>
  )
}

function Body({ doc, priorities, analysis }: GroundStructureViewProps) {
  const loaded = useStructureDoc(doc, 'grounding-structure')
  if (!loaded.ok) return <StructureProblems problems={loaded.errors} />
  return <Loaded doc={loaded.doc} priorities={priorities} analysis={analysis} />
}

function Loaded({ doc, priorities, analysis = true }: Omit<GroundStructureViewProps, 'doc'> & { readonly doc: GroundingStructureDoc }) {
  const t = useStructureMessages()
  const g = t.grounding
  const layout = useMemo(() => groundingLayout(doc), [doc])
  const report = useMemo(() => analyzeStructureGrounding(doc), [doc])
  const [shown, setShown] = useState<readonly string[]>(() => priorities ?? doc.priorities.map((o) => o.id))
  const symbol = (id: string) => (doc.tails.includes(id) ? g.tail : (doc.nodes.find((n) => n.id === id)?.symbol ?? id))
  const notes = [
    report.fundamental.length > 0 ? (
      <>
        {g.fundamental}
        <NodeList symbols={report.fundamental.map(symbol)} />
      </>
    ) : (
      g.noFundamental
    ),
    ...(report.unfounded.length > 0
      ? [
          <>
            {g.unfounded}
            <NodeList symbols={report.unfounded.map(symbol)} />
          </>,
        ]
      : []),
    report.descent ? (
      <>
        {g.descent}
        {report.descent.map((id, k) => (
          <span key={id}>
            {k > 0 && ' ≻ '}
            {doc.tails.includes(id) ? g.tail : <NodeMath symbol={symbol(id)} />}
          </span>
        ))}
      </>
    ) : (
      g.noDescent
    ),
  ]
  return (
    <>
      <StructureHead mode="grounding" title={structureText(doc.title, t.locale)} />
      <div className="ca-gs-stage" data-full-foundations={String(report.fullFoundations)}>
        <div className="ca-gs-evidence">
          <GroundingPicture doc={doc} layout={layout} report={report} shown={shown} />
          <Legend doc={doc} layout={layout} />
        </div>
        {analysis && <Answer notes={notes}>{report.fullFoundations ? g.holds : g.fails}</Answer>}
      </div>
      {doc.priorities.length > 0 && (
        <div className="ca-gs-toggles" role="group" aria-label={g.priorities}>
          {doc.priorities.map((o) => {
            const label = structureText(o.label, t.locale) ?? o.id
            const on = shown.includes(o.id)
            return (
              <button
                key={o.id}
                type="button"
                className="ca-btn ca-btn-outline ca-gs-toggle"
                data-priority={o.id}
                data-style={o.style}
                aria-pressed={on}
                aria-label={g.showPriority(label)}
                onClick={() => setShown(on ? shown.filter((x) => x !== o.id) : [...shown, o.id])}
              >
                {label}
              </button>
            )
          })}
        </div>
      )}
      {analysis && (
        <>
          {doc.tails.length > 0 && <p className="ca-gs-note ca-small ca-muted">{g.finite}</p>}
          <Drawer>
            <GroundsList doc={doc} report={report} symbol={symbol} />
          </Drawer>
        </>
      )}
    </>
  )
}

function GroundingPicture({ doc, layout, report, shown }: { readonly doc: GroundingStructureDoc; readonly layout: GroundingLayout; readonly report: GroundingReport; readonly shown: readonly string[] }) {
  const t = useStructureMessages()
  const arrows = doc.notation === 'arrows'
  const descent = new Set(report.descent ?? [])
  return (
    <svg className="ca-ground-structure ca-gs-svg" data-notation={doc.notation} viewBox={layout.viewBox} width={layout.width} role="img" aria-label={t.grounding.figure(doc.nodes.length)}>
      <title>{structureText(doc.title, t.locale)}</title>
      <desc>{doc.sources.map((s) => [s.cite, s.pages].filter(Boolean).join(', ')).join('; ')}</desc>
      {layout.boxes.map((b) => (
        <g key={b.key} className="ca-gs-box" data-grounded={b.grounded} data-members={b.members.join(',')}>
          <path d={b.path} className="ca-gs-box-outline" />
          <path d={b.link} className="ca-gs-line" data-kind="full" />
        </g>
      ))}
      {layout.links.map((e) => (
        <g key={e.key} className="ca-gs-link" data-kind={e.kind} data-from={e.from} data-to={e.to}>
          <path d={e.path} className="ca-gs-line" data-kind={e.kind} />
          {e.head && <path d={e.head} className="ca-gs-head" />}
        </g>
      ))}
      {layout.ties
        .filter((tie) => shown.includes(tie.order))
        .map((tie) => (
          <path key={tie.key} d={tie.path} className="ca-gs-tie" data-order={tie.order} data-style={tie.style} />
        ))}
      {layout.tails.map((tail) => (
        <g key={tail.id} className="ca-gs-tail" data-tail={tail.id} data-descent={descent.has(tail.id) ? 'true' : undefined}>
          {tail.dots.map((d, k) => (
            <circle key={k} cx={d.x} cy={d.y} r={1.4} />
          ))}
        </g>
      ))}
      {layout.nodes
        .filter((n) => !n.tail)
        .map((n) => (
          <g
            key={n.id}
            className="ca-gs-node"
            data-node={n.id}
            data-fundamental={report.fundamental.includes(n.id) ? 'true' : undefined}
            data-unfounded={report.unfounded.includes(n.id) ? 'true' : undefined}
            data-descent={descent.has(n.id) ? 'true' : undefined}
          >
            {!arrows && <circle cx={n.x} cy={n.y} r={DOT_R} className="ca-gs-dot" />}
            <text x={arrows ? n.x : n.labelLeft ? n.x - n.labelGap : n.x + n.labelGap} y={arrows ? n.y + 5 : n.y - 7} textAnchor={arrows ? 'middle' : n.labelLeft ? 'end' : 'start'} className="ca-gs-name">
              <SvgSymbol symbol={n.symbol} />
            </text>
          </g>
        ))}
    </svg>
  )
}

/** Only the marks this figure uses, each with a sample stroke. */
function Legend({ doc, layout }: { readonly doc: GroundingStructureDoc; readonly layout: GroundingLayout }) {
  const t = useStructureMessages()
  const l = t.grounding.legend
  const used = new Set(layout.links.map((e) => e.kind))
  const items: [string, string][] = []
  if (used.has('arrow')) items.push(['arrow', l.arrow])
  if (used.has('full')) items.push(['full', l.full])
  if (used.has('partial')) items.push(['partial', l.partial])
  if (used.has('proper')) items.push(['proper', l.proper])
  if (layout.boxes.length > 0) items.push(['box', l.box])
  return (
    <ul className="ca-gs-legend ca-small" data-notation={doc.notation}>
      {items.map(([kind, text]) => (
        <li key={kind} data-kind={kind}>
          <svg width="26" height="10" aria-hidden="true">
            {kind === 'box' ? <rect x="1" y="1" width="24" height="8" className="ca-gs-box-outline" /> : <path d="M1 5L25 5" className="ca-gs-line" data-kind={kind === 'arrow' ? 'full' : kind} />}
          </svg>
          {text}
        </li>
      ))}
    </ul>
  )
}

function GroundsList({ doc, report, symbol }: { readonly doc: GroundingStructureDoc; readonly report: GroundingReport; readonly symbol: (id: string) => string }) {
  const t = useStructureMessages()
  const set = (ids: readonly string[]) => (
    <>
      {'{'}
      <NodeList symbols={ids.map(symbol)} />
      {'}'}
    </>
  )
  // Ground goes left, as in Dixon's and Bevan's `Γ < x`.
  const node = (x: string) => (doc.tails.includes(x) ? t.grounding.tail : <NodeMath symbol={symbol(x)} />)
  const grounded = [...new Set(doc.full.map((g) => g.grounded))]
  return (
    <div className="ca-gs-grounds">
      <p>{t.grounding.listedHeading}</p>
      <ul>
        {grounded.map((x) => (
          <li key={x} data-grounded={x}>
            {doc.full
              .filter((g) => g.grounded === x)
              .map((g, k) => (
                <span key={k}>
                  {k > 0 && '; '}
                  {set(g.by)}
                  {' < '}
                  {node(x)}
                </span>
              ))}
          </li>
        ))}
      </ul>
      <p>{t.grounding.cutHeading}</p>
      <ul>
        {[...Object.keys(report.foundations), ...report.unfounded]
          .sort((a, b) => [...doc.nodes.map((n) => n.id), ...doc.tails].indexOf(a) - [...doc.nodes.map((n) => n.id), ...doc.tails].indexOf(b))
          .map((x) => (
            <li key={x} data-cut={x} data-found={String(report.foundations[x] !== undefined)}>
              {report.foundations[x] ? (
                <>
                  {set(report.foundations[x])}
                  {' < '}
                  {node(x)}
                </>
              ) : (
                <>
                  {node(x)}
                  {t.grounding.noCut}
                  {t.none}
                </>
              )}
            </li>
          ))}
      </ul>
    </div>
  )
}
