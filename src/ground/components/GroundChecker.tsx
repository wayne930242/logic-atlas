import { useMemo, useState } from 'react'
import { groundProblemOf } from '../engine/errors.ts'
import type { ChainRow } from '../engine/closure.ts'
import type { GroundSet } from '../engine/facts.ts'
import type { Symbols } from '../engine/print.ts'
import { printFact } from '../engine/print.ts'
import type { GroundAnalysis } from '../data/analyze.ts'
import { analyzeGround } from '../data/analyze.ts'
import type { GroundCase } from '../data/case.ts'
import type { GroundPreset } from '../data/schema.ts'
import type { GroundMessages } from '../i18n/messages.ts'
import { groundErrorMessage, useGroundMessages } from '../i18n/messages.ts'
import type { GroundCommonProps, GroundDocInput, GroundPresetsProp } from './parts.tsx'
import { FactMath, GroundProblems, GroundRoot, PremiseSwitches, PresetBar } from './parts.tsx'
import { caseSymbols, claimLabel, resolvePresets, useGroundCase } from './case-text.ts'
import { Computation, FigureHead, Headline } from './figure-frame.tsx'
import { groundText } from '../data/load.ts'
import { RelationList, StructurePicture } from './StructureView.tsx'
import { usePremiseState } from './use-premises.ts'

export interface GroundCheckerProps extends GroundCommonProps {
  readonly doc: GroundDocInput
  /** The fact checked, a closed formula; default the case's first target. */
  readonly target?: string
  /** The premise switches shown, in order; default the case's `switches`, else every definition and claim with equivalents, transitivity and existence. */
  readonly switches?: readonly string[]
  readonly presets?: GroundPresetsProp
  readonly initialPreset?: string
}

/**
 * A grounding derivation on a case: switches for the premises, the case's structure, the target with
 * the verdict, and the engine's chain as text rows, one partial-ground step per row with its rule. With
 * no cycle it lists the target's grounds. Any fact on the chain opens its direct grounds.
 */
export function GroundChecker(props: GroundCheckerProps) {
  return (
    <GroundRoot locale={props.locale} name="checker" caption={props.caption}>
      <CheckerBody {...props} />
    </GroundRoot>
  )
}

const GROUND_KINDS = ['cycle', 'grounds'] as const

function CheckerBody(props: GroundCheckerProps) {
  const loaded = useGroundCase(props.doc)
  if (!loaded.ok) return <GroundProblems problems={loaded.errors} />
  const { presets, errors } = resolvePresets(loaded.c, props.presets, GROUND_KINDS)
  if (errors.length > 0) return <GroundProblems problems={errors} />
  return <CheckerLoaded {...props} c={loaded.c} presetList={presets} />
}

function defaultSwitches(c: GroundCase): string[] {
  return c.doc.switches ?? ['equivalents', 'transitivity', 'existence', ...Object.keys(c.space.defs).map((d) => `def:${d}`), ...c.claims.map((x) => `claim:${x.id}`)]
}

function targetOf(p: GroundPreset | undefined): string | undefined {
  return p === undefined || p.query.kind === 'pair' ? undefined : p.query.target
}

