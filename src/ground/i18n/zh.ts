import type { Locale } from '../../engine/types.ts'
import type { GroundProblemWording } from '../engine/errors.ts'
import type { Printed } from '../engine/print.ts'
import type { ProposalVerdict } from '../engine/proposals.ts'

/** The ground figures' interface text in Traditional Chinese, the default; its shape is the {@link GroundMessages} type. */

const pos = (p: { readonly position: number }): string => `（第 ${p.position + 1} 個字）`
const list = (xs: readonly string[]): string => xs.join('、')

const ZH_PROBLEMS: GroundProblemWording = {
  join: (where, message) => `${where}：${message}`,
  messages: {
    'parse-unexpected-character': (p) => `看不懂字元 ${p.character}${pos(p)}`,
    'parse-unexpected-token': (p) => `多出了 ${p.token}${pos(p)}`,
    'parse-unexpected-end': (p) => `公式還沒寫完${pos(p)}`,
    'parse-expected': (p) => `這裡要有 ${p.expected}${pos(p)}`,
    'unknown-symbol': (p) => `${p.name} 不是對象、性質、關係、定義或約束變數（${p.formula}）`,
    'wrong-arity': (p) => `${p.name} 要 ${p.expected} 個論元，這裡有 ${p.got} 個（${p.formula}）`,
    'wrong-sort': (p) => `${p.name} 在這裡必須是${p.expected === 'individual' ? '對象' : p.expected === 'property' ? '性質' : '關係'}（${p.formula}）`,
    'free-variable': (p) => `${p.formula} 必須是閉語句，但 ${p.variable} 是自由變數`,
    'recursive-definition': (p) => `定義 ${p.name} 用到了自己`,
    'duplicate-id': (p) => `${p.id} 用了兩次`,
    'unknown-individual': (p) => `沒有對象 ${p.id}`,
    'unknown-relation': (p) => `沒有關係 ${p.id}`,
    'unknown-proposal': (p) => `沒有方案 ${p.id}`,
    'unknown-claim': (p) => `沒有主張 ${p.id}`,
    'unknown-variant': (p) => `定義 ${p.definition} 沒有變體 ${p.variant}`,
    'unknown-premise': (p) => `沒有前提 ${p.key}`,
    'bad-premise-value': (p) => `${p.key} 不能是 ${p.value}，只能是 ${list(p.allowed)}`,
    'too-many-individuals': (p) => `有 ${p.count} 個對象，上限是 ${p.limit} 個`,
    'too-many-symbols': (p) => `性質與關係共 ${p.count} 個，上限是 ${p.limit} 個`,
    'too-many-facts': (p) => `事實超過 ${p.limit} 項`,
    'not-json': (p) => `不是 JSON：${p.detail}`,
    'too-large': () => '文件太大了',
    'unknown-preset': (p) => `沒有預設 ${p.id}`,
    'expect-kind': (p) => `預設 ${p.preset} 的預期不是 ${p.kind} 查詢回答得了的`,
    'extension-source': (p) => `${p.id} 要給外延或 define 其中一個`,
    schema: (p) => p.message['zh-TW'],
  },
}

const VERDICT: Readonly<Record<ProposalVerdict, string>> = {
  explained: '說明了',
  'no-ground': '沒有立基',
  'necessitation-conflict': '與設定衝突',
  trivial: '瑣碎',
  'same-ground': '立基相同',
}

const tex = (text: string): Printed => ({ text, latex: `\\text{${text}}` })

