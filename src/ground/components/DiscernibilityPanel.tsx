import { useMemo, useState } from 'react'
import type { AbsoluteWitness, Discernment, RelationRow } from '../engine/discern.ts'
import { groundProblemOf } from '../engine/errors.ts'
import type { ProposalResult } from '../engine/proposals.ts'
import type { PairAnalysis } from '../data/analyze.ts'
import { analyzePair } from '../data/analyze.ts'
import type { GroundCase } from '../data/case.ts'
import type { GroundMessages } from '../i18n/messages.ts'
import { groundErrorMessage, useGroundMessages } from '../i18n/messages.ts'
import type { GroundCommonProps, GroundDocInput, GroundPresetsProp } from './parts.tsx'
import { GroundProblems, GroundRoot, PremiseSwitches, PresetBar, YesNo } from './parts.tsx'
import { labelOf, proposalLabel, resolvePresets, useGroundCase } from './case-text.ts'
import { StructurePicture } from './StructureView.tsx'
import { usePremiseState } from './use-premises.ts'

export interface DiscernibilityPanelProps extends GroundCommonProps {
  readonly doc: GroundDocInput
  /** The pair shown first (two names, possibly the same); default the first pair preset's, else the first two individuals. */
  readonly pair?: readonly [string, string]
  /** The proposals whose verdicts are listed, by id; default every proposal of the case. */
  readonly proposals?: readonly string[]
  /** The premise switches shown; default `scope` and `necessitation`. */
  readonly switches?: readonly string[]
  readonly presets?: GroundPresetsProp
  readonly initialPreset?: string
}

/**
 * One pair of individuals on a finite structure: the properties they share, the four kinds of
 * discernibility with their witnesses, which relations between them are irreflexive or reflexive on
 * the whole domain (with the counterexample), and each proposal's verdict. Click two individuals to
 * pick a pair.
 */
export function DiscernibilityPanel(props: DiscernibilityPanelProps) {
  return (
    <GroundRoot locale={props.locale} name="discern" caption={props.caption}>
      <DiscernBody {...props} />
    </GroundRoot>
  )
}

const PAIR_KINDS = ['pair'] as const

function DiscernBody(props: DiscernibilityPanelProps) {
  const loaded = useGroundCase(props.doc)
  if (!loaded.ok) return <GroundProblems problems={loaded.errors} />
  const { presets, errors } = resolvePresets(loaded.c, props.presets, PAIR_KINDS)
  if (errors.length > 0) return <GroundProblems problems={errors} />
  return <DiscernLoaded {...props} c={loaded.c} presetList={presets} />
}

function DiscernLoaded(props: DiscernibilityPanelProps & { readonly c: GroundCase; readonly presetList: ReturnType<typeof resolvePresets>['presets'] }) {
  const { c, presetList } = props
  const t = useGroundMessages()
  const state = usePremiseState(c, presetList, props.initialPreset)
  const firstPair = (): readonly [string, string] => {
    const fromPreset = (state.active ?? presetList[0])?.query
    if (props.pair !== undefined) return props.pair
    if (fromPreset?.kind === 'pair') return fromPreset.pair
    const ids = c.doc.structure.individuals.map((o) => o.id)
    return [ids[0] as string, ids[1] ?? (ids[0] as string)]
  }
  const [pair, setPair] = useState<readonly [string, string]>(firstPair)
  const shownPair = state.active?.query.kind === 'pair' ? state.active.query.pair : pair
  const result = useMemo((): { ok: true; a: PairAnalysis } | { ok: false; error: unknown } => {
    try {
      return { ok: true, a: analyzePair(c, state.premises, shownPair[0], shownPair[1], props.proposals) }
    } catch (error) {
      return { ok: false, error }
    }
  }, [c, state.premises, shownPair, props.proposals])
  if (!result.ok) {
    const p = groundProblemOf(result.error)
    if (p !== undefined) return <GroundProblems problems={[p]} />
    return <p role="alert">{groundErrorMessage(result.error, t)}</p>
  }
  const select = (id: string) => {
    setPair([shownPair[1], id])
    state.release()
  }
  return (
    <>
      <div className="ca-ground-split">
        <div className="ca-ground-figure">
          <StructurePicture c={c} highlight={shownPair} onSelect={select} />
          <p className="ca-small ca-muted">{t.pickPair}</p>
        </div>
        <PairReport c={c} a={result.a} t={t} scopeAll={state.premises.scope === 'all'} />
      </div>
      <PremiseSwitches c={c} keys={props.switches ?? ['scope', 'necessitation']} values={state.values} onChange={state.setPremise} />
      <PresetBar presets={presetList} active={state.active?.id} onPick={(p) => state.pick(p)} mismatches={state.mismatches} />
    </>
  )
}

