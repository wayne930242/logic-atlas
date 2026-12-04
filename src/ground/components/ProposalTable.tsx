import { useMemo, useState } from 'react'
import type { GroundProblem } from '../engine/errors.ts'
import { groundProblemOf } from '../engine/errors.ts'
import type { PairAnalysis } from '../data/analyze.ts'
import { analyzePair } from '../data/analyze.ts'
import type { GroundText } from '../data/schema.ts'
import type { GroundCase } from '../data/case.ts'
import { premisesFor } from '../data/case.ts'
import { groundText, parseGroundJson } from '../data/load.ts'
import { useGroundMessages } from '../i18n/messages.ts'
import { PropertyGrid } from './PropertyGrid.tsx'
import { PairDetails, VerdictCell } from './PairDetails.tsx'
import { FigureHead, Headline } from './figure-frame.tsx'
import { StructurePicture } from './StructureView.tsx'
import { Segmented } from '../../components/shared/parts.tsx'
import type { GroundCommonProps, GroundDocInput } from './parts.tsx'
import { GroundProblems, GroundRoot } from './parts.tsx'
import { labelOf, proposalLabel } from './case-text.ts'

export interface ProposalTableRow {
  readonly doc: GroundDocInput
  /** The pair of names the row is about (the same name twice for self-identity). */
  readonly pair: readonly [string, string]
  /** The row's heading; default the case's title. */
  readonly label?: string
  /** Premise settings over the case's defaults. */
  readonly premises?: Readonly<Record<string, string>>
}

export interface ProposalTableProps extends GroundCommonProps {
  readonly rows: readonly ProposalTableRow[]
  /** Optional comparison with a different ontology, not a grounding clause on the original domain.
   * Each source row index maps to the row whose pair represents it under that reading. */
  readonly reading?: { readonly label: GroundText; readonly rowMap: Readonly<Partial<Record<number, number>>> }
  /** The proposals, one column each, by id; default property, weak and existence. */
  readonly proposals?: readonly string[]
}

/**
 * Cases as rows and proposals as columns: every cell is the proposal's computed verdict on the row's
 * pair with one sentence of reason. A cell opens the row's full discernibility report below the table.
 */
export function ProposalTable(props: ProposalTableProps) {
  return (
    <GroundRoot locale={props.locale} name="proposals" caption={props.caption}>
      <TableBody {...props} />
    </GroundRoot>
  )
}

type RowResult = { readonly ok: true; readonly c: GroundCase; readonly a: PairAnalysis; readonly label: string | undefined } | { readonly ok: false; readonly errors: readonly GroundProblem[] }

const DEFAULT_PROPOSALS = ['property', 'weak', 'existence'] as const

