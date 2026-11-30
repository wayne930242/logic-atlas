import { DEFAULT_URL } from '../../components/export/cite.ts'

export function downloadGraph(figure: HTMLElement) {
  const svg = figure.querySelector<SVGSVGElement>('svg.ca-ground-structure')
  if (!svg) return
  const copy = svg.cloneNode(true) as SVGSVGElement
  const originals = svg.querySelectorAll('*')
  copy.querySelectorAll('*').forEach((el, i) => {
    const styles = getComputedStyle(originals[i]!)
    for (const key of ['fill', 'stroke', 'stroke-width', 'stroke-dasharray', 'font-family', 'font-size', 'font-weight', 'font-style']) el.setAttribute(key, styles.getPropertyValue(key))
    for (const key of ['role', 'tabindex', 'aria-pressed']) el.removeAttribute(key)
  })
  const box = svg.viewBox.baseVal
  const result = figure.querySelector('.ca-ground-headline')?.textContent ?? ''
  const width = Math.max(box.width + 32, result.length * 16 + 32)
  copy.setAttribute('viewBox', `${box.x - (width - box.width) / 2} ${box.y - 8} ${width} ${box.height + 54}`)
  copy.setAttribute('width', String(width))
  copy.setAttribute('height', String(box.height + 54))
  const credit = document.createElementNS(svg.namespaceURI, 'metadata')
  credit.textContent = `logic-atlas · ${DEFAULT_URL}`
  copy.append(credit)
  copy.style.background = getComputedStyle(figure).backgroundColor
  const label = document.createElementNS(svg.namespaceURI, 'text')
  label.setAttribute('x', String(box.x + box.width / 2))
  label.setAttribute('y', String(box.y + box.height + 25))
  label.setAttribute('text-anchor', 'middle')
  label.setAttribute('fill', getComputedStyle(figure).color)
  label.textContent = result
  copy.append(label)
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(copy)], { type: 'image/svg+xml' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'ground-figure.svg'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