export const GROUND_ZH = {
  locale: 'zh-TW' as Locale,
  problems: ZH_PROBLEMS,
  docInvalid: '這個案例無法繪出：',
  yes: '是',
  no: '否',
  structure: (n: number) => `案例結構，${n} 個對象`,
  individual: (name: string, props: readonly string[]) => (props.length === 0 ? name : `${name}：${list(props)}`),
  selectIndividual: (name: string) => `選擇 ${name}`,
  relationLabel: (symbol: string, label: string) => (label === symbol ? symbol : `${symbol}：${label}`),
  relationLegend: '關係',
  nonQualitative: '非質性',
  holdsFacts: '成立：',
  pairHeading: (a: string, b: string) => `${a} 與 ${b}`,
  sameIndividual: '兩個名稱指同一個對象',
  distinctIndividuals: '兩個名稱指不同的對象',
  details: '計算細節',
  download: '下載圖片',
  modes: { structure: '案例結構', discern: '可分辨性', proposals: '方案比較', checker: '立基推導' },
  shared: '共有',
  differs: '獨有',
  reflexive: '自反',
  irreflexive: '非自反',
  neither: '非自反與自反皆不成立',
  moreSteps: (n: number) => `其餘 ${n} 步`,
  grounds: '立基',
  selfCycle: '部分立基自身',
  fullGround: (grounds: string, target: string) => `${grounds} 完整立基 ${target}`,
  noFullGround: '沒有完整立基',
  answered: (label: string, value: string) => `${label}：${value}`,
  propertiesHeading: '性質',
  propertyColumn: '性質',
  kindColumn: '種類',
  qualitative: '質性',
  haecceity: '此性',
  sharesAll: '共有一切質性性質',
  sharesNotAll: '有一項質性性質只屬於其中一方',
  discernHeading: '可分辨性',
  discernKinds: {
    property: '性質可分辨',
    absolute: '絕對可分辨',
    relative: '相對可分辨',
    weak: '弱可分辨',
  },
  witnessProperty: (p: string, who: string) => `只有 ${who} 有「${p}」`,
  witnessProfile: (r: string, out: boolean, p: string | undefined, who: string) => `只有 ${who} ${out ? '對' : '被'}某個${p === undefined ? '東西' : `「${p}」的東西`}有「${r}」`,
  witnessStructure: (depth: number) => `只能以整個結構區分（第 ${depth} 輪輪廓）`,
  witnessRelation: (r: string) => `以「${r}」`,
  relationsHeading: '兩者之間的關係',
  relationColumn: '關係',
  woerner: 'Wörner 的四項事實',
  irreflexiveCheck: '在論域上非自反',
  reflexiveCheck: '在論域上自反',
  checkHolds: '成立',
  checkFails: (who: string) => `不成立：${who} 與自身也有此關係`,
  checkFailsReflexive: (who: string) => `不成立：${who} 與自身沒有此關係`,
  irreflexiveWitness: (r: string) => `非自反證人：${r}`,
  noIrreflexiveWitness: '兩者之間沒有非自反的關係',
  proposalsHeading: '方案的判決',
  proposalColumn: '方案',
  verdictColumn: '判決',
  identityClause: '同一條款',
  distinctnessClause: '相異條款',
  clauseHolds: '立基成立',
  clauseFails: '立基不成立',
  proposalNames: { property: '性質方案', weak: '弱可分辨性方案', existence: '存在方案' } as Readonly<Record<string, string>>,
  verdict: VERDICT,
  verdictReason: (v: ProposalVerdict, same: boolean, necessitationOff: boolean): string => {
    switch (v) {
      case 'explained':
        return same ? '同一條款的立基成立' : '相異條款的立基成立'
      case 'no-ground':
        if (necessitationOff) return '不再推出同一，但仍說不出相異的立基'
        return same ? '同一條款的立基不成立' : '相異條款的立基不成立'
      case 'necessitation-conflict':
        return '同一條款的立基成立；依立基的必然性會判為同一，與設定衝突'
      case 'trivial':
        return '只靠非質性性質或此性才成立'
      case 'same-ground':
        return '同一與相異有相同的完整立基'
    }
  },
  scopeNote: '「所有性質」「所有關係」只涵蓋這個案例列出的性質與關係。',
  premisesHeading: '前提',
  premiseNames: {
    conjunction: '連言以連言項為立基',
    disjunction: '真選言項立基選言',
    existential: '存在式以實例為立基',
    universal: '全稱式的範圍',
    equivalents: '等值式共享立基',
    transitivity: '部分立基遞移',
    necessitation: '立基的必然性',
    existence: '存在的讀法',
    scope: '性質的範圍',
  } as Readonly<Record<string, string>>,
  defNoun: (name: string) => (name === 'Irr' ? '非自反性' : name === 'Refl' ? '自反性' : name),
  defPremise: (name: string) => (name === 'Irr' ? '非自反性的定義' : name === 'Refl' ? '自反性的定義' : `${name} 的定義`),
  claimPremise: (label: string) => label,
  premiseValues: {
    on: '開',
    off: '關',
    unrestricted: '不受限',
    restricted: '受限',
    quantified: '∃y(y=a)',
    predicate: 'Ea',
    qualitative: '質性',
    nonhaecceitistic: '含非質性',
    all: '含此性',
    conditional: '∀x∀y(Rxy→x≠y)',
    negation: '∀x¬Rxx',
  } as Readonly<Record<string, string>>,
  defLabels: {
    Irr: (args: readonly Printed[]): Printed => {
      const r = args[0] ?? tex('R')
      return { text: `${r.text} 是非自反的`, latex: `${r.latex}\\text{ 是非自反的}` }
    },
    Refl: (args: readonly Printed[]): Printed => {
      const r = args[0] ?? tex('R')
      return { text: `${r.text} 是自反的`, latex: `${r.latex}\\text{ 是自反的}` }
    },
  } as Readonly<Record<string, (args: readonly Printed[]) => Printed>>,
  targetHeading: '目標',
  selfGrounds: '部分立基自身，違反立基的非自反性',
  otherSelfGrounds: (fact: string) => `目標沒有部分立基自身，但 ${fact} 部分立基自身，違反立基的非自反性`,
  noSelfGround: '沒有事實部分立基自身',
  chainHeading: '立基鏈',
  rules: {
    conjunction: '連言以連言項為立基',
    disjunction: '真選言項立基選言',
    existential: '存在事實以實例為立基',
    universal: '全稱事實以實例為部分立基',
    equivalents: '等值的兩式有相同的立基',
    transitivity: '遞移性',
  } as Readonly<Record<string, string>>,
  mergedSteps: (n: number) => `（合併 ${n} 步）`,
  claimRule: (label: string) => label,
  clauseClaim: (proposal: string, clause: 'identity' | 'distinctness') => `${proposal}（${clause === 'identity' ? '同一' : '相異'}）`,
  directGrounds: '直接立基：',
  zeroGround: '空集合',
  partialHeading: (n: number) => `目標的部分立基（${n} 項）`,
  noPartial: '目標沒有立基',
  claimFailure: (claim: string, fact: string) => `「${claim}」：${fact} 為真，但這條主張的立基不成立`,
  variantsAgree: (noun: string) => `${noun}的各個定義在這個結構上同真同假`,
  variantsDiffer: (noun: string) => `${noun}的各個定義在這個結構上真值不同`,
  showGrounds: (fact: string) => `展開 ${fact} 的立基`,
  presetsHeading: '預設',
  presetCheck: (test: string, expected: boolean, actual: boolean) => `檢查「${test}」：預期 ${expected ? '是' : '否'}，結果 ${actual ? '是' : '否'}`,
  presetMatches: '相符',
  presetDiffers: '不符',
  presetResult: (test: string, ok: boolean) => `檢查「${test}」：${ok ? '結果與預期相符' : '結果與預期不符'}`,
  finiteNote: '以上依目前的前提，在這個有限結構上計算。',
  tableCaption: '各方案的判決',
  caseColumn: '案例',
  expand: (row: string, proposal: string) => `展開 ${row} 在${proposal}下的細節`,
}

export type GroundMessages = typeof GROUND_ZH
