import { useId, useState } from 'react'
import type { KeyboardEvent, MouseEvent, PointerEvent } from 'react'

export interface ContourItem {
  id: string
  name: string
  x: number
  top: number
  bottom: number
}

export function useContourInspection() {
  const tooltipId = useId()
  const [picked, setPicked] = useState<{ item: ContourItem; by: 'hover' | 'focus' | 'pin' }>()
  const clear = () => setPicked(undefined)
  const bindings = (item: ContourItem) => {
    const pin = () => setPicked(p => p?.by === 'pin' && p.item.id === item.id ? undefined : { item, by: 'pin' })
    return {
      role: 'button' as const, tabIndex: 0, 'aria-label': item.name,
      'aria-pressed': picked?.by === 'pin' && picked.item.id === item.id,
      'aria-describedby': picked?.item.id === item.id ? tooltipId : undefined,
      'data-emphasis': picked ? (picked.item.id === item.id ? 'active' : 'dim') : undefined,
      onPointerEnter: (e: PointerEvent<SVGGElement>) => {
        if (e.pointerType !== 'touch') setPicked(p => p?.by === 'pin' && p.item.id === item.id ? p : { item, by: 'hover' })
      },
      onPointerLeave: () => setPicked(p => p?.by === 'hover' && p.item.id === item.id ? undefined : p),
      onFocus: () => setPicked({ item, by: 'focus' }),
      onBlur: () => setPicked(p => p?.item.id === item.id ? undefined : p),
      onClick: (e: MouseEvent<SVGGElement>) => { e.stopPropagation(); pin() },
      onKeyDown: (e: KeyboardEvent<SVGGElement>) => {
        if (e.key === 'Escape') clear()
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pin() }
      },
    }
  }
  return { selected: picked?.item, bindings, tooltipId, clear }
}
