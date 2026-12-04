import { GroundIdentityDemo, GroundIdentityLinks } from './GroundIdentityDemo.tsx'
import type { Locale } from '../components/index.ts'
import { getGroundCase, listGroundCases } from '../ground/cases/index.ts'
import { FiniteFigureLinks } from './FiniteGroundDemo.tsx'
import { groundText } from '../ground/data/load.ts'
import { DiscernibilityPanel, GroundChecker, ProposalTable, StructureView } from '../ground/index.ts'

/** The `#/ground` demo page: the four `logic-atlas/ground` figures on the bundled cases, one block per preset family. */

const TEXT = {
  'zh-TW': {
    heading: '同一性與立基圖（logic-atlas/ground）',
    intro: '第一階段的四個元件與四份隨附案例（logic-atlas/ground/cases）。每個預設附預期判決，測試與部落格建置時都會核對。',
    structure: '案例結構（StructureView）',
    discern: '可分辨性（DiscernibilityPanel）',
    table: '方案的比較（ProposalTable）',
    checker: '立基推導（GroundChecker）',
    articleTable: 'identity-fundamental「性質方案與弱可分辨性方案的比較」',
  },
  en: {
    heading: 'Identity and grounding figures (logic-atlas/ground)',
    intro: 'The four first-phase figures on the four bundled cases (logic-atlas/ground/cases). Every preset carries its expected verdict, checked by the tests and again by the blog build.',
    structure: 'Case structure (StructureView)',
    discern: 'Discernibility (DiscernibilityPanel)',
    table: 'Comparing proposals (ProposalTable)',
    checker: 'Grounding derivation (GroundChecker)',
    articleTable: 'identity-fundamental, “the property and weak-discernibility proposals compared”',
  },
} as const

export function GroundDemo({ locale, id }: { readonly locale: Locale; readonly id?: string }) {
  if (id === 'lightcone' || id === 'identity-element') return <GroundIdentityDemo id={id} locale={locale} />
  const d = TEXT[locale]
  const cases = listGroundCases()
  const pairCases = cases.filter((c) => (c.presets ?? []).some((p) => p.query.kind === 'pair'))
  const groundCases = cases.filter((c) => (c.presets ?? []).some((p) => p.query.kind !== 'pair'))
  return (
    <div className="demo-ground">
      <h1>{d.heading}</h1>
      <FiniteFigureLinks locale={locale}/>
      <p className="demo-muted">{d.intro}</p>
      <GroundIdentityLinks locale={locale} />
      <h2>{d.structure}</h2>
      <StructureView doc={getGroundCase('black-spheres-2mi')} />
      <h2>{d.discern}</h2>
      {pairCases.map((doc) => (
        <section key={doc.id}>
          <h3>{groundText(doc.title, locale)}</h3>
          <DiscernibilityPanel doc={doc} initialPreset={(doc.presets ?? []).find((p) => p.query.kind === 'pair')?.id} />
        </section>
      ))}
      <h2>{d.table}</h2>
      <ProposalTable
        caption={d.articleTable}
        rows={[
          { doc: getGroundCase('eiffel-self'), pair: ['eiffel', 'eiffel'] },
          { doc: getGroundCase('black-spheres-2mi'), pair: ['castor', 'pollux'] },
          { doc: getGroundCase('coinciding-spheres'), pair: ['castor', 'pollux'] },
        ]}
      />
      <h2>{d.checker}</h2>
      {groundCases.map((doc) => (
        <section key={doc.id}>
          <h3>{groundText(doc.title, locale)}</h3>
          <GroundChecker doc={doc} initialPreset={(doc.presets ?? []).find((p) => p.query.kind !== 'pair')?.id} />
        </section>
      ))}
    </div>
  )
}
