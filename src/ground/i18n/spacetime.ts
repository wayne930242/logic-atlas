import type { Locale } from '../../engine/types.ts'

interface ConeMessages {
  readonly event: (id: string) => string
  readonly vertex: string
  readonly timelike: string
  readonly lightlike: string
  readonly spacelike: string
  readonly details: string
}
export const CONE_TEXT: Readonly<Record<Locale, ConeMessages>> = {
  'zh-TW': { event: id => `事件 ${id}`, vertex: '頂點', timelike: '類時間隔', lightlike: '類光間隔', spacelike: '類空間隔', details: '相對於頂點的間隔（示意座標，c = 1）' },
  en: { event: id => `Event ${id}`, vertex: 'vertex', timelike: 'timelike', lightlike: 'lightlike', spacelike: 'spacelike', details: 'Intervals from the vertex (schematic coordinates, c = 1)' },
}
