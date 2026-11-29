import { Fragment, useMemo, useState } from 'react'
import type { GroundProblem } from '../engine/errors.ts'
import { groundProblemOf } from '../engine/errors.ts'
import type { PairAnalysis } from '../data/analyze.ts'
import { analyzePair } from '../data/analyze.ts'
import type { GroundCase } from '../data/case.ts'
import { premisesFor } from '../data/case.ts'
import { groundText, parseGroundJson } from '../data/load.ts'
import { useGroundMessages } from '../i18n/messages.ts'
import { PairReport, VerdictCell } from './DiscernibilityPanel.tsx'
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

function TableBody({ rows, proposals = DEFAULT_PROPOSALS }: ProposalTableProps) {
  const t = useGroundMessages()
  const [open, setOpen] = useState<string | undefined>(undefined)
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
  const opened = open === undefined ? undefined : ok[Number(open.split(':')[0])]
  return (
    <>
      <div className="ca-ground-scroll">
        <table className="ca-ground-table ca-ground-matrix">
          <caption>{t.tableCaption}</caption>
          <thead>
            <tr>
              <th scope="col">{t.caseColumn}</th>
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
                  <span className="ca-small ca-muted"> {t.pairHeading(labelOf(r.c, r.a.discernment.a, t), labelOf(r.c, r.a.discernment.b, t))}</span>
                </th>
                {proposals.map((id) => {
                  const p = r.a.proposals.find((x) => x.id === id)
                  const key = `${k}:${id}`
                  return (
                    <td key={id} data-proposal={id} data-verdict={p?.verdict}>
                      {p === undefined ? (
                        '—'
                      ) : (
                        <button type="button" className="ca-ground-cell" aria-expanded={open === key} aria-label={t.expand(heading(r), proposalLabel(r.c, id, t))} onClick={() => setOpen(open === key ? undefined : key)}>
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
      {opened !== undefined && (
        <Fragment key={open}>
          <PairReport c={opened.c} a={opened.a} t={t} scopeAll={false} />
        </Fragment>
      )}
    </>
  )
}
