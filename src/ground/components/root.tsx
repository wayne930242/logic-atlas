import type { ReactNode } from 'react'
import { LocaleScope, useLocale, type Locale } from '../../components/i18n/messages.ts'

export interface GroundCommonProps {
  /** Interface language; default the surrounding LocaleProvider's, else zh-TW. */
  readonly locale?: Locale
  readonly caption?: ReactNode
}

/** Shared frame without any figure family's engine or message tables in its import graph. */
export function GroundRoot({ locale, name, caption, children }: GroundCommonProps & { readonly name: string; readonly children: ReactNode }) {
  return (
    <LocaleScope locale={locale}>
      <RootBox name={name} caption={caption}>
        {children}
      </RootBox>
    </LocaleScope>
  )
}

function RootBox({ name, caption, children }: Omit<GroundCommonProps, 'locale'> & { readonly name: string; readonly children: ReactNode }) {
  const locale = useLocale()
  return (
    <figure className={`ca-root not-prose ca-panel ca-ground ca-ground-${name}`} lang={locale}>
      {children}
      {caption !== undefined && <figcaption className="ca-ground-caption ca-muted">{caption}</figcaption>}
    </figure>
  )
}

/** Input a figure cannot draw: a heading and each problem with its code (the first as `data-code`). */
export function ProblemBox({ heading, problems }: { readonly heading: string; readonly problems: readonly { readonly code: string; readonly message: string }[] }) {
  return (
    <div className="ca-editor-errors ca-doc-error" role="alert" data-code={problems[0]?.code}>
      <p>{heading}</p>
      <ul>
        {problems.map((p, i) => (
          <li key={`${p.code}-${i}`}>
            <code className="ca-mono">{p.code}</code> {p.message}
          </li>
        ))}
      </ul>
    </div>
  )
}
