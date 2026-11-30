import type { PairAnalysis } from '../data/analyze.ts'
import type { GroundCase } from '../data/case.ts'
import type { AbsoluteWitness, Discernment, RelationRow } from '../engine/discern.ts'
import type { ProposalResult } from '../engine/proposals.ts'
import type { GroundMessages } from '../i18n/messages.ts'
import { labelOf, proposalLabel } from './case-text.ts'
import { YesNo } from './parts.tsx'
import { Computation, type DetailMode } from './figure-frame.tsx'

function whoOf(c: GroundCase, d: Discernment, of: 'a' | 'b', t: GroundMessages): string {
  return labelOf(c, of === 'a' ? d.a : d.b, t)
}

function absoluteText(c: GroundCase, d: Discernment, w: AbsoluteWitness, t: GroundMessages): string {
  if (w.kind === 'property') return t.witnessProperty(labelOf(c, w.property, t), whoOf(c, d, w.of, t))
  if (w.kind === 'profile') return t.witnessProfile(labelOf(c, w.relation, t), w.direction === 'out', w.property === undefined ? undefined : labelOf(c, w.property, t), whoOf(c, d, w.of, t))
  return t.witnessStructure(w.depth)
}

/** Shared detail modes for a selected pair or comparison cell. */
export function PairDetails({
  c,
  a,
  t,
  scopeAll,
  initial,
  extra,
}: {
  readonly c: GroundCase
  readonly a: PairAnalysis
  readonly t: GroundMessages
  readonly scopeAll: boolean
  readonly initial?: string
  readonly extra?: DetailMode
}) {
  const modes = pairModes(c, a, t, scopeAll)
  if (extra) modes.push(extra)
  return <Computation modes={modes} initial={initial} />
}

