// What a browser downloads for each package entry: the entry file in dist/ plus every file it imports
// statically, transitively (dynamic `import()` chunks, such as one case's data or the image export, are
// left out: they load on demand). `#case-preload` resolves to its browser (`default`) target; bare imports
// (react, react-dom, katex, zod) are peer or regular dependencies the host bundles once, so they are listed
// but not counted. Gzip is zlib's default level, per file.
//
// Fails when an entry with a budget below goes over it, or when a case's data is in the playground's
// static closure. Run after `pnpm build:lib`: `node scripts/check-size.mjs [--json]`.
import { readFileSync } from 'node:fs'
import { dirname, join, normalize, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'
import { parseSync } from 'vite'

/**
 * Budgets in bytes for an entry's static closure, set from the measured size plus about 10%
 * (`./causal/playground` at 0.24.0: 379.3 kB raw, 120.7 kB gzip; 0.23.0's one entry was 929.6 kB, 244.2 kB).
 */
export const BUDGETS = {
  './causal/playground': { raw: 420_000, gzip: 133_000 },
  // Set at 0.25.0 from the measured size plus about 10% (102.7 kB raw, 27.8 kB gzip, one file).
  './modal': { raw: 113_000, gzip: 30_600 },
  // The ground build (vite.lib.ground.config.ts) ships minified: ./ground, ./ground/cases, ./ground/pairing,
  // ./ground/spacetime and their cases are measured minified. Set from the tree that joins the ground figures
  // plus about 10%: ./ground 100.0 kB raw, 31.4 kB gzip (gzip capped at the first unminified
  // budget, 34 000); the four cases 13.0 kB, 3.6 kB.
  './ground': { raw: 110_000, gzip: 34_000 },
  './ground/cases': { raw: 14_300, gzip: 4_000 },
  // Finite matching, pairing and arrangement diagrams (minified): 18.6 kB raw, 7.6 kB gzip; cases 1.6 kB, 0.8 kB.
  './ground/pairing': { raw: 20_500, gzip: 8_400 },
  './ground/pairing/cases': { raw: 1_750, gzip: 900 },
  // Light cones (minified): 4.4 kB raw, 2.0 kB gzip; cases 1.4 kB, 0.8 kB.
  './ground/spacetime': { raw: 4_850, gzip: 2_250 },
  './ground/spacetime/cases': { raw: 1_600, gzip: 920 },
  // Section IV, fetched on demand apart from the synchronous cases registry (minified): 3.1 kB raw, 1.6 kB gzip.
  './ground/cases (identity comparison)': { raw: 3_400, gzip: 1_800 },
  // The structure build (vite.lib.ground-structure.config.ts) is not minified: 47.7 kB raw, 14.7 kB gzip; the nine
  // cases 12.7 kB, 2.9 kB, measured on the same tree, plus about 10%.
  './ground/structure': { raw: 52_500, gzip: 16_200 },
  './ground/structure/cases': { raw: 13_900, gzip: 3_200 },
}

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))

/** All static import and re-export sources, including adjacent statements in minified ESM. */
function staticSources(path, code) {
  const { module, errors } = parseSync(path, code)
  if (errors.length) throw new Error(`cannot measure invalid ESM: ${path}`)
  return [...module.staticImports.map(i => i.moduleRequest.value), ...module.staticExports.flatMap(e => e.entries.flatMap(v => v.moduleRequest ? [v.moduleRequest.value] : []))]
}

/** A `#` import's browser target, from package.json `imports`. */
function packageImport(spec) {
  const target = pkg.imports?.[spec]
  if (target === undefined) throw new Error(`package.json imports has no ${spec}`)
  return join(root, typeof target === 'string' ? target : target.default)
}

/** The static closure of `entry` (an absolute path): files with sizes, and the bare imports it leaves out. */
export function closure(entry) {
  const files = new Map()
  const bare = new Set()
  const visit = (path) => {
    if (files.has(path)) return
    const code = readFileSync(path)
    files.set(path, { raw: code.length, gzip: gzipSync(code).length })
    for (const spec of staticSources(path, code.toString('utf8'))) {
      if (spec.startsWith('.')) visit(normalize(join(dirname(path), spec)))
      else if (spec.startsWith('#')) visit(packageImport(spec))
      else bare.add(spec)
    }
  }
  visit(entry)
  let raw = 0
  let gzip = 0
  for (const f of files.values()) {
    raw += f.raw
    gzip += f.gzip
  }
  return { files: [...files.keys()].map((f) => relative(root, f)), bare: [...bare].sort(), raw, gzip }
}

