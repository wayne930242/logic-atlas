import type { ReactNode } from 'react'
import type { Locale } from '../../engine/types.ts'
import { LocaleScope } from '../../components/i18n/messages.ts'
import { Segmented } from '../../components/shared/parts.tsx'
import { Tex } from '../../components/text/Tex.tsx'
import type { GroundProblem } from '../engine/errors.ts'
import type { Formula } from '../engine/formula.ts'
import type { Printed, Symbols } from '../engine/print.ts'
import { printFact, printTerm } from '../engine/print.ts'
import { premiseValues } from '../engine/premises.ts'
import type { GroundCase } from '../data/case.ts'
import { groundText } from '../data/load.ts'
import type { GroundCaseInput, GroundPreset, GroundPresetInput } from '../data/schema.ts'
import { groundProblemMessage, useGroundMessages } from '../i18n/messages.ts'
import { premiseLabel } from './case-text.ts'

/** Pieces every ground figure shares: the root box, problems, facts, case loading, premise switches and presets. */

/** A case as a figure takes it: a document value (as written, or from `getGroundCase(id)`) or its JSON text. */
export type GroundDocInput = GroundCaseInput | string

/** Which presets a figure shows: all of the case's, none, the case's by id in this order, or presets given inline. */
export type GroundPresetsProp = boolean | readonly string[] | readonly GroundPresetInput[]

export interface GroundCommonProps {
  /** Interface language; default the surrounding `LocaleProvider`'s, else zh-TW. */
  readonly locale?: Locale
  /** A caption under the figure. */
  readonly caption?: ReactNode
}

export function GroundRoot({ locale, name, caption, children }: { readonly locale?: Locale; readonly name: string; readonly caption?: ReactNode; readonly children: ReactNode }) {
  return (
    <LocaleScope locale={locale}>
      <RootBox name={name} caption={caption}>
        {children}
      </RootBox>
    </LocaleScope>
  )
}

function RootBox({ name, caption, children }: { readonly name: string; readonly caption?: ReactNode; readonly children: ReactNode }) {
  const t = useGroundMessages()
  return (
    <figure className={`ca-root not-prose ca-panel ca-ground ca-ground-${name}`} lang={t.locale}>
      {children}
      {caption !== undefined && <figcaption className="ca-ground-caption ca-muted">{caption}</figcaption>}
    </figure>
  )
}

/** A case that could not be drawn: every problem with its code (the first as `data-code`). */
export function GroundProblems({ problems }: { readonly problems: readonly GroundProblem[] }) {
  const t = useGroundMessages()
  return (
    <div className="ca-editor-errors ca-doc-error" role="alert" data-code={problems[0]?.code}>
      <p>{t.docInvalid}</p>
      <ul>
        {problems.map((p, i) => (
          <li key={`${p.code}-${i}`}>
            <code className="ca-mono">{p.code}</code> {groundProblemMessage(p, t)}
          </li>
        ))}
      </ul>
    </div>
  )
}

/** One typeset fact in brackets; its plain text stays in `aria-label` and `data-text`. */
export function FactMath({ fact, symbols }: { readonly fact: Formula; readonly symbols: Symbols }) {
  const p = printFact(fact, symbols)
  return <Tex tex={p.latex} text={p.text} />
}

export function PrintedMath({ printed }: { readonly printed: Printed }) {
  return <Tex tex={printed.latex} text={printed.text} />
}

export function TermMath({ name, symbols }: { readonly name: string; readonly symbols: Symbols }) {
  return <PrintedMath printed={printTerm(name, symbols)} />
}

/** The premise switches: a segmented control per key, its value labelled from the table. */
export function PremiseSwitches({
  c,
  keys,
  values,
  onChange,
}: {
  readonly c: GroundCase
  readonly keys: readonly string[]
  readonly values: Readonly<Record<string, string>>
  readonly onChange: (key: string, value: string) => void
}) {
  const t = useGroundMessages()
  if (keys.length === 0) return null
  return (
    <div className="ca-ground-switches" role="group" aria-label={t.premisesHeading}>
      {keys.map((key) => {
        const label = premiseLabel(c, key, t)
        return (
          <div key={key} className="ca-ground-switch" data-premise={key}>
            <span className="ca-ground-switch-label">{label}</span>
            <Segmented label={label} options={premiseValues(c.space, key).map((v) => ({ value: v, label: t.premiseValues[v] ?? v }))} value={values[key] ?? ''} onChange={(v) => onChange(key, v)} />
          </div>
        )
      })}
    </div>
  )
}

/** The preset buttons and, after one is pressed and untouched, whether the engine meets its expectation. */
export function PresetBar({
  presets,
  active,
  onPick,
  mismatches,
}: {
  readonly presets: readonly GroundPreset[]
  readonly active: string | undefined
  readonly onPick: (p: GroundPreset) => void
  /** The active preset's unmet expectations; undefined when none is active. */
  readonly mismatches: readonly unknown[] | undefined
}) {
  const t = useGroundMessages()
  if (presets.length === 0) return null
  const current = presets.find((p) => p.id === active)
  const test = current === undefined ? undefined : (groundText(current.test, t.locale) ?? groundText(current.label, t.locale) ?? current.id)
  return (
    <div className="ca-ground-presets">
      <div className="ca-ground-preset-list" role="group" aria-label={t.presetsHeading}>
        {presets.map((p) => (
          <button key={p.id} type="button" className="ca-btn ca-btn-outline ca-ground-preset" data-preset={p.id} aria-pressed={p.id === active} onClick={() => onPick(p)}>
            {groundText(p.label, t.locale)}
          </button>
        ))}
      </div>
      {current !== undefined && test !== undefined && mismatches !== undefined && (
        <p className="ca-ground-preset-check ca-small" data-ok={mismatches.length === 0 ? 'true' : 'false'} aria-live="polite" hidden={mismatches.length === 0}>
          {t.presetResult(test, mismatches.length === 0)}
        </p>
      )}
    </div>
  )
}

/** Yes or no, with an icon-free mark for screen readers and CSS. */
export function YesNo({ value }: { readonly value: boolean }) {
  const t = useGroundMessages()
  return (
    <span className="ca-ground-yn" data-value={value ? 'yes' : 'no'}>
      {value ? t.yes : t.no}
    </span>
  )
}