function pairModes(c: GroundCase, a: PairAnalysis, t: GroundMessages, scopeAll: boolean): DetailMode[] {
  const d = a.discernment
  const nameA = labelOf(c, d.a, t)
  const nameB = labelOf(c, d.b, t)
  const props = d.properties.filter((p) => !p.haecceity || scopeAll)
  const kinds = [
    [
      'property',
      d.propertyDiscernible.holds,
      d.propertyDiscernible.witness === undefined
        ? undefined
        : t.witnessProperty(labelOf(c, d.propertyDiscernible.witness, t), d.properties.find((p) => p.id === d.propertyDiscernible.witness)?.a === true ? nameA : nameB),
    ],
    ['absolute', d.absolute.holds, d.absolute.witness === undefined ? undefined : absoluteText(c, d, d.absolute.witness, t)],
    ['relative', d.relative.holds, d.relative.witness === undefined ? undefined : t.witnessRelation(labelOf(c, d.relative.witness, t))],
    ['weak', d.weak.holds, d.weak.witness === undefined ? undefined : t.witnessRelation(labelOf(c, d.weak.witness, t))],
  ] as const
  const shown = d.relations.filter((r) => r.ab || r.ba)
  return [
    {
      id: 'properties',
      label: t.propertiesHeading,
      body: (
        <>
          <div className="ca-ground-scroll">
            <table className="ca-ground-table" data-table="properties">
              <caption>{t.propertiesHeading}</caption>
              <thead>
                <tr>
                  <th scope="col">{t.propertyColumn}</th>
                  <th scope="col">{t.kindColumn}</th>
                  <th scope="col">{nameA}</th>
                  <th scope="col">{nameB}</th>
                </tr>
              </thead>
              <tbody>
                {props.map((p) => (
                  <tr key={p.id} data-property={p.id} data-differs={p.a !== p.b ? 'true' : undefined}>
                    <th scope="row">{labelOf(c, p.id, t)}</th>
                    <td>{p.haecceity ? t.haecceity : p.qualitative ? t.qualitative : t.nonQualitative}</td>
                    <td>
                      <YesNo value={p.a} />
                    </td>
                    <td>
                      <YesNo value={p.b} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="ca-small" data-shares={d.sharesQualitative ? 'true' : 'false'}>
            {d.sharesQualitative ? t.sharesAll : t.sharesNotAll}
          </p>
        </>
      ),
    },
    {
      id: 'discern',
      label: t.discernHeading,
      body: (
        <dl className="ca-ground-kinds" aria-label={t.discernHeading}>
          {kinds.map(([kind, holds, witness]) => (
            <div key={kind} data-kind={kind} data-holds={holds ? 'true' : 'false'}>
              <dt>{t.discernKinds[kind]}</dt>
              <dd>
                <YesNo value={holds} />
                {witness !== undefined && <span className="ca-muted"> {witness}</span>}
              </dd>
            </div>
          ))}
        </dl>
      ),
    },
    {
      id: 'relations',
      label: t.relationLegend,
      body: (
        <>
          {shown.length > 0 && <RelationTable c={c} rows={shown} t={t} nameA={nameA} nameB={nameB} />}
          <p className="ca-small" data-witness={d.irreflexiveWitness ?? ''}>
            {d.irreflexiveWitness === undefined ? t.noIrreflexiveWitness : t.irreflexiveWitness(labelOf(c, d.irreflexiveWitness, t))}
          </p>
        </>
      ),
    },
    {
      id: 'verdicts',
      label: t.proposalsHeading,
      body: (
        <>
          <ProposalVerdicts c={c} results={a.proposals} t={t} />
          <p className="ca-ground-note ca-small ca-muted">
            {t.scopeNote} {t.finiteNote}
          </p>
        </>
      ),
    },
  ]
}

function RelationTable({
  c,
  rows,
  t,
  nameA,
  nameB,
}: {
  readonly c: GroundCase
  readonly rows: readonly RelationRow[]
  readonly t: GroundMessages
  readonly nameA: string
  readonly nameB: string
}) {
  const sym = (id: string) => c.doc.structure.relations.find((r) => r.id === id)?.symbol ?? id
  const check = (r: RelationRow, which: 'irreflexive' | 'reflexive') => {
    const v = r[which]
    if (v.holds) return t.checkHolds
    const who = labelOf(c, v.witness[0] as string, t)
    return which === 'irreflexive' ? t.checkFails(who) : t.checkFailsReflexive(who)
  }
  return (
    <div className="ca-ground-scroll">
      <table className="ca-ground-table" data-table="relations">
        <caption>{t.relationsHeading}</caption>
        <thead>
          <tr>
            <th scope="col">{t.relationColumn}</th>
            <th scope="col" title={t.woerner}>{`R(${nameA}, ${nameB})`}</th>
            <th scope="col">{`R(${nameB}, ${nameA})`}</th>
            <th scope="col">{`¬R(${nameA}, ${nameA})`}</th>
            <th scope="col">{`¬R(${nameB}, ${nameB})`}</th>
            <th scope="col">{t.irreflexiveCheck}</th>
            <th scope="col">{t.reflexiveCheck}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} data-relation={r.id} data-irreflexive={r.irreflexive.holds ? 'true' : 'false'}>
              <th scope="row">{t.relationLabel(sym(r.id), labelOf(c, r.id, t))}</th>
              {[r.ab, r.ba, r.notAa, r.notBb].map((v, i) => (
                <td key={i}>
                  <YesNo value={v} />
                </td>
              ))}
              <td>{check(r, 'irreflexive')}</td>
              <td>{check(r, 'reflexive')}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function ProposalVerdicts({ c, results, t }: { readonly c: GroundCase; readonly results: readonly ProposalResult[]; readonly t: GroundMessages }) {
  return (
    <div className="ca-ground-scroll">
      <table className="ca-ground-table" data-table="proposals">
        <caption>{t.proposalsHeading}</caption>
        <thead>
          <tr>
            <th scope="col">{t.proposalColumn}</th>
            <th scope="col">{t.identityClause}</th>
            <th scope="col">{t.distinctnessClause}</th>
            <th scope="col">{t.verdictColumn}</th>
          </tr>
        </thead>
        <tbody>
          {results.map((p) => (
            <tr key={p.id} data-proposal={p.id} data-verdict={p.verdict}>
              <th scope="row">{proposalLabel(c, p.id, t)}</th>
              <td>{p.identity.holds ? t.clauseHolds : t.clauseFails}</td>
              <td>{p.distinctness.holds ? t.clauseHolds : t.clauseFails}</td>
              <td>
                <VerdictCell result={p} t={t} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** A verdict and the one sentence that gives its reason. */
export function VerdictCell({ result, t }: { readonly result: ProposalResult; readonly t: GroundMessages }) {
  return (
    <span className="ca-ground-verdict" data-verdict={result.verdict}>
      <strong>{t.verdict[result.verdict]}</strong>
      <span className="ca-small ca-muted"> {t.verdictReason(result.verdict, result.same, result.necessitationOff)}</span>
    </span>
  )
}
