import type { Locale } from '../../engine/types.ts'

interface ConeMessages {
  readonly event: (id: string) => string
  readonly pair: (a: string, b: string) => string
  readonly vertex: string
  readonly timelike: string
  readonly lightlike: string
  readonly spacelike: string
  readonly details: string
}
export const CONE_TEXT: Readonly<Record<Locale, ConeMessages>> = {
  'zh-TW': { event: id => `事件 ${id}`, pair: (a, b) => `事件 ${a} 到事件 ${b}`, vertex: '頂點', timelike: '類時間隔', lightlike: '類光間隔', spacelike: '類空間隔', details: '間隔的計算（示意座標，c = 1）' },
  en: { event: id => `Event ${id}`, pair: (a, b) => `Event ${a} to Event ${b}`, vertex: 'vertex', timelike: 'timelike', lightlike: 'lightlike', spacelike: 'spacelike', details: 'How the intervals are computed (schematic coordinates, c = 1)' },
}