function CheckerLoaded(props: GroundCheckerProps & { readonly c: GroundCase; readonly presetList: readonly GroundPreset[] }) {
  const { c, presetList } = props
  const t = useGroundMessages()
  const state = usePremiseState(c, presetList, props.initialPreset)
  const [picked, setPicked] = useState<{ fact: number; seq: number }>()
  const pick = (fact: number) => setPicked((old) => ({ fact, seq: (old?.seq ?? 0) + 1 }))
  const [queryPreset, setQueryPreset] = useState(state.active)
  const reading = state.active ?? queryPreset
  const target = targetOf(reading) ?? props.target
  const result = useMemo((): { ok: true; a: GroundAnalysis } | { ok: false; error: unknown } => {
    try {
      return { ok: true, a: analyzeGround(c, state.premises, target) }
    } catch (error) {
      return { ok: false, error }
    }
  }, [c, state.premises, target])
  const symbols = caseSymbols(c, t)
  if (!result.ok) {
    const p = groundProblemOf(result.error)
    if (p !== undefined) return <GroundProblems problems={[p]} />
    return <p role="alert">{groundErrorMessage(result.error, t)}</p>
  }
  const a = result.a
  const fact = (n: number) => a.graph.facts[n]?.formula
  const isGrounds = reading?.query.kind === 'grounds'
  const full = (a.target === undefined ? [] : (a.graph.groundsOf[a.target] ?? [])).map((n) => a.graph.sets[n]!).filter((set) => !set.partial)
  const cycle = a.cycleFact !== undefined && (!state.active || a.target === undefined || a.cycleFact === a.target)
  const headline = isGrounds ? (full.length ? t.clauseHolds : t.noFullGround) : cycle ? t.cycleYes : t.cycleNo
  const existenceGrounds =
    isGrounds && full.some((set) => c.claims.some((claim) => set.rule === `claim:${claim.id}` && claim.proposal?.id === 'existence' && claim.proposal.clause === 'distinctness'))
  const note = existenceGrounds ? t.existMeaning : isGrounds ? t.scopeNote : cycle ? t.circleMeaning : t.separateMeaning
  const visibleSwitches = props.switches ?? defaultSwitches(c)
  const controls = (
    <PremiseSwitches
      c={c}
      keys={visibleSwitches}
      values={state.values}
      preset={state.active}
      onChange={(k, v) => {
        state.setPremise(k, v)
        setPicked(undefined)
      }}
    />
  )
  const details = (
    <>
      {picked && fact(picked.fact) && <GroundSets c={c} a={a} fact={picked.fact} t={t} symbols={symbols} onPick={pick} />}
      {!picked && <TargetGrounds c={c} a={a} t={t} symbols={symbols} onPick={pick} />}
      {a.chain && <Chain c={c} a={a} t={t} symbols={symbols} onPick={pick} />}
      <RelationList c={c} />
      {a.graph.claimFailures.map((f, k) => (
        <p key={k} data-claim-fails={f.claim}>
          {t.claimFailure(claimLabel(c, f.claim, t), printFact(a.graph.facts[f.grounded]!.formula, symbols).text)}
        </p>
      ))}
      {a.variantNotes.map((v) => (
        <p key={`${v.def}-${v.fact}`} data-variants-agree={String(v.agree)}>
          {v.agree ? t.variantsAgree(t.defNoun(v.def)) : t.variantsDiffer(t.defNoun(v.def))}
        </p>
      ))}
    </>
  )
  return (
    <>
      <FigureHead mode="checker" title={groundText(c.doc.title, t.locale)} />
      <div className="ca-ground-stage ca-ground-result" data-self-ground={String(a.selfGrounding.length > 0)}>
        <StructurePicture c={c} relations={Object.keys(reading?.premises ?? {}).some((key) => key.startsWith('def:'))} />
        <div>
          <Headline note={state.mismatches?.length === 0 ? groundText(state.active?.explanation, t.locale) ?? note : note}>
            {existenceGrounds ? t.existGrounds : headline}
          </Headline>
          {a.chain && (
            <ol aria-label={t.chainHeading} className="ca-ground-outline">
              {a.chain.slice(0, 8).map((r, i) => (
                <li key={i}>{ruleText(c, r, t)}</li>
              ))}
            </ol>
          )}
        </div>
      </div>
      <PresetBar
        presets={presetList}
        active={state.active?.id}
        onPick={(p) => {
          state.pick(p)
          setQueryPreset(p)
          setPicked(undefined)
        }}
        mismatches={state.mismatches}
      />
      <Computation
        step={reading?.id}
        initial={picked || !visibleSwitches.length ? 'grounds' : 'controls'}
        reveal={picked?.seq}
        modes={[...(visibleSwitches.length ? [{ id: 'controls', label: t.premisesHeading, body: controls }] : []), { id: 'grounds', label: t.grounds, body: details }]}
      />
    </>
  )
}

