import type { KeyboardEvent } from 'react'
import { useMemo, useState } from 'react'
import { checkStructureExpectations, parthoodModel, structureText } from '../data/load.ts'
import type { PairPreset, ParthoodModelDoc } from '../data/schema.ts'
import { structureProblem } from '../data/problems.ts'
import { analyzeParthood, parthoodPair } from '../engine/parthood.ts'
import { useStructureMessages } from '../i18n/messages.ts'
import type { StructureCommonProps, StructureDocInput } from './frame.tsx'
import { Answer, Drawer, StructureHead, StructureProblems, StructureRoot, SvgSymbol } from './frame.tsx'
import { useStructureDoc } from './use-structure-doc.ts'
import { HASSE_DOT, hasseLayout } from './hasse-layout.ts'

export interface ParthoodViewProps extends StructureCommonProps {
  /** A `parthood-model` document (value or JSON text), e.g. `getStructureCase("parthood-mutual")`. */
  readonly doc: StructureDocInput
  /** The pair shown first; default the first preset's, else the first two individuals. */
  readonly pair?: readonly [string, string]
  /** The presets shown: all (default), none, or these ids in this order. */
  readonly presets?: boolean | readonly string[]
  readonly initialPreset?: string
}

/**
 * A finite parthood model as a Hasse diagram (Varzi, SEP "Mereology", Figs 2–3, 6) and, for a pair, the
 * parthood proposal's verdict (Shumener, "Identity", 2020): [x = y] grounded in [Pxy], [Pyx]; [x ≠ y]
 * in [¬Pxy] or [¬Pyx]. It also says whether P is antisymmetric (with the mutual pair when not) and
 * which individuals are atoms. Click two individuals to pick a pair.
 */
export function ParthoodView(props: ParthoodViewProps) {
  return (
    <StructureRoot locale={props.locale} name="parthood" caption={props.caption}>
      <Body {...props} />
    </StructureRoot>
  )
}

function Body(props: ParthoodViewProps) {
  const loaded = useStructureDoc(props.doc, 'parthood-model')
  if (!loaded.ok) return <StructureProblems problems={loaded.errors} />
  const doc = loaded.doc
  const ids = props.presets === undefined || props.presets === true ? doc.presets.map((p) => p.id) : props.presets === false ? [] : props.presets
  const missing = ids.filter((id) => !doc.presets.some((p) => p.id === id))
  if (missing.length > 0) return <StructureProblems problems={missing.map((id) => structureProblem('unknown-preset', { id }, 'presets'))} />
  const presets = ids.map((id) => doc.presets.find((p) => p.id === id) as PairPreset)
  return <Loaded {...props} doc={doc} presetList={presets} />
}

