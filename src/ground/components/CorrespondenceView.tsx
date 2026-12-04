import { useId } from 'react'
import { checkCorrespondence, type Correspondence } from '../../logic/relations.ts'
import type { CorrespondenceCase } from '../data/finite-figures.ts'
import { removeCorrespondents } from '../engine/correspondence.ts'
import { usePairingMessages } from '../i18n/pairing.ts'
import { useLocale } from '../../components/i18n/messages.ts'
import { GroundRoot, type GroundCommonProps } from './root.tsx'

export interface CorrespondenceViewProps extends GroundCommonProps {
  readonly doc: CorrespondenceCase
}

/** Zalta, SEP, Frege’s Theorem, §3.1 Figs 1–2 and §5.3 Fig. 3. Arrows exhibit a candidate witness. */
export function CorrespondenceView({ doc, locale, caption }: CorrespondenceViewProps) {
  return (
    <GroundRoot name="correspondence" locale={locale} caption={caption ?? doc.source}>
      <Diagram doc={doc} />
    </GroundRoot>
  )
}

function Diagram({ doc }: { readonly doc: CorrespondenceCase }) {
  const t = usePairingMessages(),
    locale = useLocale()
  const [f, g] = doc.concepts?.map((v) => (typeof v === 'string' ? v : v[locale])) ?? ['F', 'G']
  return (
    <>
      <strong>{t.correspondence}</strong>
      <Pairing r={doc} symbol={doc.relation} f={f!} g={g!} />
      {doc.remove && (
        <>
          <small>{t.remove(...doc.remove)}</small>
          <Pairing r={removeCorrespondents(doc, doc.remove)} symbol={`${doc.relation}′`} f={`${f} − {${doc.remove[0]}}`} g={`${g} − {${doc.remove[1]}}`} />
        </>
      )}
    </>
  )
}

function Pairing({ r, symbol, f, g }: { readonly r: Correspondence; readonly symbol: string; readonly f: string; readonly g: string }) {
  const arrow = useId()
  const t = usePairingMessages()
  const { bijection, issues } = checkCorrespondence(r)
  const h = 56 + Math.max(2, r.left.length, r.right.length) * 36
  const y = (i: number, n: number) => 30 + ((i + 0.5) * (h - 60)) / n
  return (
    <div className="ca-ground-pairing" data-bijection={bijection}>
      <svg viewBox={`0 0 400 ${h + 18}`} role="img" aria-label={`${f} → ${g}; ${symbol}: ${r.pairs.map((p) => p.join(' → ')).join(', ')}`}>
        <defs>
          <marker id={arrow} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M0 0L8 4L0 8Z" fill="currentColor" />
          </marker>
        </defs>
        <text x="200" y="16" textAnchor="middle">
          {symbol}
        </text>
        {(
          [
            ['left', 70, f],
            ['right', 330, g],
          ] as const
        ).map(([side, x, title]) => (
          <g key={side}>
            <ellipse cx={x} cy={h / 2} rx="58" ry={h / 2 - 12} fill="none" stroke="currentColor" />
            <text x={x} y={h + 8} textAnchor="middle">
              {title}
            </text>
            {r[side].map((element, i) => {
              const cy = y(i, r[side].length),
                failed = issues.some((v) => v.side === side && v.element === element)
              return (
                <g key={element}>
                  <circle cx={x} cy={cy} r="3" fill="currentColor" />
                  {failed && <circle cx={x} cy={cy} r="8" fill="none" stroke="currentColor" strokeDasharray="3 2" />}
                  <text x={x + (side === 'left' ? -12 : 12)} y={cy + 5} textAnchor={side === 'left' ? 'end' : 'start'}>
                    {element}
                  </text>
                </g>
              )
            })}
          </g>
        ))}
        {r.pairs.map(([a, b], i) => (
          <line
            key={i}
            x1="76"
            y1={y(r.left.indexOf(a), r.left.length)}
            x2="318"
            y2={y(r.right.indexOf(b), r.right.length)}
            stroke="currentColor"
            strokeWidth="1.6"
            markerEnd={`url(#${arrow})`}
          />
        ))}
      </svg>
      <p>
        {bijection ? t.yes(symbol) : t.no(symbol)} {issues.map((p) => (p.degree === 0 ? t.missing(p.element) : t.multiple(p.element, p.degree))).join('; ')}
      </p>
      {r.left.length !== r.right.length && <small>{t.unequal(r.left.length, r.right.length)}</small>}
    </div>
  )
}
