import { useLocale } from '../../components/i18n/messages.ts'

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
  unequal: (a: number, b: number) => `F 有 ${a} 項，G 有 ${b} 項；任何配法都不會是一一對應。`,
  missing: (x: string) => `${x} 沒有配對`,
  multiple: (x: string, n: number) => `${x} 有 ${n} 個配對`,
  remove: (x: string, y: string) => `從 F 移去 ${x}，從 G 移去 ${y}，再把原先與兩者相配的成員配在一起。`,
  count: (n: number) => `${n} 種排列`,
  box: (n: number, contents: string) => `狀態 ${n}：${contents}`,
  occupancy: (n: number) => `${n} 個粒子`,
  empty: '空',
  MB: '交換兩個有標記的粒子，分居兩盒的情形要算兩次。',
  BE: '不計粒子標記；兩個粒子可以佔同一狀態。',
  FD: '不計粒子標記；每個單粒子狀態至多容納一個粒子。',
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
  unequal: (a, b) => `F has ${a} members and G has ${b}; no pairing can be a bijection.`,
  missing: (x) => `${x} has no partner`,
  multiple: (x, n) => `${x} has ${n} partners`,
  remove: (x, y) => `Remove ${x} from F and ${y} from G. Pair their former partners if they remain.`,
  count: (n) => `${n} ${n === 1 ? 'arrangement' : 'arrangements'}`,
  box: (n, contents) => `State ${n}: ${contents}`,
  occupancy: (n) => `${n} ${n === 1 ? 'particle' : 'particles'}`,
  empty: 'empty',
  MB: 'With labelled particles, one in each box counts twice: swapping the particles changes the arrangement.',
  BE: 'Ignore particle labels. Both particles may occupy the same state.',
  FD: 'Ignore particle labels. Each one-particle state can hold at most one particle.',
}

export const PAIRING_MESSAGES = { en, 'zh-TW': zh }
export function usePairingMessages() {
  return PAIRING_MESSAGES[useLocale()]
}