function Loaded({ doc, presetList, pair, initialPreset, analysis = true }: Omit<ParthoodViewProps, 'doc'> & { readonly doc: ParthoodModelDoc; readonly presetList: readonly PairPreset[] }) {
  const t = useStructureMessages()
  const tp = t.parthood
  const model = useMemo(() => parthoodModel(doc), [doc])
  const report = useMemo(() => analyzeParthood(model), [model])
  const locale = t.locale
  const word = useMemo(() => {
    const words = new Map(doc.individuals.map((o) => [o.id, structureText(o.label, locale)]))
    return (id: string) => words.get(id)
  }, [doc, locale])
  const layout = useMemo(() => hasseLayout(doc, report, word), [doc, report, word])
  const [active, setActive] = useState<string | undefined>(() => initialPreset ?? (pair === undefined ? presetList[0]?.id : undefined))
  const preset = presetList.find((p) => p.id === active)
  const [chosen, setChosen] = useState<readonly [string, string]>(() => pair ?? preset?.pair ?? [model.individuals[0] as string, (model.individuals[1] ?? model.individuals[0]) as string])
  const shown = preset?.pair ?? chosen
  const [a, b] = shown
  const same = a === b
  const p = parthoodPair(model, a, b)
  const name = (id: string) => word(id) ?? doc.individuals.find((o) => o.id === id)?.symbol ?? id
  const mismatches = !analysis || preset === undefined ? undefined : checkStructureExpectations({ ...doc, presets: [preset], expect: undefined })
  const explanation = mismatches?.length === 0 ? structureText(preset?.explanation, locale) : undefined
  const notes = [
    explanation ?? (same ? tp.self(name(a), p.aInB) : tp.relation(name(a), name(b), p.aInB, p.bInA)),
    ...(same ? [] : [p.overlap ? `${tp.shared}${t.list(p.shared.map(name))}` : tp.noShared]),
    report.antisymmetry.holds ? tp.antisymmetric : tp.notAntisymmetric(name(report.antisymmetry.witness[0] as string), name(report.antisymmetry.witness[1] as string)),
    report.atoms.length > 0 ? `${tp.atoms}${t.list(report.atoms.map(name))}` : tp.noAtoms,
  ]
  const select = (id: string) => {
    setChosen([shown[1], id])
    setActive(undefined)
  }
  const key = (id: string) => (e: KeyboardEvent<SVGGElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      select(id)
    }
  }
  return (
    <>
      <StructureHead mode="parthood" title={structureText(doc.title, t.locale)} />
      <div className="ca-gs-stage" data-pair={`${a},${b}`} data-verdict={p.verdict}>
        <div className="ca-gs-evidence">
          <svg className="ca-ground-structure ca-gs-svg" viewBox={layout.viewBox} width={layout.width} role="group" aria-label={tp.figure(doc.individuals.length)}>
            <title>{structureText(doc.title, t.locale)}</title>
            <desc>{doc.sources.map((s) => [s.cite, s.pages].filter(Boolean).join(', ')).join('; ')}</desc>
            {layout.lines.map((l) => (
              <path key={l.key} d={l.path} className="ca-gs-line ca-gs-part" data-kind={l.kind} data-lower={l.lower} data-upper={l.upper} />
            ))}
            {layout.ellipses.map((e) => (
              <g key={e.id} className="ca-gs-tail" data-continues={e.id}>
                {e.dots.map((d, k) => (
                  <circle key={k} cx={d.x} cy={d.y} r={1.4} />
                ))}
              </g>
            ))}
            {layout.nodes.map((n) => (
              <g
                key={n.id}
                className="ca-gs-node"
                data-node={n.id}
                data-atom={report.atoms.includes(n.id) ? 'true' : undefined}
                data-highlight={shown.includes(n.id) ? 'true' : undefined}
                role="button"
                tabIndex={0}
                aria-label={tp.selectIndividual(name(n.id))}
                aria-pressed={shown.includes(n.id)}
                onClick={() => select(n.id)}
                onKeyDown={key(n.id)}
              >
                <circle cx={n.x} cy={n.y} r={HASSE_DOT + 7} className="ca-gs-hit" />
                <circle cx={n.x} cy={n.y} r={HASSE_DOT} className="ca-gs-dot" />
                <text x={n.labelLeft ? n.x - 13 : n.x + 13} y={n.y - 7} textAnchor={n.labelLeft ? 'end' : 'start'} className={n.symbol ? 'ca-gs-name ca-gs-italic' : 'ca-gs-name'}>
                  {n.symbol ? <SvgSymbol symbol={n.symbol} /> : n.word}
                </text>
              </g>
            ))}
          </svg>
          <p className="ca-gs-legend ca-small">
            {tp.legend}
            {doc.continues.length > 0 && ` ${tp.continues}`}
          </p>
        </div>
        {analysis && <Answer notes={notes}>{tp.verdict(p.verdict, same)}</Answer>}
      </div>
      {presetList.length > 0 && (
        <div className="ca-gs-presets">
          <div className="ca-gs-toggles" role="group" aria-label={t.presetsHeading}>
            {presetList.map((q) => (
              <button key={q.id} type="button" className="ca-btn ca-btn-outline" data-preset={q.id} aria-pressed={q.id === active} onClick={() => setActive(q.id)}>
                {structureText(q.label, t.locale)}
              </button>
            ))}
          </div>
          {mismatches !== undefined && (
            <p className="ca-gs-preset-check ca-small" data-ok={String(mismatches.length === 0)} hidden={mismatches.length === 0} role="status">
              {t.presetMismatch}
            </p>
          )}
        </div>
      )}
      {analysis && (
        <Drawer>
          <p>{tp.partsHeading}</p>
          <ul className="ca-gs-parts">
            {model.individuals.map((x) => (
              <li key={x} data-whole={x}>
                {tp.partsOf(
                  name(x),
                  t.list(report.relation.pairs.filter(([, w]) => w === x).map(([part]) => name(part))) || t.none,
                )}
              </li>
            ))}
          </ul>
          <p>{tp.linesHeading}</p>
          <ul>
            {report.reduction.covers.map(([part, whole]) => (
              <li key={`${part}-${whole}`}>{`${name(part)} < ${name(whole)}`}</li>
            ))}
            {report.reduction.mutual.map(([x, y]) => (
              <li key={`${x}-${y}`}>{`${name(x)} ↔ ${name(y)}`}</li>
            ))}
          </ul>
        </Drawer>
      )}
    </>
  )
}
