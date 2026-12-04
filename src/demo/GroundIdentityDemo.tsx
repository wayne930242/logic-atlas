import type { Locale } from '../components/index.ts'
import { getGroundCase } from '../ground/cases/index.ts'
import { identityComparisons } from '../ground/cases/extensions/identity-element.ts'
import { separations, journeys } from '../ground/spacetime/cases/index.ts'
import { LightConeView } from '../ground/spacetime/index.ts'
import { ProposalTable } from '../ground/index.ts'

const identityDemoTitles = {
  'zh-TW': { lightcone: '時空間隔：光錐與兩條世界線', 'identity-element': '沒有性質差別時，還能怎麼區分？' },
  en: { lightcone: 'Spacetime separation: light cones and worldlines', 'identity-element': 'What distinguishes objects that share their qualities?' },
}

export function GroundIdentityLinks({ locale }: { readonly locale: Locale }) {
  return <ul>{Object.entries(identityDemoTitles[locale]).map(([page, title]) => <li key={page}><a href={`#/ground/${page}?lang=${locale}`}>{title}</a></li>)}</ul>
}

export function GroundIdentityDemo({ id, locale }: { readonly id: keyof typeof identityDemoTitles.en; readonly locale: Locale }) {
  return <article className="demo-ground">
    <h1>{identityDemoTitles[locale][id]}</h1>
    {id === 'lightcone' ? <><LightConeView doc={separations} /><LightConeView doc={journeys} /></>
      : <ProposalTable {...identityComparisons(getGroundCase('black-spheres-2mi'), getGroundCase('coinciding-spheres'))} />}
  </article>
}
