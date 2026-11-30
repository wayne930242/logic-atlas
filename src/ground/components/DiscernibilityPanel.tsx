import { useMemo, useState } from 'react'
import { groundText } from '../data/load.ts'
import { PropertyGrid } from './PropertyGrid.tsx'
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
  const clause = state.active && proposal && expect?.clauses?.[proposal.id]
  const relationStep = initial === 'relations' || initial === 'discern'
  const names = shownPair
  const question = groundText(state.active?.test, t.locale)
  let title = d.sharesQualitative ? t.alike : t.apart
  let note = d.sharesQualitative ? t.missing : t.distinctTest
  const wantsVerdict = initial === 'verdicts' || (expect?.proposals && !focus?.includes('structure') && expect.weak === undefined)
  const identityProperty = proposal?.verdict === 'trivial' && scopeAll && d.properties.some((p) => p.haecceity && p.a !== p.b)
  if (clause && proposal) {
    const identity = clause.identity !== undefined
    const holds = (identity ? proposal.identity : proposal.distinctness).holds
    title =
      proposal.id === 'property' && !identity && state.premises.scope === 'qualitative'
        ? holds
          ? t.apart
          : t.alike
        : t.answered(holds ? t.yes : t.no, identity && proposal.id === 'property' && holds ? t.counted : holds ? t.clauseHolds : t.clauseFails)
    note = identity ? t.identityTest : t.distinctTest
  } else if (relationStep && (expect?.weak !== undefined || !expect?.proposals)) {
    title = d.weak.witness ? t.relationYes(labelOf(c, d.weak.witness, t)) : t.relationNo
    note = d.weak.holds ? t.distanceWhy : t.noIrreflexiveWitness
  } else if (proposal && wantsVerdict) {
    title = identityProperty ? t.circularIdentity(labelOf(c, d.a, t)) : t.verdictReason(proposal.verdict, proposal.same, proposal.necessitationOff)
    note = identityProperty
      ? t.assumesName
      : proposal.id === 'property'
        ? proposal.identity.holds
          ? t.counted
          : t.distinctTest
        : proposal.id === 'weak' && !d.irreflexiveWitness
          ? t.noIrreflexiveWitness
          : t.scopeNote
  }
  const switches = props.switches ?? ['scope', 'necessitation']
  const controls = (
    <PremiseSwitches
      c={c}
      keys={switches}
      values={state.values}
      preset={state.active}
      onChange={(key, value) => {
        setPair(shownPair)
        setEditedPreset(topic)
        state.setPremise(key, value)
      }}
    />
  )
  const extra = switches.length ? { id: 'controls', label: t.premisesHeading, body: controls } : undefined
  return (
    <>
      <FigureHead mode="discern" title={t.pairHeading(labelOf(c, d.a, t), labelOf(c, d.b, t))} />
      <div className="ca-ground-stage ca-ground-side" data-pair={`${d.a},${d.b}`}>
        <div className="ca-ground-evidence">
          <StructurePicture c={c} highlight={shownPair} onSelect={select} relations={relationStep} witness={d.irreflexiveWitness ?? d.weak.witness} />
          {!relationStep && <PropertyGrid c={c} names={names} scope={state.premises.scope} onlyHaecceities={identityProperty} />}
        </div>
        <Headline
          question={question ?? (relationStep && !wantsVerdict ? t.relationQ : wantsVerdict && proposal ? t.proposalQ(proposalLabel(c, proposal.id, t), d.same) : t.propertyQ)}
          note={note}
        >
          {title}
        </Headline>
      </div>
      <PresetBar
        presets={presetList}
        active={state.active?.id}
        onPick={(p) => {
          if (p.query.kind === 'pair') setPair(p.query.pair)
          state.pick(p)
        }}
        mismatches={state.mismatches}
      />
      <PairDetails step={topic?.id} c={c} a={a} t={t} scopeAll={scopeAll} extra={extra} initial={initial} />
    </>
  )
}