function ruleText(c: GroundCase, row: Pick<ChainRow, 'rule' | 'steps'>, t: GroundMessages): string {
  const name = row.rule.startsWith('claim:') ? t.claimRule(claimLabel(c, row.rule.slice(6), t)) : (t.rules[row.rule] ?? row.rule)
  return row.steps > 1 ? `${name}${t.mergedSteps(row.steps)}` : name
}

function FactButton({
  a,
  n,
  symbols,
  t,
  onPick,
}: {
  readonly a: GroundAnalysis
  readonly n: number
  readonly symbols: Symbols
  readonly t: GroundMessages
  readonly onPick: (n: number) => void
}) {
  const f = a.graph.facts[n]?.formula
  if (f === undefined) return null
  return (
    <button type="button" className="ca-ground-factbtn" data-fact={n} aria-label={t.showGrounds(printFact(f, symbols).text)} onClick={() => onPick(n)}>
      <FactMath fact={f} symbols={symbols} />
    </button>
  )
}

function Chain({ c, a, t, symbols, onPick }: { readonly c: GroundCase; readonly a: GroundAnalysis; readonly t: GroundMessages; readonly symbols: Symbols; readonly onPick: (n: number) => void }) {
  const chain = a.chain ?? []
  return (
    <ol className="ca-ground-chain" aria-label={t.chainHeading}>
      {chain.map((row, k) => (
        <li key={k} data-rule={row.rule}>
          <span className="ca-ground-step">
            <FactButton a={a} n={row.from} symbols={symbols} t={t} onPick={onPick} /> <span aria-hidden="true">≺</span> <FactButton a={a} n={row.to} symbols={symbols} t={t} onPick={onPick} />
          </span>
          <span className="ca-ground-rule ca-muted">{ruleText(c, row, t)}</span>
        </li>
      ))}
    </ol>
  )
}

function TargetGrounds({
  c,
  a,
  t,
  symbols,
  onPick,
}: {
  readonly c: GroundCase
  readonly a: GroundAnalysis
  readonly t: GroundMessages
  readonly symbols: Symbols
  readonly onPick: (n: number) => void
}) {
  if (a.target === undefined) return null
  if ((a.graph.groundsOf[a.target] ?? []).length === 0) return <p className="ca-small">{t.noPartial}</p>
  return (
    <>
      <GroundSets c={c} a={a} fact={a.target} t={t} symbols={symbols} onPick={onPick} />
      <details className="ca-ground-partial">
        <summary>{t.partialHeading(a.partial.length)}</summary>
        <p>
          {a.partial.map((n) => (
            <span key={n} className="ca-ground-fact">
              <FactButton a={a} n={n} symbols={symbols} t={t} onPick={onPick} />{' '}
            </span>
          ))}
        </p>
      </details>
    </>
  )
}

/** A fact's direct grounds, one line per set with its rule. */
function GroundSets({
  c,
  a,
  fact,
  t,
  symbols,
  onPick,
}: {
  readonly c: GroundCase
  readonly a: GroundAnalysis
  readonly fact: number
  readonly t: GroundMessages
  readonly symbols: Symbols
  readonly onPick: (n: number) => void
}) {
  const f = a.graph.facts[fact]?.formula
  if (f === undefined) return null
  const sets = (a.graph.groundsOf[fact] ?? []).map((s) => a.graph.sets[s] as GroundSet)
  return (
    <div className="ca-ground-sets" data-grounds-of={fact}>
      <p className="ca-small">
        {t.directGrounds} <FactMath fact={f} symbols={symbols} />
      </p>
      {sets.length === 0 ? (
        <p className="ca-small ca-muted">{t.noPartial}</p>
      ) : (
        <ul>
          {sets.map((s, k) => (
            <li key={k} data-rule={s.rule} data-partial={s.partial ? 'true' : undefined}>
              {s.members.length === 0
                ? t.zeroGround
                : s.members.map((m) => (
                    <span key={m} className="ca-ground-fact">
                      <FactButton a={a} n={m} symbols={symbols} t={t} onPick={onPick} />{' '}
                    </span>
                  ))}
              <span className="ca-ground-rule ca-muted">{ruleText(c, { rule: s.rule, steps: 1 }, t)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
