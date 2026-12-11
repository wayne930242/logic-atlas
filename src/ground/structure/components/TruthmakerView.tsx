import { useMemo, useState } from 'react'
import { structureText } from '../data/load.ts'
import { structureProblem } from '../data/problems.ts'
import type { TruthmakerModelDoc } from '../data/schema.ts'
import { analyzeTruthmaker } from '../engine/truthmaker.ts'
import { useStructureMessages } from '../i18n/messages.ts'
import type { StructureCommonProps, StructureDocInput } from './frame.tsx'
import { Answer, StructureHead, StructureProblems, StructureRoot } from './frame.tsx'
import { useStructureDoc } from './use-structure-doc.ts'
import { VerifierDiagram } from './VerifierDiagram.tsx'

export interface TruthmakerViewProps extends StructureCommonProps {
  readonly doc: StructureDocInput
  readonly presets?: boolean | readonly string[]
  readonly initialPreset?: string
}

export function TruthmakerView(props: TruthmakerViewProps) {
  return <StructureRoot locale={props.locale} name="truthmaker" caption={props.caption}><Body {...props} /></StructureRoot>
}

function Body(props: TruthmakerViewProps) {
  const loaded = useStructureDoc(props.doc, 'truthmaker-model')
  return loaded.ok ? <Loaded key={props.initialPreset} {...props} doc={loaded.doc} /> : <StructureProblems problems={loaded.errors} />
}

function Loaded({ doc, presets, initialPreset, analysis = true }: Omit<TruthmakerViewProps, 'doc'> & { doc: TruthmakerModelDoc }) {
  const t = useStructureMessages()
  const [selected, select] = useState(initialPreset)
  const byId = useMemo(() => new Map(doc.presets.map(p => [p.id, p])), [doc])
  const ids = typeof presets === 'object' ? presets : presets === false ? [] : [...byId.keys()]
  const missing = ids.find(id => !byId.has(id)) ?? (initialPreset !== undefined && !byId.has(initialPreset) ? initialPreset : undefined)
  if (missing !== undefined) return <StructureProblems problems={[structureProblem('unknown-preset', { id: missing }, 'presets')]} />
  const active = selected !== undefined && (ids.length === 0 || ids.includes(selected)) ? byId.get(selected) : undefined
  const preset = active ?? byId.get(ids[0] ?? '') ?? doc.presets[0]!
  const r = analyzeTruthmaker(doc, preset)
  const target = doc.statements.find(s => s.id === preset.grounded)!.symbol
  const left = `|${r.comparisons.map(c => c.symbol).join('∧')}|`, right = `|${target}|`
  const mark = (ok: boolean) => ok ? '✓' : '✗'
  const notes = [
    `${t.truthmaker.first}${left} ⊆ ${right}  ${mark(r.c1)}`,
    ...r.comparisons.map(c => `${t.truthmaker.second}⊔${right} ⊐ ⊔|${c.symbol}|  ${mark(c.proper)}`),
  ]
  const mismatch = (['c1', 'c2', 'ground'] as const).some(k => preset.expect[k] !== r[k])
  return <>
    <StructureHead mode="truthmaker" />
    <div className="ca-gs-stage" data-ground={String(r.ground)} data-c1={String(r.c1)} data-c2={String(r.c2)}>
      <div className="ca-gs-evidence"><VerifierDiagram key={preset.id} atoms={doc.atoms} left={left} right={right} report={r} /></div>
      {analysis && <Answer notes={notes}>{r.ground ? t.truthmaker.holds : t.truthmaker.fails}</Answer>}
    </div>
    {ids.length > 0 && <div className="ca-gs-toggles" role="group" aria-label={t.presetsHeading}>
      {ids.map(id => <button key={id} type="button" className="ca-btn ca-btn-outline" data-preset={id} aria-pressed={id === preset.id} onClick={() => select(id)}>{structureText(byId.get(id)!.label, t.locale)}</button>)}
    </div>}
    {analysis && mismatch && <p role="status" data-ok="false">{t.presetMismatch}</p>}
  </>
}
