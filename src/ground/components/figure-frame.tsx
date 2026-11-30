import { useState, type ReactNode } from 'react'
import { DEFAULT_URL } from '../../components/export/cite.ts'
import { Segmented } from '../../components/shared/parts.tsx'
import { useGroundMessages } from '../i18n/messages.ts'

export interface DetailMode {
  readonly id: string
  readonly label: string
  readonly body: ReactNode
}

/** Keep inactive computations in the server markup; expose only one mode at a time. */
export function Computation({ modes, initial, open }: { readonly modes: readonly DetailMode[]; readonly initial?: string; readonly open?: boolean }) {
  const t = useGroundMessages()
  const [selected, select] = useState(initial)
  const active = modes.find((m) => m.id === selected) ?? modes[0]
  if (!active) return null
  return (
    <details className="ca-ground-drawer" open={open}>
      <summary>{t.details}</summary>
      {modes.length > 1 && <Segmented label={t.details} options={modes.map((m) => ({ value: m.id, label: m.label }))} value={active.id} onChange={select} />}
      {modes.map((m) => (
        <div key={m.id} data-mode={m.id} hidden={m !== active}>
          {m.body}
        </div>
      ))}
    </details>
  )
}

export function Headline({ children, note }: { readonly children: ReactNode; readonly note?: ReactNode }) {
  return (
    <div className="ca-ground-answer" aria-live="polite">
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
        <span className="ca-tag ca-tag-outline">{t.modes[mode]}</span>
        {title}
      </div>
      <button
        type="button"
        className="ca-link"
        onClick={(e) => {
          const f = e.currentTarget.closest('figure')
          if (f) downloadGraph(f)
        }}
      >
        {t.download}
      </button>
    </div>
  )
}

function downloadGraph(figure: HTMLElement) {
  const svg = figure.querySelector<SVGSVGElement>('svg.ca-ground-structure')
  if (!svg) return
  const copy = svg.cloneNode(true) as SVGSVGElement
  const originals = svg.querySelectorAll('*')
  copy.querySelectorAll('*').forEach((el, i) => {
    const styles = getComputedStyle(originals[i]!)
    for (const key of ['fill', 'stroke', 'stroke-width', 'stroke-dasharray', 'font-family', 'font-size', 'font-weight', 'font-style']) el.setAttribute(key, styles.getPropertyValue(key))
    for (const key of ['role', 'tabindex', 'aria-pressed']) el.removeAttribute(key)
  })
  const box = svg.viewBox.baseVal
  const result = figure.querySelector('.ca-ground-headline')?.textContent ?? ''
  const width = Math.max(box.width + 32, result.length * 16 + 32)
  copy.setAttribute('viewBox', `${box.x - (width - box.width) / 2} ${box.y - 8} ${width} ${box.height + 54}`)
  copy.setAttribute('width', String(width))
  copy.setAttribute('height', String(box.height + 54))
  const credit = document.createElementNS(svg.namespaceURI, 'metadata')
  credit.textContent = `logic-atlas · ${DEFAULT_URL}`
  copy.append(credit)
  copy.style.background = getComputedStyle(figure).backgroundColor
  const label = document.createElementNS(svg.namespaceURI, 'text')
  label.setAttribute('x', String(box.x + box.width / 2))
  label.setAttribute('y', String(box.y + box.height + 25))
  label.setAttribute('text-anchor', 'middle')
  label.setAttribute('fill', getComputedStyle(figure).color)
  label.textContent = result
  copy.append(label)
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(copy)], { type: 'image/svg+xml' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'ground-figure.svg'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
