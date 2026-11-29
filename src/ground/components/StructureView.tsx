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
  if (!loaded.ok) return <GroundProblems problems={loaded.errors} />
  return <StructurePicture c={loaded.c} highlight={highlight} />
}

export interface StructurePictureProps {
  readonly c: GroundCase
  readonly highlight?: readonly string[]
  /** Makes each individual a button. */
  readonly onSelect?: (id: string) => void
}

/** The picture itself, for figures that already hold a compiled case. */
export function StructurePicture({ c, highlight, onSelect }: StructurePictureProps) {
  const t = useGroundMessages()
  const s = c.doc.structure
  const layout = layoutStructure({
    individuals: s.individuals.map((o) => ({
      id: o.id,
      symbol: o.symbol ?? o.id,
      name: groundText(o.label, t.locale) ?? o.id,
      properties: c.structure.properties
        .filter((p) => p.haecceityOf === undefined && p.extension.includes(o.id))
        .map((p) => ({ label: labelOf(c, p.id, t), qualitative: p.qualitative })),
    })),
    relations: c.structure.relations.map((r) => ({ id: r.id, symbol: s.relations.find((x) => x.id === r.id)?.symbol ?? r.id, label: t.relationLabel(s.relations.find((x) => x.id === r.id)?.symbol ?? r.id, labelOf(c, r.id, t)), pairs: r.pairs })),
  })
  const key = (id: string) => (e: KeyboardEvent<SVGGElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      onSelect?.(id)
    }
  }
  return (
    <svg className="ca-ground-structure" viewBox={layout.viewBox} width={layout.width} role="group" aria-label={t.structure(s.individuals.length)}>
      <g aria-hidden="true">
        {layout.edges.map((e) => (
          <g key={e.key} className="ca-ground-edge" data-relation={e.relation} data-from={e.from} data-to={e.to}>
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
          data-highlight={highlight?.includes(o.id) === true ? 'true' : undefined}
          role={onSelect === undefined ? 'img' : 'button'}
          tabIndex={onSelect === undefined ? undefined : 0}
          aria-label={onSelect === undefined ? t.individual(o.name, o.lines.map((l) => l.text)) : t.selectIndividual(o.name)}
          aria-pressed={onSelect === undefined ? undefined : highlight?.includes(o.id) === true}
          onClick={onSelect === undefined ? undefined : () => onSelect(o.id)}
          onKeyDown={onSelect === undefined ? undefined : key(o.id)}
        >
          <circle cx={o.cx} cy={o.cy} r={DISC_R} className="ca-ground-disc" />
          <text x={o.cx} y={o.cy + 5} textAnchor="middle" className="ca-ground-symbol">
            {o.symbol}
          </text>
          <text x={o.cx} y={o.cy + DISC_R + 16} textAnchor="middle" className="ca-ground-name">
            {o.name}
          </text>
          {o.lines.map((l) => (
            <g key={l.text} className="ca-ground-prop" data-qualitative={l.qualitative ? 'true' : 'false'}>
              {!l.qualitative && <rect x={o.cx - l.w / 2} y={l.y - 12} width={l.w} height={16} rx="2" />}
              <text x={o.cx} y={l.y} textAnchor="middle">
                {l.text}
              </text>
            </g>
          ))}
        </g>
      ))}
    </svg>
  )
}
