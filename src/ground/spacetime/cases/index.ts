import type { ConePoint, LightConeDoc } from '../model.ts'
import text from './labels.json'

const source = 'Erica Shumener, “The Distinctness of Objects Near and Far”, Philosophy and Phenomenological Research 112 (2026), 406–420'
const vertex = { id: '1', x: 0, t: 0 }
export const separations = {
  source: `${source}, Fig. 1.`,
  panels: [{ title: text.classes, events: [vertex, { id: '2', x: 0, t: 3 }, { id: '3', x: 2, t: 2 }, { id: '4', x: 4, t: 0 }] }],
} as const satisfies LightConeDoc

const husband = { ...vertex, label: text.sandwich }
const car = { id: '2', x: 2, t: 0, label: text.car }
const drive = { id: '3', x: 2, t: 4, label: text.drive }
const flight = { id: '3′', x: 5, t: 4, label: text.flight }
const tracks = (ride: ConePoint) => [
  { label: text.husband, points: [{ x: 0, t: -5 }, husband, { x: 0, t: 6 }] },
  { label: text.thief, points: [{ x: 2, t: -5 }, car, ride, { x: ride.x, t: 6 }] },
]
export const journeys = {
  source: `${source}, Fig. 2.`,
  panels: [
    // Shumener's argument turns on non-transitivity: 1–2 spacelike, 2–3 timelike, yet 1–3 timelike or spacelike.
    { title: text.road, events: [husband, car, drive], worldlines: tracks(drive), pairs: [['2', '3']] },
    { title: text.space, events: [husband, car, flight], worldlines: tracks(flight), pairs: [['2', '3′']] },
  ],
} as const satisfies LightConeDoc
