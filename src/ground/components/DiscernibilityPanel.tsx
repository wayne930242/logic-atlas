import { useMemo, useState } from 'react'
import { PairDetails } from './PairDetails.tsx'
import { groundProblemOf } from '../engine/errors.ts'
import type { PairAnalysis } from '../data/analyze.ts'
import { analyzePair } from '../data/analyze.ts'
import type { GroundCase } from '../data/case.ts'
import type { PairExpect, Section } from '../data/schema.ts'
import { FigureHead, Headline } from './figure-frame.tsx'
import { groundErrorMessage, useGroundMessages } from '../i18n/messages.ts'
import type { GroundCommonProps, GroundDocInput, GroundPresetsProp } from './parts.tsx'
import { GroundProblems, GroundRoot, PremiseSwitches, PresetBar } from './parts.tsx'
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
  /** Focus order; the first applicable detail opens in the drawer. An active preset takes precedence. */
  readonly show?: readonly Section[]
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
  // Editing a premise leaves its question on screen, but not the preset's checkmark.
  const [editedPreset, setEditedPreset] = useState<typeof state.active>()
  const topic = state.active ?? (props.show === undefined ? editedPreset : undefined)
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
    setEditedPreset(undefined)
    state.release()
  }
  const focus = topic?.show ?? props.show
  const initial = focus?.find((s) => s !== 'structure')
  const scopeAll = state.premises.scope === 'all'
  const a = result.a
  const d = a.discernment
  const expect = topic?.expect as PairExpect | undefined
  const proposal = a.proposals.find((p) => expect?.proposals?.[p.id] !== undefined || expect?.clauses?.[p.id] !== undefined) ?? a.proposals[0]
  const clause = proposal && expect?.clauses?.[proposal.id]
  let title = d.sharesQualitative ? t.sharesAll : t.sharesNotAll
  let note = d.same ? t.sameIndividual : t.distinctIndividuals
  if (clause && proposal) {
    const identity = clause.identity !== undefined
    title = t.answered(identity ? t.identityClause : t.distinctnessClause, (identity ? proposal.identity : proposal.distinctness).holds ? t.clauseHolds : t.clauseFails)
    note = proposalLabel(c, proposal.id, t)
  } else if ((initial === 'relations' || initial === 'discern' || expect?.weak !== undefined) && (expect?.weak !== undefined || !expect?.proposals)) {
    title = t.answered(t.discernKinds.weak, d.weak.holds ? t.yes : t.no)
    if (d.weak.witness) note = t.witnessRelation(labelOf(c, d.weak.witness, t))
    else if (!d.irreflexiveWitness) note = t.noIrreflexiveWitness
  } else if (proposal && (initial === 'verdicts' || (expect?.proposals && !focus?.includes('structure')))) {
    title = t.answered(proposalLabel(c, proposal.id, t), t.verdict[proposal.verdict])
    note = t.verdictReason(proposal.verdict, proposal.same, proposal.necessitationOff)
  }
  const switches = props.switches ?? ['scope', 'necessitation']
  const controls = (
    <PremiseSwitches
      c={c}
      keys={switches}
      values={state.values}
      onChange={(key, value) => {
        setPair(shownPair)
        setEditedPreset(topic)
        state.setPremise(key, value)
      }}
    />
  )
  const extra = switches.length && !focus?.includes('controls') ? { id: 'controls', label: t.premisesHeading, body: controls } : undefined
  return (
    <>
      <FigureHead mode="discern" title={t.pairHeading(labelOf(c, d.a, t), labelOf(c, d.b, t))} />
      <div className="ca-ground-stage ca-ground-side" data-pair={`${d.a},${d.b}`}>
        <StructurePicture c={c} highlight={shownPair} onSelect={select} witness={d.irreflexiveWitness ?? d.weak.witness} haecceities={scopeAll} />
        <Headline note={note}>{title}</Headline>
      </div>
      {focus?.includes('controls') && controls}
      <PresetBar
        presets={presetList}
        active={state.active?.id}
        onPick={(p) => {
          if (p.query.kind === 'pair') setPair(p.query.pair)
          state.pick(p)
        }}
        mismatches={state.mismatches}
      />
      <PairDetails key={`${topic?.id ?? ''}:${initial ?? ''}`} c={c} a={a} t={t} scopeAll={scopeAll} extra={extra} initial={initial} />
    </>
  )
}
