import type { ReactNode } from 'react'
import { LocaleScope } from '../../../components/i18n/messages.ts'
import type { Locale } from '../../../engine/types.ts'
import { Tex } from '../../../components/text/Tex.tsx'
import type { StructureProblem } from '../data/problems.ts'
import type { StructureCaseInput } from '../data/schema.ts'
import { structureProblemMessage, useStructureMessages } from '../i18n/messages.ts'
import { nodeSymbol } from './layered-layout.ts'

/** Pieces both structure figures share: the root box, problems, the head, the answer, the drawer, loading. */

/** A document as a figure takes it: a value (as written, or `getStructureCase(id)`) or its JSON text. */
export type StructureDocInput = StructureCaseInput | string

export interface StructureCommonProps {
  /** Interface language; default the surrounding `LocaleProvider`'s, else zh-TW. */
  readonly locale?: Locale
  /** Show computed results and calculation details; default true. */
  readonly analysis?: boolean
  /** A caption under the figure. */
  readonly caption?: ReactNode
}

export function StructureRoot({ locale, name, caption, children }: { readonly locale?: Locale; readonly name: string; readonly caption?: ReactNode; readonly children: ReactNode }) {
  return (
    <LocaleScope locale={locale}>
      <RootBox name={name} caption={caption}>
        {children}
      </RootBox>
    </LocaleScope>
  )
}

function RootBox({ name, caption, children }: { readonly name: string; readonly caption?: ReactNode; readonly children: ReactNode }) {
  const t = useStructureMessages()
  return (
    <figure className={`ca-root not-prose ca-panel ca-gs ca-gs-${name}`} lang={t.locale}>
      {children}
      {caption !== undefined && <figcaption className="ca-gs-caption ca-muted">{caption}</figcaption>}
    </figure>
  )
}

export function StructureProblems({ problems }: { readonly problems: readonly StructureProblem[] }) {
  const t = useStructureMessages()
  return (
    <div className="ca-editor-errors ca-doc-error" role="alert" data-code={problems[0]?.code}>
      <p>{t.docInvalid}</p>
      <ul>
        {problems.map((p, i) => (
          <li key={`${p.code}-${i}`}>
            <code className="ca-mono">{p.code}</code> {structureProblemMessage(p, t)}
          </li>
        ))}
      </ul>
    </div>
  )
}

/** The figure's kind and title, and the button that exports the drawn diagram as SVG. */
export function StructureHead({ mode, title }: { readonly mode: 'grounding' | 'parthood' | 'truthmaker'; readonly title?: string }) {
  const t = useStructureMessages()
  return (
    <div className="ca-box-head">
      <div className="ca-gs-label">
        <span className="ca-muted">{t.modes[mode]}</span>
        {title}
      </div>
      <button
        type="button"
        className="ca-link"
        onClick={(e) => {
          const f = e.currentTarget.closest('figure')
          if (f) void import('../../components/download-graph.ts').then((m) => m.downloadGraph(f))
        }}
      >
        {t.download}
      </button>
    </div>
  )
}

export function Answer({ children, notes }: { readonly children: ReactNode; readonly notes: readonly ReactNode[] }) {
  return (
    <div className="ca-gs-answer" aria-live="polite">
      <strong className="ca-ground-headline ca-gs-headline">{children}</strong>
      {notes.map((n, k) => (
        <p key={k}>{n}</p>
      ))}
    </div>
  )
}

export function Drawer({ children }: { readonly children: ReactNode }) {
  const t = useStructureMessages()
  return (
    <details className="ca-gs-drawer">
      <summary>{t.details}</summary>
      {children}
    </details>
  )
}

/** A node's symbol typeset (a₀, 0_b), its plain text in `aria-label`. */
export function NodeMath({ symbol }: { readonly symbol: string }) {
  const s = nodeSymbol(symbol)
  return <Tex tex={s.latex} text={s.text} />
}

/** Nodes joined by commas, each typeset. */
export function NodeList({ symbols }: { readonly symbols: readonly string[] }) {
  return (
    <>
      {symbols.map((s, k) => (
        <span key={`${s}-${k}`}>
          {k > 0 && ', '}
          <NodeMath symbol={s} />
        </span>
      ))}
    </>
  )
}

/** A node's name in SVG: the base, its subscript lowered. */
export function SvgSymbol({ symbol }: { readonly symbol: ReturnType<typeof nodeSymbol> }) {
  return (
    <>
      {symbol.base}
      {symbol.sub !== '' && (
        <tspan className="ca-gs-sub" baselineShift="sub">
          {symbol.sub}
        </tspan>
      )}
    </>
  )
}
