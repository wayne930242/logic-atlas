import type { Locale } from '../../../engine/types.ts'
import type { StructureProblemWording } from '../data/problems.ts'
import type { ParthoodVerdict } from '../engine/parthood.ts'

/** The structure figures' interface text in Traditional Chinese, the default; its shape is {@link StructureMessages}. */

const ZH_PROBLEMS: StructureProblemWording = {
  join: (where, message) => `${where}：${message}`,
  messages: {
    'not-json': (p) => `不是 JSON：${p.detail}`,
    'too-large': () => '文件太大了',
    schema: (p) => p.message['zh-TW'],
    'wrong-kind': (p) => `這個圖畫的是 ${p.expected} 文件，不是 ${p.got}`,
    'duplicate-id': (p) => `${p.id} 用了兩次`,
    'unknown-atom': (p) => `沒有原子狀態 ${p.id}`,
    'unknown-statement': (p) => `沒有語句 ${p.id}`,
    'unknown-node': (p) => `沒有節點或個體 ${p.id}`,
    'unknown-preset': (p) => `沒有預設 ${p.id}`,
    'ground-cycle': (p) => `${p.node} 部分立基自身，但立基是非自反的（只有省略號可以列自己）`,
    'priority-direction': (p) => `${p.order} 把 ${p.a} 與 ${p.b} 排成一樣基礎，但其中一個部分立基另一個`,
  },
}

export const STRUCTURE_ZH = {
  locale: 'zh-TW' as Locale,
  problems: ZH_PROBLEMS,
  docInvalid: '這個案例無法繪出：',
  details: '計算細節',
  download: '下載圖片',
  presetsHeading: '預設',
  presetMismatch: '結果與這一步的預期不同。',
  list: (xs: readonly string[]) => xs.join('、'),
  none: '沒有',
  modes: { grounding: '立基結構', parthood: '部分關係模型', truthmaker: '真值製造者模型' },
  truthmaker: { first: '第一個條件：', second: '第二個條件：', verifier: (symbol: string) => `${symbol} 的驗證者`, fusion: (symbol: string) => `⊔|${symbol}|：${symbol} 所有驗證者的融合`, atom: (whole: string[], part: string[]) => [whole.length ? `${whole.join('、')} 的驗證者` : '', part.length ? `${part.join('、')} 的驗證者的一部分` : ''].filter(Boolean).join('；'), holds: '立基成立', fails: '立基不成立' },
  grounding: {
    figure: (n: number) => `立基結構，${n} 個節點`,
    holds: '每個非基礎節點都有一組只含基礎節點的完整立基。',
    fails: '有些非基礎節點沒有只含基礎節點的完整立基。',
    fundamental: '基礎節點：',
    noFundamental: '沒有基礎節點。',
    unfounded: '找不到這種立基的節點：',
    descent: '無窮下降：',
    noDescent: '沒有無窮下降。',
    finite: '省略號表示後面還有無窮多個節點。完整立基中的節點可以用它自己的完整立基取代，部分立基則可以沿著鏈逐步推得。除此之外，圖中不另假定其他立基關係。',
    legend: {
      full: '實線：上方節點由下方節點完整立基',
      partial: '虛線：部分立基',
      proper: '點線：真部分立基',
      box: '連到方框：由框內節點共同完整立基',
      arrow: '箭頭：箭尾的節點立基箭頭所指的節點',
    },
    priorities: '優先序',
    showPriority: (label: string) => `顯示 ${label}`,
    listedHeading: '列出的完整立基',
    cutHeading: '只含基礎節點的完整立基',
    tail: '⋯',
    /** Between a node and the none text when Full Cut finds no fundamental ground for it. */
    noCut: '：',
  },
  parthood: {
    figure: (n: number) => `部分關係模型，${n} 個個體`,
    selectIndividual: (name: string) => `選擇 ${name}`,
    verdict: (v: ParthoodVerdict, same: boolean): string => {
      switch (v) {
        case 'explained':
          return same ? '這個個體是自己的部分，符合同一條款。' : '至少有一方不是另一方的部分，因此符合相異條款。'
        case 'no-ground':
          return '這個個體不是自己的部分，不符合同一條款。'
        case 'necessitation-conflict':
          return '兩個個體互為部分，同一條款卻把它們判成同一個。'
      }
    },
    relation: (a: string, b: string, aInB: boolean, bInA: boolean) => `${a}${aInB ? '是' : '不是'} ${b} 的部分；${b}${bInA ? '是' : '不是'} ${a} 的部分。`,
    self: (a: string, own: boolean) => (own ? `${a}是自己的部分。` : `${a}不是自己的部分。`),
    shared: '共同的部分：',
    noShared: '沒有共同的部分。',
    antisymmetric: '反對稱性成立：沒有兩個相異的個體互為部分。',
    notAntisymmetric: (a: string, b: string) => `反對稱性不成立：${a} 與 ${b} 互為部分，卻是兩個個體，所以推不出 ${a} = ${b}。`,
    atoms: '原子（除自身外沒有部分）：',
    noAtoms: '沒有原子。',
    legend: '直線：下方個體是上方個體的部分（部分關係遞移，自身部分不畫）；橫線：互為部分。',
    continues: '⋯：它還有沒畫出來的部分。',
    partsHeading: '每個個體的部分',
    partsOf: (x: string, parts: string) => `${x}：${parts}`,
    linesHeading: '圖上的線（遞移化簡）',
  },
}

export type StructureMessages = typeof STRUCTURE_ZH
