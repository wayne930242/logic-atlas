import { IdentityHypotheses, CorrespondenceView, ParticleArrangements } from '../ground/pairing/index.ts'
import type { Locale } from '../ground/index.ts'
import { matchingCases, correspondenceCases, particleCase } from '../ground/pairing/cases/index.ts'
import { PAIRING_MESSAGES } from '../ground/i18n/pairing.ts'

import { finitePages as pages } from './finite-pages.ts'

export function FiniteFigureLinks({ locale }: { readonly locale: Locale }) {
  return (
    <ul>
      {pages.map((id) => (
        <li key={id}>
          <a href={`#/ground/${id}${locale === 'en' ? '?lang=en' : ''}`}>{PAIRING_MESSAGES[locale][id]}</a>
        </li>
      ))}
    </ul>
  )
}

export function FiniteGroundDemo({ page, locale }: { readonly page: typeof pages[number]; readonly locale: Locale }) {
  return (
    <div className="demo-ground">
      <h1>{PAIRING_MESSAGES[locale][page]}</h1>
      {page === 'classifications' && matchingCases.map((doc) => <IdentityHypotheses key={doc.id} doc={doc} />)}
      {page === 'correspondence' && correspondenceCases.map((doc) => <CorrespondenceView key={doc.id} doc={doc} />)}
      {page === 'particles' && <ParticleArrangements doc={particleCase} />}
      <FiniteFigureLinks locale={locale} />
    </div>
  )
}
