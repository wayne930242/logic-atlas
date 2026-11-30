import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Segmented } from '../../components/shared/parts.tsx'
import { useGroundMessages } from '../i18n/messages.ts'

export interface DetailMode {
  readonly id: string
  readonly label: string
  readonly body: ReactNode
}

/** Keep inactive computations in the server markup; expose only one mode at a time. */
export function Computation({ modes, initial, step, reveal }: { readonly modes: readonly DetailMode[]; readonly initial?: string; readonly step?: string; readonly reveal?: number }) {
  const t = useGroundMessages()
  const drawer = useRef<HTMLDetailsElement>(null)
  useEffect(() => {
    if (reveal !== undefined && drawer.current) drawer.current.open = true
  }, [reveal])
  return (
    <details className="ca-ground-drawer" ref={drawer}>
      <summary>{t.details}</summary>
      <Modes key={`${step ?? ''}:${initial ?? ''}:${reveal ?? ''}`} modes={modes} initial={initial} />
    </details>
  )
}

function Modes({ modes, initial }: { readonly modes: readonly DetailMode[]; readonly initial?: string }) {
  const t = useGroundMessages()
  const [selected, select] = useState(initial)
  const active = modes.find((m) => m.id === selected) ?? modes[0]
  if (!active) return null
  return (
    <>
      {modes.length > 1 && <Segmented label={t.details} options={modes.map((m) => ({ value: m.id, label: m.label }))} value={active.id} onChange={select} />}
      {modes.map((m) => (
        <div key={m.id} data-mode={m.id} hidden={m !== active}>
          {m.body}
        </div>
      ))}
    </>
  )
}

export function Headline({ children, note, question }: { readonly children: ReactNode; readonly note?: ReactNode; readonly question?: string }) {
  return (
    <div className="ca-ground-answer" aria-live="polite">
      {question && <p className="ca-ground-question">{question}</p>}
      <strong className="ca-ground-headline">{children}</strong>
      {note && <p>{note}</p>}
    </div>
  )
}

/** Export the actual marked-up graph (including its current language, colours and result). */
export function FigureHead({ mode, title }: { readonly mode: 'structure' | 'discern' | 'proposals' | 'checker'; readonly title?: string }) {
  const t = useGroundMessages()
  return (
    <div className="ca-box-head">
      <div className="ca-ground-label">
        <span className="ca-muted">{t.modes[mode]}</span>
        {title}
      </div>
      <button
        type="button"
        className="ca-link"
        onClick={(e) => {
          const f = e.currentTarget.closest('figure')
          if (f) void import('./download-graph.ts').then((m) => m.downloadGraph(f))
        }}
      >
        {t.download}
      </button>
    </div>
  )
}
