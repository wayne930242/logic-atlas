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
    'absent-clause': (p) => `${p.id} 沒有${p.clause === 'identity' ? '同一' : '相異'}條款`,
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
  'no-ground': '找不到立基',
  'offers-no-ground': '不提供立基',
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
  selectIndividual: (name: string) => `選擇 ${name}`,
  relationLabel: (symbol: string, label: string) => (label === symbol ? symbol : `${symbol}：${label}`),
  relationLegend: '關係',
  nonQualitative: '非質性',
  pairHeading: (a: string, b: string) => `${a} 與 ${b}`,
  oneObject: '一個對象',
  twoObjects: '兩個對象',
  noClause: '無此條款',
  sameIndividual: '兩個名稱指同一個對象',
  distinctIndividuals: '兩個名稱指不同的對象',
  details: '計算細節',
  download: '下載圖片',
  modes: { structure: '案例結構', discern: '可分辨性', proposals: '方案比較', checker: '立基推導' },
  reflexive: '自反',
  irreflexive: '非自反',
  neither: '非自反與自反皆不成立',
  grounds: '立基',
  identicalTo: (name: string) => `與 ${name} 同一`,
  assumesName: '要判斷誰有這項性質，得先認出這個名字指誰。',
  relationQ: '能靠關係分辨它們嗎？',
  groundsQ: '有沒有完整的理由說明這項事實？',
  propertyQ: '能靠質性性質區分這兩個對象嗎？',
  proposalQ: (name: string, same: boolean) => `${name}能解釋${same ? '這個對象為什麼與自身同一' : '這兩個對象為什麼不同'}嗎？`,
  alike: '不能：兩者的質性性質完全相同',
  apart: '能：有性質只屬於其中一方',
  missing: '所以不能用質性性質解釋它們不同。',
  counted: '兩者都有相同的性質，符合方案用來解釋同一的條件。',
  distinctTest: '這個方案需要找出一項只有一方具有的性質。',
  identityTest: '只有再要求完整立基保證結論，才會推出兩者同一。',
  relationYes: (r: string) => `能：兩者之間有「${r}」這個關係`,
  relationNo: '不能：這個關係沒有把兩者區分開',
  distanceWhy: '兩者有這個關係，但至少一方與自身沒有這個關係。',
  circularIdentity: (n: string) => `不能：「與 ${n} 同一」已經預設了答案`,
  cycleQ: '這個解釋會用到它原本要解釋的事實嗎？',
  cycleYes: '會：解釋繞回了出發點',
  cycleNo: '不會：這條推導沒有繞回原點',
  circleMeaning: '若事實不能解釋自身，就得放棄這組前提中的至少一項。',
  separateMeaning: '這個改動避開了循環，但仍須說明為何接受新的前提。',
  existGrounds: '能：在這個方案裡，兩者各自存在就夠了',
  existMeaning: '解釋用的是它們各自存在，不是「這兩項存在事實不同」。',
  presetSet: '此步設定',
  noFullGround: '沒有完整立基',
  answered: (label: string, value: string) => `${label}：${value}`,
  propertiesHeading: '性質',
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
  noIrreflexiveWitness: '找不到一種兩者之間有、而任何對象與自身都沒有的關係。',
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
        return same ? '能：方案找到了說明同一的理由' : '能：方案找到了說明相異的理由'
      case 'offers-no-ground':
        return '這個立場不提出解釋同一或相異的判準。'
      case 'no-ground':
        if (necessitationOff) return '不能：不再推出同一，卻仍說不出兩者為何不同'
        return same ? '不能：方案沒有找到同一的理由' : '不能：方案沒有找到相異的理由'
      case 'necessitation-conflict':
        return '會把兩者判成同一個，但案例裡有兩個'
      case 'trivial':
        return '只能靠指名個體的性質來區分'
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
    necessitation: '必然性（完整立基保證結論）',
    existence: '存在的讀法',
    scope: '算入的性質',
  } as Readonly<Record<string, string>>,
  defNoun: (name: string) => (name === 'Irr' ? '非自反性' : name === 'Refl' ? '自反性' : name),
  defPremise: (name: string) => (name === 'Irr' ? '非自反性的定義' : name === 'Refl' ? '自反性的定義' : `${name} 的定義`),
  premiseValues: {
    on: '開',
    off: '關',
    unrestricted: '不受限',
    restricted: '受限',
    quantified: '有東西與它同一',
    predicate: '對象的性質',
    qualitative: '只算質性',
    nonhaecceitistic: '也算非質性',
    all: '也算此性',
    conditional: '有此關係的必是不同對象',
    negation: '沒有對象與自身有此關係',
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
  presetMismatch: '結果與這一步的預期不同。',
  tableCaption: '各方案的判決',
  caseColumn: '案例',
  expand: (row: string, proposal: string) => `展開 ${row} 在${proposal}下的細節`,
}

export type GroundMessages = typeof GROUND_ZH
