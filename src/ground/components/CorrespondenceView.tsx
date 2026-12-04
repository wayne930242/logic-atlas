import { useId } from 'react'
import { checkCorrespondence, type Correspondence } from '../../logic/relations.ts'
import type { CorrespondenceCase } from '../data/finite-figures.ts'
import { removeCorrespondents } from '../engine/correspondence.ts'
import { correspondenceProblems } from '../engine/finite-problems.ts'
import { usePairingMessages } from '../i18n/pairing.ts'
import { useLocale } from '../../components/i18n/messages.ts'
import { GroundRoot, ProblemBox, type GroundCommonProps } from './root.tsx'

export interface CorrespondenceViewProps extends GroundCommonProps {
  readonly doc: CorrespondenceCase
}

/** Zalta, SEP, Frege’s Theorem, §3.1 Figs 1–2 and §5.3 Fig. 3. Arrows exhibit a candidate witness; Fig. 2 has none. */
export function CorrespondenceView({ doc, locale, caption }: CorrespondenceViewProps) {
  return (
    <GroundRoot name="correspondence" locale={locale} caption={caption ?? doc.source}>
      <Diagram doc={doc} />
    </GroundRoot>
  )
}

/** A concept's name, and the member removed from it (Zalta's F⁻ˣ). */
interface ConceptName {
  readonly name: string
  readonly minus?: string
}

const SUPERSCRIPT: Readonly<Record<string, string>> = Object.fromEntries(
  [...'abcdefghijklmnoprstuvwxyz0123456789'].map((c, i) => [c, 'ᵃᵇᶜᵈᵉᶠᵍʰⁱʲᵏˡᵐⁿᵒᵖʳˢᵗᵘᵛʷˣʸᶻ⁰¹²³⁴⁵⁶⁷⁸⁹'[i]!]),
)

/** Plain text for labels: F⁻ˣ when the member has superscript letters, else F − {x}. */
function conceptText({ name, minus }: ConceptName): string {
  if (minus === undefined) return name
  const sup = [...minus].map((c) => SUPERSCRIPT[c])
  return sup.every((c) => c !== undefined) ? `${name}⁻${sup.join('')}` : `${name} − {${minus}}`
}

function Diagram({ doc }: { readonly doc: CorrespondenceCase }) {
  const t = usePairingMessages(),
    locale = useLocale()
  const problems = correspondenceProblems(doc, doc.remove)
  if (problems.length > 0) return <ProblemBox heading={t.docInvalid} problems={problems.map((p) => ({ code: p.code, message: t.problem(p) }))} />
  const [f, g] = doc.concepts?.map((v) => (typeof v === 'string' ? v : v[locale])) ?? ['F', 'G']
  return (
    <>
      <strong>{t.correspondence}</strong>
      <Pairing r={doc} symbol={doc.relation} f={{ name: f! }} g={{ name: g! }} />
      {doc.remove && (
        <>
          <small>{t.remove(doc.remove[0], f!, doc.remove[1], g!)}</small>
          <Pairing r={removeCorrespondents(doc, doc.remove)} symbol={`${doc.relation}′`} f={{ name: f!, minus: doc.remove[0] }} g={{ name: g!, minus: doc.remove[1] }} />
        </>
      )}
    </>
  )
}

function Pairing({ r, symbol, f, g }: { readonly r: Correspondence; readonly symbol: string; readonly f: ConceptName; readonly g: ConceptName }) {
  const arrow = useId()
  const t = usePairingMessages()
  const { bijection, issues } = checkCorrespondence(r)
  const [fText, gText] = [conceptText(f), conceptText(g)]
  // No arrows drawn and unequal sizes (Zalta's Fig. 2): the counts are the whole answer.
  const drawn = r.pairs.length > 0
  const unequal = r.left.length !== r.right.length ? t.unequal(f.name, r.left.length, g.name, r.right.length) : undefined
  const h = 56 + Math.max(2, r.left.length, r.right.length) * 36
  const y = (i: number, n: number) => 30 + ((i + 0.5) * (h - 60)) / n
  return (
    <div className="ca-ground-pairing" data-bijection={bijection}>
      <svg viewBox={`0 0 400 ${h + 18}`} role="img" aria-label={drawn ? `${fText} → ${gText}; ${symbol}: ${r.pairs.map((p) => p.join(' → ')).join(', ')}` : `${fText}, ${gText}`}>
        <defs>
          <marker id={arrow} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M0 0L8 4L0 8Z" fill="currentColor" />
          </marker>
        </defs>
        {drawn && (
          <text x="200" y="16" textAnchor="middle">
            {symbol}
          </text>
        )}
        {(
          [
            ['left', 70, f, fText],
            ['right', 330, g, gText],
          ] as const
        ).map(([side, x, concept, title]) => (
          <g key={side}>
            <ellipse cx={x} cy={h / 2} rx="58" ry={h / 2 - 12} fill="none" stroke="currentColor" />
            <text x={x} y={h + 8} textAnchor="middle" aria-label={title}>
              {concept.name}
              {concept.minus !== undefined && (
                <tspan baselineShift="super" fontSize="70%">
                  −{concept.minus}
                </tspan>
              )}
            </text>
            {r[side].map((element, i) => {
              const cy = y(i, r[side].length),
                failed = drawn && issues.some((v) => v.side === side && v.element === element)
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
      {!drawn && unequal !== undefined ? (
        <p>{unequal}</p>
      ) : (
        <>
          <p>
            {bijection ? t.yes(symbol) : t.no(symbol)} {issues.map((p) => (p.degree === 0 ? t.missing(p.element) : t.multiple(p.element, p.degree))).join('; ')}
          </p>
          {unequal !== undefined && <small>{unequal}</small>}
        </>
      )}
    </div>
  )
}
