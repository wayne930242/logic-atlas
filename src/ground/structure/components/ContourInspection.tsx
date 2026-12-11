import type { ReactNode } from 'react'
import type { ContourItem, useContourInspection } from './use-contour-inspection.ts'

export function Inspectable({ item, inspection, children }: { item: ContourItem; inspection: ReturnType<typeof useContourInspection>; children: ReactNode }) {
  return <g className="ca-gs-inspectable" {...inspection.bindings(item)}>
    {inspection.selected?.id !== item.id && <title>{item.name}</title>}
    {children}
  </g>
}

export function ContourTooltip({ item, id, left, width, top, bottom }: { item: ContourItem; id: string; left: number; width: number; top: number; bottom: number }) {
  const w = Math.min(width - 4, 18 + [...item.name].reduce((n, c) => n + (c.charCodeAt(0) > 0x2fff ? 14 : 8), 0))
  const x = Math.max(left+2, Math.min(left+width-w-2, item.x-w/2))
  const y = item.top-31 > top ? item.top-31 : Math.min(bottom-25, item.bottom+5)
  return <g id={id} role="tooltip" className="ca-gs-contour-tip" transform={`translate(${x} ${y})`}>
    <rect width={w} height="24" rx="4" />
    <text x={w/2} y="16.5" textAnchor="middle">{item.name}</text>
  </g>
}
