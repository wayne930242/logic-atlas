import type { Locale } from '../components/index.ts'
import { listStructureCases } from '../ground/structure/cases/index.ts'
import { structureText } from '../ground/structure/data/load.ts'
import { GroundStructureView, ParthoodView } from '../ground/structure/index.ts'

/** The `#/ground-structure` demo page: the two `logic-atlas/ground/structure` figures on every bundled case. */

const TEXT = {
  'zh-TW': {
    heading: '立基結構與部分關係模型（logic-atlas/ground/structure）',
    intro: '兩個元件與九份隨附案例（logic-atlas/ground/structure/cases）。圖照出處的畫法：Dixon 的線條與方框、Bevan 的箭頭與優先序、Varzi 的 Hasse 圖；判斷由引擎計算，每份案例附預期結果，由測試核對。',
    grounding: '立基結構（GroundStructureView）',
    groundingNote: 'Dixon，〈Infinite Descent〉，Raven 編《The Routledge Handbook of Metaphysical Grounding》（2020），圖 16.2；Bevan，〈Metaphysical Foundationalism〉，Philosophical Studies（2025），圖 1–2。',
    parthood: '部分關係模型（ParthoodView）',
    parthoodNote: 'Varzi，SEP〈Mereology〉，圖 2、3（左）、6；部分關係提議見 Shumener，〈Identity〉（2020），頁 15–17。',
  },
  en: {
    heading: 'Grounding structures and parthood models (logic-atlas/ground/structure)',
    intro: 'Two figures on the nine bundled cases (logic-atlas/ground/structure/cases). Each draws in its source’s notation: Dixon’s lines and boxes, Bevan’s arrows and priority orders, Varzi’s Hasse diagrams. The engine computes every answer, and each case states the expected result, checked by the tests.',
    grounding: 'Grounding structures (GroundStructureView)',
    groundingNote: 'Dixon, “Infinite Descent”, in Raven (ed.), The Routledge Handbook of Metaphysical Grounding (2020), Fig. 16.2; Bevan, “Metaphysical Foundationalism”, Philosophical Studies (2025), Figs 1–2.',
    parthood: 'Parthood models (ParthoodView)',
    parthoodNote: 'Varzi, SEP “Mereology”, Figs 2, 3 (left) and 6; the parthood proposal is Shumener, “Identity” (2020), pp. 15–17.',
  },
} as const

export function GroundStructureDemo({ locale }: { readonly locale: Locale }) {
  const d = TEXT[locale]
  const cases = listStructureCases()
  return (
    <div className="demo-ground">
      <h1>{d.heading}</h1>
      <p className="demo-muted">{d.intro}</p>
      <h2>{d.grounding}</h2>
      <p className="demo-muted">{d.groundingNote}</p>
      {cases
        .filter((doc) => doc.kind === 'grounding-structure')
        .map((doc) => (
          <section key={doc.id}>
            <h3>{structureText(doc.title, locale)}</h3>
            <GroundStructureView doc={doc} />
          </section>
        ))}
      <h2>{d.parthood}</h2>
      <p className="demo-muted">{d.parthoodNote}</p>
      {cases
        .filter((doc) => doc.kind === 'parthood-model')
        .map((doc) => (
          <section key={doc.id}>
            <h3>{structureText(doc.title, locale)}</h3>
            <ParthoodView doc={doc} />
          </section>
        ))}
    </div>
  )
}