/** Every JS entry of package.json `exports`, by subpath. */
export function entries() {
  const out = {}
  for (const [key, value] of Object.entries(pkg.exports)) {
    const file = typeof value === 'string' ? value : value.import
    if (file.endsWith('.js')) out[key] = join(root, file)
  }
  return out
}

function kb(n) {
  return `${(n / 1000).toFixed(1)} kB`
}

function main() {
  const report = {}
  const files = entries()
  for (const [key, file] of Object.entries(files)) report[key] = closure(file)
  // Follow the built import (not a dist glob: local builds can leave old hashes there).
  const registry = files['./ground/cases']
  const code = readFileSync(registry, 'utf8')
  const comparisons = parseSync(registry, code).module.dynamicImports.flatMap(({ moduleRequest: { start, end } }) => {
    const hit = /^(["'`])(\.\/ground-chunks\/identity-element-[\w-]+\.js)\1$/.exec(code.slice(start, end))
    return hit ? [join(dirname(registry), hit[2])] : []
  })
  if (comparisons.length !== 1) throw new Error('Expected one on-demand identity comparison chunk from ./ground/cases')
  report['./ground/cases (identity comparison)'] = closure(comparisons[0])
  if (process.argv.includes('--json')) {
    console.log(JSON.stringify(report, null, 2))
  } else {
    for (const [key, r] of Object.entries(report)) {
      console.log(`${key.padEnd(14)} ${kb(r.raw).padStart(10)} raw ${kb(r.gzip).padStart(10)} gzip  ${r.files.length} files`)
    }
  }
  const failures = []
  for (const [key, budget] of Object.entries(BUDGETS)) {
    const r = report[key]
    if (r === undefined) {
      failures.push(`${key}: no such entry in package.json exports`)
      continue
    }
    if (r.raw > budget.raw) failures.push(`${key}: ${r.raw} bytes raw, budget ${budget.raw}`)
    if (r.gzip > budget.gzip) failures.push(`${key}: ${r.gzip} bytes gzip, budget ${budget.gzip}`)
  }
  // The modal figures are built apart (vite.lib.modal.config.ts): no other entry may load their code.
  for (const [key, r] of Object.entries(report)) {
    if (key !== './modal' && r.files.some((f) => /(^|[/\\])modal(-chunks[/\\]|\.js$)/.test(f))) failures.push(`${key} statically imports the modal build`)
  }
  // The ground figures and cases are built apart too (vite.lib.ground.config.ts); the figures never load the cases.
  const GROUND_BUILD = /(^|[/\\])(ground(?:-[\w-]+)?\.js$|ground-chunks[/\\])/
  for (const [key, r] of Object.entries(report)) {
    if (!key.startsWith('./ground') && r.files.some((f) => GROUND_BUILD.test(f))) failures.push(`${key} statically imports the ground build`)
  }
  // No figure entry loads a cases file (ground-cases.js, ground-pairing-cases.js, ground-spacetime-cases.js, ground-structure-cases.js).
  for (const [entry, r] of Object.entries(report)) {
    if (entry.startsWith('./ground') && !entry.endsWith('/cases') && r.files.some(f => /[/\\]ground(?:-[\w-]+)?-cases\.js$/.test(f))) failures.push(`${entry} statically imports case data`)
  }
  // The structure figures and cases are a third build (vite.lib.ground-structure.config.ts); only they load it.
  const STRUCTURE_BUILD = /(^|[/\\])(ground-structure(-cases)?\.js$|ground-structure-chunks[/\\])/
  for (const [key, r] of Object.entries(report)) {
    if (!key.startsWith('./ground/structure') && r.files.some((f) => STRUCTURE_BUILD.test(f))) failures.push(`${key} statically imports the ground/structure build`)
  }
  // Only the spacetime entries load the spacetime figures and cases.
  for (const [key, r] of Object.entries(report)) {
    if (!key.startsWith('./ground/spacetime') && r.files.some(f => /ground-spacetime(-cases)?\.js$/.test(f))) failures.push(`${key} statically imports spacetime`)
  }
  const playground = report['./causal/playground']
  const caseChunks = playground?.files.filter((f) => /[/\\]cases[/\\]/.test(f)) ?? []
  if (caseChunks.length > 0) failures.push(`./causal/playground statically imports case data: ${caseChunks.join(', ')}`)
  if (failures.length > 0) {
    console.error(`size check failed:\n  ${failures.join('\n  ')}`)
    process.exit(1)
  }
  console.log('size check passed')
}

if (process.argv[1] !== undefined && fileURLToPath(import.meta.url) === normalize(process.argv[1])) main()