function TableBody({ rows, reading, proposals = DEFAULT_PROPOSALS }: ProposalTableProps) {
  const t = useGroundMessages()
  const [row, setRow] = useState(0)
  const [proposal, setProposal] = useState(proposals[0])
  const results = useMemo(
    () =>
      rows.map((row, k): RowResult => {
        const parsed = parseGroundJson(row.doc)
        if (!parsed.ok) return { ok: false, errors: parsed.errors.map((e) => ({ ...e, where: `rows.${k}${e.where === undefined ? '' : `.${e.where}`}` })) }
        try {
          const a = analyzePair(parsed.compiled, premisesFor(parsed.compiled, row.premises), row.pair[0], row.pair[1], proposals)
          return { ok: true, c: parsed.compiled, a, label: row.label }
        } catch (error) {
          const p = groundProblemOf(error)
          if (p === undefined) throw error
          return { ok: false, errors: [{ ...p, where: `rows.${k}` }] }
        }
      }),
    [rows, proposals],
  )
  const errors = results.flatMap((r) => (r.ok ? [] : r.errors))
  if (errors.length > 0) return <GroundProblems problems={errors} />
  const ok = results as Extract<RowResult, { ok: true }>[]
  const first = ok[0]
  const heading = (r: Extract<RowResult, { ok: true }>) => r.label ?? groundText(r.c.doc.title, t.locale) ?? r.c.doc.id
  const selected = ok[row] ?? first
  if (!selected) return <p>{t.tableCaption}: 0</p>
  const p = selected.a.proposals.find((x) => x.id === proposal) ?? selected.a.proposals[0]
  const d = selected.a.discernment
  const scope = premisesFor(selected.c, rows[ok.indexOf(selected)]?.premises).scope
  const readingCell = (k: number) => {
    const index = reading?.rowMap[k]
    if (index === undefined) return '—'
    const alternative = ok[index]
    if (!alternative) return '—'
    return <button type="button" className="ca-ground-cell" onClick={() => setRow(index)}>
      <strong>{alternative.a.discernment.same ? t.oneObject : t.twoObjects}</strong>
      <span className="ca-small ca-muted"> {heading(alternative)}</span>
    </button>
  }
  const matrix = (
    <div className="ca-ground-scroll">
      <table className="ca-ground-table ca-ground-matrix">
        <caption>{t.tableCaption}</caption>
        <thead>
          <tr>
            <th scope="col">{t.caseColumn}</th>
            {reading && <th scope="col">{groundText(reading.label, t.locale)}</th>}
            {proposals.map((id) => (
              <th key={id} scope="col">
                {first === undefined ? id : proposalLabel(first.c, id, t)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ok.map((r, k) => (
            <tr key={k} data-row={k}>
              <th scope="row">
                {heading(r)}
                {r.c.doc.description && <p className="ca-small ca-muted">{groundText(r.c.doc.description, t.locale)}</p>}
                <span className="ca-small ca-muted"> {t.pairHeading(labelOf(r.c, r.a.discernment.a, t), labelOf(r.c, r.a.discernment.b, t))}</span>
                {r.a.discernment.same && r.a.discernment.a !== r.a.discernment.b && <span> · {t.sameIndividual}</span>}
              </th>
              {reading && <td>{readingCell(k)}</td>}
              {proposals.map((id) => {
                const p = r.a.proposals.find((x) => x.id === id)
                return (
                  <td key={id} data-proposal={id} data-verdict={p?.verdict}>
                    {p === undefined ? (
                      '—'
                    ) : (
                      <button
                        type="button"
                        className="ca-ground-cell"
                        aria-pressed={r === selected && proposal === id}
                        aria-label={t.expand(heading(r), proposalLabel(r.c, id, t))}
                        onClick={() => {
                          setRow(k)
                          setProposal(id)
                        }}
                      >
                        <VerdictCell result={p} t={t} />
                      </button>
                    )}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
  return (
    <>
      <FigureHead mode="proposals" title={heading(selected)} />
      <div className="ca-ground-stage ca-ground-side" data-pair={`${d.a},${d.b}`}>
        <div className="ca-ground-evidence">
          <StructurePicture c={selected.c} highlight={[d.a, d.b]} witness={d.irreflexiveWitness} relations={p?.id === 'weak'} />
          {p?.id === 'property' && <PropertyGrid c={selected.c} names={[d.a, d.b]} scope={scope} />}
        </div>
        <Headline
          question={p && t.proposalQ(proposalLabel(selected.c, p.id, t), d.same)}
          note={
            p?.id === 'property'
              ? p.identity.holds
                ? t.counted
                : t.distinctTest
              : p?.id === 'weak' && d.irreflexiveWitness
                ? t.irreflexiveWitness(labelOf(selected.c, d.irreflexiveWitness, t))
                : p?.id === 'existence' && !d.same && p.verdict === 'explained'
                  ? t.existMeaning
                  : d.same
                    ? t.sameIndividual
                    : t.distinctIndividuals
          }
        >
          {p ? t.verdictReason(p.verdict, p.same, p.necessitationOff) : t.tableCaption}
        </Headline>
      </div>
      <div className="ca-ground-switches">
        {ok.length > 1 && (
          <Segmented label={t.caseColumn} options={ok.map((r, k) => ({ value: String(k), label: heading(r) }))} value={String(ok.indexOf(selected))} onChange={(v) => setRow(Number(v))} />
        )}
        {p && (
          <Segmented
            label={t.proposalColumn}
            options={selected.a.proposals.map((result) => ({ value: result.id, label: proposalLabel(selected.c, result.id, t) }))}
            value={p.id}
            onChange={setProposal}
          />
        )}
      </div>
      <PairDetails c={selected.c} a={selected.a} t={t} scopeAll={scope === 'all'} initial="matrix" extra={{ id: 'matrix', label: t.modes.proposals, body: matrix }} />
    </>
  )
}
