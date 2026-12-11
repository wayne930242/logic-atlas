interface Point { readonly x: number; readonly y: number }

/** Atoms in convex position: the hull of any selection excludes every unselected atom.
 * On larger planes keep the maximum contour padding below the distance to the chord
 * joining an atom's two neighbours. Coordinates depend only on the document, never the claim.
 */
export function atomPlane(atoms: readonly string[], loopRadius: number) {
  const n = atoms.length
  const fusionRadius = (size: number) => loopRadius + 5 + 12 * size
  const pad = fusionRadius(n) + 16
  const radius = Math.max(88, pad / (1 - Math.cos(2 * Math.PI / Math.max(3, n))))
  const points = new Map(atoms.map((id, i) => {
    const a = Math.PI + 2 * Math.PI * i / n
    return [id, { x: n === 1 ? 0 : Math.round(radius * Math.cos(a)), y: n === 1 ? 0 : Math.round(radius * Math.sin(a)) }]
  }))
  const vertices = [...points.values()]
  return { points, fusionRadius, bounds: {
    left: Math.min(...vertices.map(p => p.x)) - pad, right: Math.max(...vertices.map(p => p.x)) + pad,
    top: Math.min(...vertices.map(p => p.y)) - pad, bottom: Math.max(...vertices.map(p => p.y)) + pad,
  } }
}

/** Boundary of conv(vertices) + a disc. Two vertices make a capsule; one makes a circle.
 * The input inherits the clockwise order of the plane. The empty state has no atom hull.
 */
export function contour(vertices: readonly Point[], r: number): string {
  const first = vertices[0]
  if (!first) return ''
  if (vertices.length === 1) return `M${first.x-r},${first.y}a${r},${r} 0 1 1 ${2*r},0a${r},${r} 0 1 1 ${-2*r},0Z`
  const xy = (x: number, y: number) => `${Number(x.toFixed(2))},${Number(y.toFixed(2))}`
  const normals = vertices.map((p, i) => {
    const q = vertices[(i+1) % vertices.length]!
    const dx = q.x-p.x, dy = q.y-p.y, length = Math.hypot(dx, dy)
    return { x: r*dy/length, y: -r*dx/length }
  })
  return vertices.map((p, i) => {
    const a = normals[(i+vertices.length-1) % vertices.length]!, b = normals[i]!
    return `${i ? 'L' : 'M'}${xy(p.x+a.x, p.y+a.y)}A${r},${r} 0 0 1 ${xy(p.x+b.x, p.y+b.y)}`
  }).join('') + 'Z'
}
