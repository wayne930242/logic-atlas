import { useLocale } from '../../components/i18n/messages.ts'
import type { FiniteProblem } from '../engine/finite-problems.ts'

const blocksText = (blocks: readonly (readonly string[])[]) => `{${blocks.map((b) => `{${b.join(',')}}`).join(',')}}`

const zh = {
  classifications: '相配關係與分割',
  correspondence: '一一對應',
  particles: '兩個粒子、兩個狀態',
  matching: '線段連接相配的兩項；每項也與自身相配。',
  division: '虛線分開兩個等價類。',
  order: '由上往下，每條線合併兩類。每一類中的成員兩兩相配，才是 M 關係。',
  classes: (n: number) => `${n} 類`,
  maximal: '極大',
  fewest: '類數最少',
  excluded: '非 M 關係',
  yes: (r: string) => `${r} 是一一對應：兩邊的成員都恰好有一個配對。`,
  no: (r: string) => `${r} 不是一一對應。`,
  unequal: (f: string, a: number, g: string, b: number) => `${f} 有 ${a} 項，${g} 有 ${b} 項；任何配法都不會是一一對應。`,
  missing: (x: string) => `${x} 沒有配對`,
  multiple: (x: string, n: number) => `${x} 有 ${n} 個配對`,
  remove: (x: string, f: string, y: string, g: string) => `從 ${f} 移去 ${x}，從 ${g} 移去 ${y}，再把原先與兩者相配的成員配在一起。`,
  count: (n: number) => `${n} 種排列`,
  box: (n: number, contents: string) => `狀態 ${n}：${contents}`,
  occupancy: (n: number) => `${n} 個粒子`,
  empty: '空',
  rules: { MB: '馬克士威–波茲曼統計', BE: '玻色–愛因斯坦統計', FD: '費米–狄拉克統計' },
  MB: '交換兩個有標記的粒子，分居兩盒的情形要算兩次。',
  BE: '不計粒子標記；兩個粒子可以佔同一狀態。',
  FD: '不計粒子標記；每個單粒子狀態至多容納一個粒子。',
  docInvalid: '這個案例無法繪出：',
  problem: (p: FiniteProblem): string => {
    switch (p.code) {
      case 'item-count':
        return `相配圖需要 1 到 ${p.limit} 項，這裡有 ${p.count} 項。`
      case 'duplicate-member':
        return `${p.element} 列了兩次。`
      case 'unknown-endpoint':
        return `相配線段的端點 ${p.element} 不在項目中。`
      case 'unknown-partition':
        return `排列順序中的 ${blocksText(p.blocks)} 不是這些項目的分割。`
      case 'pair-outside':
        return `配對 ${p.left} → ${p.right} 不在兩個概念之間。`
      case 'remove-outside':
        return `要移去的 ${p.element} 不在它的概念中。`
      case 'remove-needs-bijection':
        return '只有一一對應才能移去一對成員。'
    }
  },
}

const en: typeof zh = {
  classifications: 'Matching and partitions',
  correspondence: 'One-one correspondence',
  particles: 'Two particles in two states',
  matching: 'A line joins matching items. Each item also matches itself.',
  division: 'The dashed line separates the two classes.',
  order: 'Read downwards: each line merges two classes. A partition is an M-relation only if all members of each class match one another.',
  classes: (n) => `${n} ${n === 1 ? 'class' : 'classes'}`,
  maximal: 'maximal',
  fewest: 'fewest classes',
  excluded: 'not an M-relation',
  yes: (r) => `${r} is a bijection: every member on each side has exactly one partner.`,
  no: (r) => `${r} is not a bijection.`,
  unequal: (f, a, g, b) => `${f} has ${a} members and ${g} has ${b}; no pairing can be a bijection.`,
  missing: (x) => `${x} has no partner`,
  multiple: (x, n) => `${x} has ${n} partners`,
  remove: (x, f, y, g) => `Remove ${x} from ${f} and ${y} from ${g}. Pair their former partners if they remain.`,
  count: (n) => `${n} ${n === 1 ? 'arrangement' : 'arrangements'}`,
  box: (n, contents) => `State ${n}: ${contents}`,
  occupancy: (n) => `${n} ${n === 1 ? 'particle' : 'particles'}`,
  empty: 'empty',
  rules: { MB: 'Maxwell–Boltzmann statistics', BE: 'Bose–Einstein statistics', FD: 'Fermi–Dirac statistics' },
  MB: 'With labelled particles, one in each box counts twice: swapping the particles changes the arrangement.',
  BE: 'Ignore particle labels. Both particles may occupy the same state.',
  FD: 'Ignore particle labels. Each one-particle state can hold at most one particle.',
  docInvalid: 'This case cannot be drawn:',
  problem: (p) => {
    switch (p.code) {
      case 'item-count':
        return `A matching needs 1 to ${p.limit} items; this one has ${p.count}.`
      case 'duplicate-member':
        return `${p.element} is listed twice.`
      case 'unknown-endpoint':
        return `The matching line's end ${p.element} is not an item.`
      case 'unknown-partition':
        return `${blocksText(p.blocks)} in the order is not a partition of the items.`
      case 'pair-outside':
        return `The pair ${p.left} → ${p.right} does not run between the two concepts.`
      case 'remove-outside':
        return `${p.element}, to be removed, is not in its concept.`
      case 'remove-needs-bijection':
        return 'Removing a pair of members needs a bijection.'
    }
  },
}

export const PAIRING_MESSAGES = { en, 'zh-TW': zh }
export function usePairingMessages() {
  return PAIRING_MESSAGES[useLocale()]
}
