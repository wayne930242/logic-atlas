import { PropertyGrid } from './PropertyGrid.tsx'
import { checkRelation } from '../../logic/relations.ts'
import { finiteRelation, referent } from '../../logic/structure.ts'
import { Computation, FigureHead, Headline } from './figure-frame.tsx'
import type { KeyboardEvent } from 'react'
import { groundText } from '../data/load.ts'
import type { GroundCase } from '../data/case.ts'
import { useGroundMessages } from '../i18n/messages.ts'
import type { GroundCommonProps, GroundDocInput } from './parts.tsx'
import { GroundProblems, GroundRoot } from './parts.tsx'
import { labelOf, useGroundCase } from './case-text.ts'
import { DISC_R, layoutStructure } from './structure-layout.ts'

export interface StructureViewProps extends GroundCommonProps {
  /** A `ground-case` document (value or JSON text), e.g. `getGroundCase("black-spheres-2mi")`. */
  readonly doc: GroundDocInput
  /** Individuals drawn emphasised (the pair a figure is about). */
  readonly highlight?: readonly string[]
}

/**
 * A case's structure: individuals as discs with their names and properties (non-qualitative ones in
 * a dashed box), relations as edges labelled on the line. It draws the structure only; it judges nothing.
 */
export function StructureView(props: StructureViewProps) {
  return (
    <GroundRoot locale={props.locale} name="structure" caption={props.caption}>
      <StructureBody {...props} />
    </GroundRoot>
  )
}

function StructureBody({ doc, highlight }: StructureViewProps) {
  const loaded = useGroundCase(doc)
  const t = useGroundMessages()
  if (!loaded.ok) return <GroundProblems problems={loaded.errors} />
  const c = loaded.c
  return (
    <>
      <FigureHead mode="structure" />
      <div className="ca-ground-stage">
        <div className="ca-ground-evidence">
          <StructurePicture c={c} highlight={highlight} />
          <PropertyGrid c={c} names={c.structure.individuals} scope="nonhaecceitistic" />
        </div>
        <Headline note={t.structure(c.structure.individuals.length)}>{groundText(c.doc.title, t.locale)}</Headline>
      </div>
      <Computation modes={[{ id: 'relations', label: t.relationLegend, body: <RelationList c={c} /> }]} />
    </>
  )
}

export function RelationList({ c }: { readonly c: GroundCase }) {
  const t = useGroundMessages()
  return (
    <ul>
      {c.structure.relations.map((r) => (
        <li key={r.id}>
          {labelOf(c, r.id, t)}: {r.pairs.map((pair) => `(${pair.map((id) => labelOf(c, id, t)).join(', ')})`).join(', ') || '∅'}
        </li>
      ))}
    </ul>
  )
}

export interface StructurePictureProps {
  readonly c: GroundCase
  readonly highlight?: readonly string[]
  readonly witness?: string
  readonly relations?: boolean
  /** Makes each individual a button. */
  readonly onSelect?: (id: string) => void
}

/** The picture itself, for figures that already hold a compiled case. */
export function StructurePicture({ c, highlight, onSelect, witness, relations = true }: StructurePictureProps) {
  const t = useGroundMessages()
  const s = c.doc.structure
  const pair = (highlight ?? (c.structure.individuals.length === 2 ? c.structure.individuals : [])).map((id) => referent(c.structure, id) ?? id)
  const layout = layoutStructure({
    individuals: s.individuals.map((o) => ({
      id: o.id,
      name: labelOf(c, o.id, t),
    })),
    relations: (relations ? c.structure.relations : []).map((r) => {
      const name = labelOf(c, r.id, t)
      const fr = finiteRelation(c.structure, r)
      const status = checkRelation(fr, 'irreflexive').holds ? t.irreflexive : checkRelation(fr, 'reflexive').holds ? t.reflexive : t.neither
      return { id: r.id, symbol: status, label: `${name} · ${status}`, pairs: r.pairs }
    }),
  })
  const key = (id: string) => (e: KeyboardEvent<SVGGElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      onSelect?.(id)
    }
  }
  return (
    <svg className="ca-ground-structure" viewBox={layout.viewBox} width={layout.width} role="group" aria-label={t.structure(s.individuals.length)}>
      <title>{groundText(c.doc.title, t.locale)}</title>
      <desc>{c.doc.sources.map((s) => [s.cite, s.pages].filter(Boolean).join(', ')).join('; ')}</desc>
      <g>
        {layout.edges.map((e) => (
          <g
            key={e.key}
            className="ca-ground-edge"
            data-witness={witness === e.relation && pair.includes(e.from) && pair.includes(e.to) ? 'true' : undefined}
            data-relation={e.relation}
            data-from={e.from}
            data-to={e.to}
          >
            <path d={e.path} fill="none" />
            {e.heads.map((h, i) => (
              <path key={i} d={h} className="ca-ground-head" />
            ))}
          </g>
        ))}
        {layout.edges.map((e) => (
          <g key={`${e.key}-label`} className="ca-ground-edge-label">
            <rect x={e.label.x - e.label.w / 2} y={e.label.y - 9} width={e.label.w} height={18} rx="9" />
            <text x={e.label.x} y={e.label.y + 4} textAnchor="middle">
              {e.label.text}
            </text>
          </g>
        ))}
      </g>
      {layout.individuals.map((o) => (
        <g
          key={o.id}
          className="ca-ground-individual"
          data-individual={o.id}
          data-highlight={highlight && pair.includes(o.id) ? 'true' : undefined}
          role={onSelect === undefined ? 'img' : 'button'}
          tabIndex={onSelect === undefined ? undefined : 0}
          aria-label={onSelect ? t.selectIndividual(o.name) : o.name}
          aria-pressed={onSelect === undefined ? undefined : pair.includes(o.id)}
          onClick={onSelect === undefined ? undefined : () => onSelect(o.id)}
          onKeyDown={onSelect === undefined ? undefined : key(o.id)}
        >
          <circle cx={o.cx} cy={o.cy} r={DISC_R} className="ca-ground-disc" />
          <text x={o.cx} y={o.cy + DISC_R + 16} textAnchor="middle" className="ca-ground-name">
            {o.name}
          </text>
        </g>
      ))}
    </svg>
  )
}