function whoOf(c: GroundCase, d: Discernment, of: 'a' | 'b', t: GroundMessages): string {
  return labelOf(c, of === 'a' ? d.a : d.b, t)
}

function absoluteText(c: GroundCase, d: Discernment, w: AbsoluteWitness, t: GroundMessages): string {
  if (w.kind === 'property') return t.witnessProperty(labelOf(c, w.property, t), whoOf(c, d, w.of, t))
  if (w.kind === 'profile') return t.witnessProfile(labelOf(c, w.relation, t), w.direction === 'out', w.property === undefined ? undefined : labelOf(c, w.property, t), whoOf(c, d, w.of, t))
  return t.witnessStructure(w.depth)
}

/** The pair's discernibility and verdicts, as tables and lines; also the expanded cell of `ProposalTable`. */
export function PairReport({ c, a, t, scopeAll }: { readonly c: GroundCase; readonly a: PairAnalysis; readonly t: GroundMessages; readonly scopeAll: boolean }) {
  const d = a.discernment
  const nameA = labelOf(c, d.a, t)
  const nameB = labelOf(c, d.b, t)
  const props = d.properties.filter((p) => !p.haecceity || scopeAll)
  const kinds = [
    ['property', d.propertyDiscernible.holds, d.propertyDiscernible.witness === undefined ? undefined : t.witnessProperty(labelOf(c, d.propertyDiscernible.witness, t), d.properties.find((p) => p.id === d.propertyDiscernible.witness)?.a === true ? nameA : nameB)],
    ['absolute', d.absolute.holds, d.absolute.witness === undefined ? undefined : absoluteText(c, d, d.absolute.witness, t)],
    ['relative', d.relative.holds, d.relative.witness === undefined ? undefined : t.witnessRelation(labelOf(c, d.relative.witness, t))],
    ['weak', d.weak.holds, d.weak.witness === undefined ? undefined : t.witnessRelation(labelOf(c, d.weak.witness, t))],
  ] as const
  const shown = d.relations.filter((r) => r.ab || r.ba)
  return (
    <div className="ca-ground-side" data-pair={`${d.a},${d.b}`}>
      <p className="ca-ground-pair">
        <strong>{t.pairHeading(nameA, nameB)}</strong> <span className="ca-muted">{d.same ? t.sameIndividual : t.distinctIndividuals}</span>
      </p>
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
      {shown.length > 0 && <RelationTable c={c} rows={shown} t={t} nameA={nameA} nameB={nameB} />}
      <p className="ca-small" data-witness={d.irreflexiveWitness ?? ''}>
        {d.irreflexiveWitness === undefined ? t.noIrreflexiveWitness : t.irreflexiveWitness(labelOf(c, d.irreflexiveWitness, t))}
      </p>
      <ProposalVerdicts c={c} results={a.proposals} t={t} />
      <p className="ca-ground-note ca-small ca-muted">
        {t.scopeNote} {t.finiteNote}
      </p>
    </div>
  )
}

function RelationTable({ c, rows, t, nameA, nameB }: { readonly c: GroundCase; readonly rows: readonly RelationRow[]; readonly t: GroundMessages; readonly nameA: string; readonly nameB: string }) {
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
