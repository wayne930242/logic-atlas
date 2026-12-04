import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import * as ground from '../index.ts'
import * as cases from '../cases/index.ts'
import { LightConeView, spacetimeInterval } from '../spacetime/index.ts'
import { journeys, separations } from '../spacetime/cases/index.ts'

it('computes Fig. 1 intervals relative to the vertex, including a translated 3D null separation', () => {
  const vertex = { x: 0, t: 0 }
  expect([{ x: 0, t: 3 }, { x: 2, t: 2 }, { x: 4, t: 0 }].map(p => spacetimeInterval(vertex, p))).toEqual([
    { value: 9, kind: 'timelike' }, { value: 0, kind: 'lightlike' }, { value: -16, kind: 'spacelike' },
  ])
  expect(spacetimeInterval({ x: 1, y: 2, z: 3, t: 1 }, { x: 1, y: 5, z: 7, t: 3.5 }, 2)).toEqual({ value: 0, kind: 'lightlike' })
})

it('shows the three separations and keeps both thief journeys timelike from event 2', () => {
  const html = renderToStaticMarkup(<LightConeView doc={separations} />)
  for (const kind of ['timelike', 'lightlike', 'spacelike']) expect(html).toContain(`data-interval="${kind}"`)
  const [vertex, ...events] = separations.panels[0].events
  expect(events.map(p => spacetimeInterval(vertex, p).kind)).toEqual(['timelike', 'lightlike', 'spacelike'])
  expect(journeys.panels.map(p => {
    const [start, car, ride] = p.events
    return [spacetimeInterval(start, ride).kind, spacetimeInterval(car, ride).kind]
  })).toEqual([['timelike', 'timelike'], ['spacelike', 'timelike']])
  // Non-transitivity: 1–2 spacelike in both scenarios, 2–3 (2–3′) timelike, stated in the figure too.
  expect(journeys.panels.map(p => spacetimeInterval(p.events[0], p.events[1]).kind)).toEqual(['spacelike', 'spacelike'])
  const fig2 = renderToStaticMarkup(<LightConeView doc={journeys} locale="en" />)
  expect(fig2).toContain('data-pair="2-3" data-interval="timelike"')
  expect(fig2).toContain('data-pair="2-3′" data-interval="timelike"')
  expect(fig2).toContain('<li data-interval="spacelike"><b>Event 2</b>')
})

it('checks the §4 proposals against both sphere worlds and French’s bosons, with a separate one-bundle reading', async () => {
  expect(cases.loadIdentityComparisons).toBeTypeOf('function')
  const comparison = await cases.loadIdentityComparisons()
  const { rows } = comparison
  expect(rows.map(r => r.doc.id)).toEqual(['black-spheres-2mi', 'coinciding-spheres', 'symmetric-bosons', 'multilocated-bundle'])
  for (const [n, row] of rows.entries()) {
    const parsed = ground.parseGroundJson(row.doc)
    if (!parsed.ok) throw Error(JSON.stringify(parsed.errors))
    const result = ground.analyzePair(parsed.compiled, parsed.compiled.defaults, ...row.pair)
    const verdicts = Object.fromEntries(result.proposals.map(p => [p.id, p.verdict]))
    expect(result.discernment.same).toBe(n === 3)
    expect(verdicts).toMatchObject({ parthood: 'explained', zeroIdentity: n === 3 ? 'explained' : 'no-ground', zeroExtended: 'same-ground', refusal: 'offers-no-ground' })
    if (n === 2) expect(result.discernment).toMatchObject({ sharesQualitative: true, weak: { holds: false }, propertyDiscernible: { holds: false } })
  }
  for (const [locale, label] of [['zh-TW', '不提供立基'], ['en', 'offers no ground']] as const) {
    const html = renderToStaticMarkup(<ground.ProposalTable locale={locale} {...comparison} />)
    expect(html).toContain(locale === 'en' ? 'Multilocation' : '多地存在')
    expect(html).toContain(locale === 'en' ? '>one object<' : '>一個對象<')
    for (const text of [label, 'Hawley', 'data-verdict="no-ground"', 'data-verdict="offers-no-ground"', 'data-verdict="same-ground"']) expect(html).toContain(text)
  }
})

it('does not let a grounding claim reference a missing clause as if it were the empty ground', async () => {
  const { rows } = await cases.loadIdentityComparisons()
  const result = ground.parseGroundJson({ ...rows[0]?.doc, ground: { claims: [{ id: 'wrong', proposal: 'zeroIdentity', clause: 'distinctness' }] } })
  expect(result.ok ? [] : result.errors).toMatchObject([{ code: 'absent-clause', where: 'ground.claims.0.clause' }])
})
