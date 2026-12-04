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
  modes: { grounding: '立基結構', parthood: '部分關係模型' },
  grounding: {
    figure: (n: number) => `立基結構，${n} 個節點`,
    question: '每個非基礎的節點，都有一組只由基礎節點組成的完整立基嗎？',
    holds: '有：每個非基礎節點都由基礎節點完整立基',
    fails: '沒有：有節點找不到只由基礎節點組成的完整立基',
    fundamental: '基礎節點：',
    noFundamental: '沒有基礎節點。',
    unfounded: '找不到這種立基的節點：',
    descent: '無窮下降：',
    noDescent: '沒有無窮下降。',
    finite: '只畫出有限的前段；省略號代表其餘無窮多個節點，其間只假定完整切割與遞移性推得出的立基。',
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
    cutHeading: '經完整切割找到、只含基礎節點的完整立基',
    tail: '⋯',
    /** Between a node and the none text when Full Cut finds no fundamental ground for it. */
    noCut: '：',
  },
  parthood: {
    figure: (n: number) => `部分關係模型，${n} 個個體`,
    selectIndividual: (name: string) => `選擇 ${name}`,
    question: (a: string, b: string, same: boolean) => (same ? `部分關係提議能說明 ${a} 為什麼與自身同一嗎？` : `部分關係提議能說明 ${a} 與 ${b} 為什麼相異嗎？`),
    verdict: (v: ParthoodVerdict, same: boolean): string => {
      switch (v) {
        case 'explained':
          return same ? '能：它是自己的部分，同一條款的立基成立' : '能：至少有一方不是另一方的部分'
        case 'no-ground':
          return '不能：它不是自己的部分，同一條款的立基不成立'
        case 'necessitation-conflict':
          return '會把兩者判成同一個，但模型裡有兩個'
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
