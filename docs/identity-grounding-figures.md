# 同一性與立基圖的設計文件（可分辨性、立基推導）

> [!IMPORTANT] 結論
> 兩個圖族一起設計，共用同一份案例文件與同一套事實記號：A「有限結構上的可分辨性」判斷每一對對象共有哪些質性性質、屬於哪一種可分辨，以及各方案給出什麼同一性判決；B「立基推導檢查」把事實當節點，依可切換的立基規則算出部分立基的閉包，回報有沒有事實部分立基自身，並列出造成循環的那條鏈。
> 兩者放進新的子路徑 `logic-atlas/ground`，與 `logic-atlas/modal` 一樣獨立建置；不放進保留給 ZFC 講義的 `logic-atlas/set`。
> 有限結構的資料形狀寫在共用的 `src/logic/structure.ts`，之後的圖族 C（帶個體與性質的可能世界）在每個世界放一個這樣的結構。
> 所有判決與鏈都由引擎計算；只有無窮結構（融合物的無窮下降、所有基數、所有二元關係）以有限前段示意。
> 每個預設（preset）對應文章走過的一步，附預期判決，由測試逐一核對；部落格建置時再核對一次，不符就讓建置失敗。
> 第一階段只做 `identity-fundamental` 與 `29.identity` 兩篇需要的圖（Black 的兩球、重合的球、非自反性的循環、存在方案的循環）。

本文件沿用 [modal-set-design.md](modal-set-design.md) 的慣例：引擎不依賴 React、文件以 zod 驗證、錯誤是帶代碼的 `Problem`、元件在伺服器端渲染、訊息表各自獨立、另做一次 Vite 建置、以獨立 oracle 核對引擎。
元件的共同 props 與用法見 [components.md](components.md)。

## 1. 目標與範圍

讓「類屬立基與同一性」這本書（MyGitNotes compilation）以及相關的閱讀筆記，能在文中嵌入可互動、可在伺服器端渲染的圖：讀者切換一條前提，圖上的判決與鏈跟著重算。

- 納入：
  - A：有限結構（對象、質性與非質性性質、二元關係）上，每一對對象的共有性質、絕對／相對／弱可分辨性、非自反關係的證人，以及性質方案、弱可分辨性方案、存在方案（與案例自訂方案）下的同一與相異判決；名稱與證據不足時可能的同一假設（積木謎題、不可辨別的非傳遞）。
  - B：原子事實、邏輯複合事實與方案特有的立基主張；可切換的立基規則；部分立基閉包、自我立基偵測與其鏈、空立基、事實的基本性；同一組事實在兩種情形下的比較（外在論反例）。
  - 案例文件與預設、示範站頁面、測試與 oracle、大小與伺服器渲染檢查、部落格的嵌入方式。
- 不納入（本階段）：
  - 模態判準（Thornton 的模態說、必然不可分辨、Della Rocca 的二十顆球）、Kripke 的標準公尺、跨世界同一：屬於圖族 C，第 15 節只定介面。
  - 非單調的立基（Wilson 的提前排除、阻卻條件）、命題量化的自我實例（「有某個命題為真」）、以任意真命題構造的二元關係：在文字中說明，不做成圖（第 9 節逐條註明）。
  - 論證本身的流程圖：圖上畫的是案例結構與引擎依目前前提算出的判決與鏈，不把文章的論證步驟畫成方塊與箭頭。

## 2. 放在哪裡

```tree
logic-atlas/
  docs/
    identity-grounding-figures.md {new} # 本文件
  src/
    logic/
      relations.ts {changed} # 沿用；之後在同檔加上反對稱與閉包（modal-set-design 已排定）
      structure.ts {new} # 有限多類結構：類別、名稱與指稱、性質與關係的外延、自同構
    ground/ {new}
      index.ts # logic-atlas/ground 的入口
      engine/ # 公式、求值、可分辨性、方案判決、同一假設、立基規則、閉包、循環、基本性
      data/ # zod schema、parseGroundJson、checkPresets
      components/ # 五個元件與版面計算
      i18n/ # zh.ts、en.ts
      ground.css # 建成 dist/ground.css
      cases/ # 隨套件發佈的案例文件（見第 4.7 節與第 16 節第 2 題）
    demo/
      GroundDemo.tsx {new} # 示範站的 #/ground 頁
  oracle/
    ground.py {new} # 獨立的 Python 實作，只用於測試
    fixtures/ground.json {new}
  scripts/
    check-size.mjs {changed} # ./ground 與 ./ground/cases 的預算；其他入口不得引用 ground 建置
    check-dist-ssr.mjs {changed} # 每個元件在 Node 上伺服器渲染一次
  vite.lib.ground.config.ts {new}
```

為什麼是新子路徑，而不是 `logic-atlas/set`：

- 讀者與講義不同。`/set` 是 Enderton 系的樸素集合論到 ZFC（見 [modal-set-design.md](modal-set-design.md) 第 5 節），這兩個圖族服務形上學的同一性與立基文章；兩者共有的只有「有限結構」與 [relations.ts](../src/logic/relations.ts)，這兩樣本來就放在 `src/logic/` 共用。
- 大小互不拖累。部落格一篇同一性文章不必下載序數算術與 Venn 圖，集合論講義也不必下載立基規則。
- 圖族 C 也住在 `/ground`：它的每個世界就是 A 的一個結構，跨世界同一用 A 的名稱與指稱表示。模態部分第 3 階段的 `VaryingDomains`（變動論域）日後可以直接讀 `src/logic/structure.ts` 的形狀，不必再定義一次論域。

建置照 [vite.lib.modal.config.ts](../vite.lib.modal.config.ts) 另做一份 `vite.lib.ground.config.ts`：入口 `ground`（`src/ground/index.ts`）與 `ground-cases`（`src/ground/cases/index.ts`），輸出到同一個 `dist/` 且不清空，樣式為 `dist/ground.css`。
`package.json` 的 `exports` 加上 `./ground`、`./ground/cases`、`./ground/style.css`；`build:lib` 多跑一次這份設定；`tsconfig.lib.json` 的 `include` 加上 `src/ground`。
因果與模態各入口的輸出因此不變，由 [check-size.mjs](../scripts/check-size.mjs) 把關。

## 3. 共用與新增的程式碼

| 用途 | 模組 | 說明 |
| --- | --- | --- |
| 語言 | `components/i18n/messages.ts` | `LocaleProvider`、`LocaleScope`、`useLocale`；ground 建置只取這幾個 |
| 排版 | `components/text/Tex.tsx`、`tex-html.ts` | 事實與鏈以 KaTeX 排版，`aria-label` 保留純文字 |
| SVG 文字與標籤避讓 | `components/text/svg-text.tsx`、`components/graph/graph-labels.ts` | 結構圖上的對象名稱、性質標籤與關係標籤互相避開 |
| 箭頭 | `components/graph/signal-shapes.ts` | 結構圖上的有向關係 |
| 控制項 | `components/shared/parts.tsx` | `Segmented`（前提的多值切換）、`OkIcon`、`NoIcon` |
| 根框與問題清單 | `modal/components/parts.tsx` 的形式 | 照 `ModalRoot`、`ModalProblems` 另寫 `GroundRoot`、`GroundProblems`，class 前綴 `ca-ground-` |
| 有限關係 | [relations.ts](../src/logic/relations.ts) | 非自反、自反、對稱、遞移的檢查與反例：A 的非自反證人、弱可分辨性的同一條款（關係是否自反）、不可辨別關係的非遞移反例、定義關係的非自反性 |
| 有限結構（新） | `logic/structure.ts` | 類別（`individual`、`property`、`relation`）、名稱到對象的指稱、一元性質與二元關係的外延、結構的自同構列舉（≤ 8 個對象） |

不共用、各自寫的部分：

- **公式剖析**：B 需要一階量詞、受限量詞、二階量詞（只涵蓋案例列出的性質與關係）、λ 抽象與 $=$、$\neq$；模態的剖析器只有命題模態，因此另寫一個遞迴下降剖析器（約 300 行），錯誤形式與模態相同。
- **訊息表**：`ground/i18n/zh.ts`、`en.ts`，不併入因果或模態的訊息表。
- **錯誤**：`GroundError` 與 `GroundProblem { code, params, where? }`，形式同 [errors.ts](../src/modal/engine/errors.ts)，代碼另成一組。

模組上限約 400 行；超過就依職責拆檔。

## 4. 資料模型

一份案例文件（`kind: "ground-case"`）同時供 A 與 B 的元件使用：Black 的兩球既是可分辨性的案例，也是非自反性循環的案例。

### 4.1 結構

```json
{
  "kind": "ground-case",
  "id": "black-spheres-2mi",
  "title": { "zh-TW": "Black 的兩球", "en": "Black's two spheres" },
  "sources": [{ "cite": "shumener2017fundamental", "pages": "5–6" }],
  "structure": {
    "individuals": [
      { "id": "castor", "symbol": "a", "label": "Castor" },
      { "id": "pollux", "symbol": "b", "label": "Pollux" }
    ],
    "properties": [
      { "id": "Sphere", "qualitative": true, "label": { "zh-TW": "是球", "en": "is a sphere" }, "holds": ["castor", "pollux"] },
      { "id": "Iron", "qualitative": true, "label": { "zh-TW": "鐵製", "en": "iron" }, "holds": ["castor", "pollux"] },
      { "id": "TwoMilesFromASphere", "qualitative": true, "define": "exists y (Sphere(y) & d2(x, y))" }
    ],
    "relations": [
      { "id": "d2", "symbol": "R", "qualitative": true, "label": { "zh-TW": "相距兩英里", "en": "two miles apart" },
        "pairs": [["castor", "pollux"], ["pollux", "castor"]] }
    ],
    "haecceities": "available"
  }
}
```

- **對象**：`individuals` 是一個類別的對象；集合（`{o}`、`{o,t}`）、數（0–3）、融合物也都是 individuals，靠關係（如 `in`、`pp`）區分。每個對象有 `id`、顯示用的 `symbol`（讓鏈用文章的字母 $a,b,R$）與兩種語言的 `label`。
- **名稱與指稱**：`names: { "hesperus": "venus", "phosphorus": "venus" }` 讓兩個名稱指同一對象（昏星與晨星、$a=b$ 為真的案例）。沒有 `names` 時每個對象的 `id` 就是它唯一的名稱。不同對象一律相異：對象的個數是案例的設定，引擎不推論「其實只有一個球」，只判斷各方案能否解釋這個設定。
- **性質**：一元，`holds`（外延）或 `define`（以自由變數 `x` 寫的公式）二擇一。`qualitative` 必填：質性性質不涉及特定個體（「是藍色的」「距離某個球兩英里」），非質性性質涉及（「距離 Castor 兩英里」「到艾菲爾鐵塔的距離為一公里」）。
- **此性（haecceity）**：`haecceities: "available"` 時，引擎為每個對象自動產生非質性性質 $\lambda x.(x=a)$（「與 $a$ 同一」），它們只在前提「性質的範圍包含此性」打開時進入量詞範圍。
- **關係**：二元，`pairs` 或 `define`（以 `x`、`y` 寫）；同樣標 `qualitative`。關係也可以有 `symbol`。
- **二階的範圍**：$\forall X$ 只涵蓋案例列出的性質（依前提決定是否含非質性性質與此性），$\forall R$ 只涵蓋列出的關係，不涵蓋論域的所有子集。這是有限化的示意，元件在說明中寫明（第 7 節）。

### 4.2 事實與方括號記號

事實以方括號顯示：$[a=b]$、$[Rab]$、$[\forall x\forall y(Rxy\to x\neq y)]$、$[Ea]$。
撰寫用字串，ASCII 與 Unicode 都接受：

| 意義 | 撰寫 | 顯示 |
| --- | --- | --- |
| 原子 | `Iron(castor)`、`d2(castor, pollux)`、`in(o, so)` | $[Fa]$、$[Rab]$，字母取自 `symbol` |
| 同一、相異 | `a = b`；`a != b`、`a ≠ b` | $[a=b]$、$[a\neq b]$；$a\neq b$ 即 $\neg(a=b)$ |
| 存在述詞 | `E(a)` | $[Ea]$ |
| 連接詞 | `~`、`¬`；`&`、`∧`；`\|`、`∨`；`->`、`→`；`<->`、`↔` | $\neg\ \land\ \lor\ \to\ \leftrightarrow$ |
| 一階量詞 | `forall x φ`、`∀x φ`；`exists x φ`、`∃x φ` | $\forall x$、$\exists x$ |
| 受限量詞 | `(forall x : in(x, s)) φ`、`(∃x : ψ) φ` | $(\forall x{:}\,\psi)$ |
| 二階量詞 | `forall X in Prop φ`、`exists R in Rel φ` | $\forall X$、$\exists R$ |
| λ 抽象與應用 | `\x. x = h`、`λx.(x = h)`；`(\x. x = h)(p)` | $\lambda x.(x=h)$ |
| 模態（不求值） | `[] φ`、`□φ`、`<> φ` | $\Box$、$\Diamond$：B 把它當成真值由案例給定的不透明事實，只拆出其中的名稱，供「構成者的存在」規則使用 |
| 代理項 | `proxy(forall, \X. X(a) <-> X(b))` | $[\forall,\lambda X.(Xa\leftrightarrow Xb)]$：Elgin 的關係，不是事實，沒有立基規則會拆開它 |

`defs` 放具名的定義，可帶參數與變體：

```json
"defs": {
  "Irr(R)": {
    "variants": {
      "conditional": "forall x forall y (R(x, y) -> x != y)",
      "negation": "forall x ~R(x, x)"
    },
    "default": "conditional"
  },
  "Corr(R, F, G)": "forall x (F(x) -> exists y (G(y) & R(x, y))) & forall y (G(y) -> exists x (F(x) & R(x, y))) & ..."
}
```

定義在剖析時展開；選哪個變體是一條前提（`def:Irr`），因此 $\forall x\forall y(Rxy\to x\neq y)$ 與 $\forall x\neg Rxx$ 之間的切換就是一個按鈕。

### 4.3 方案（A 與 B 共用）

方案是一對條款，寫成以 `x`、`y` 為變數的立基主張：

```json
"proposals": [
  { "id": "property", "label": { "zh-TW": "性質方案", "en": "property proposal" },
    "identity": { "full": ["forall X in Qual (X(x) <-> X(y))"] },
    "distinctness": { "full": ["exists X in Qual (X(x) & ~X(y)) | exists X in Qual (~X(x) & X(y))"] } },
  { "id": "weak", "label": { "zh-TW": "弱可分辨性方案", "en": "weak-discernibility proposal" },
    "identity": { "full": ["forall R in Rel (R(x, y) -> Refl(R))"] },
    "distinctness": { "full": ["R(x, y)", "Irr(R)"], "some": { "R": "Rel" } } },
  { "id": "existence", "label": { "zh-TW": "存在方案", "en": "existence proposal" },
    "identity": { "full": ["Exists(x)"] },
    "distinctness": { "full": ["Exists(x)", "Exists(y)"] } }
]
```

- `Qual`、`Prop`、`Rel` 是內建的範圍名稱：質性性質、依前提的所有性質、所有關係。
- `some` 表示條款的立基對某個關係成立即可（弱可分辨性：某個 $R$ 使 $[Rab]$ 與 $[R\text{ 是非自反的}]$ 成立）。
- `Exists(x)` 依前提 `existence` 展開成 $\exists y(y=x)$ 或 $Ex$。
- `Refl(R)`（$\forall x\,Rxx$）與 `Irr(R)`（變體 `conditional`、`negation`，見第 4.2 節）是內建定義；案例的 `defs` 可以覆寫。
- 內建三個方案；案例可以加自己的方案（部分關係方案、擴充的空立基方案），形狀相同。空立基寫成 `"full": []`。
- 條款也可以改用代理項（`"proxy": true`），Elgin 的出路就是把性質方案的立基換成代理項。

### 4.4 立基主張、目標與情形（B）

```json
"ground": {
  "claims": [
    { "id": "weak-distinct", "proposal": "weak", "clause": "distinctness" },
    { "id": "rubenstein", "grounded": "card1(so)", "full": ["Exists(o)"], "label": "存在立基基數" }
  ],
  "targets": ["castor != pollux"],
  "facts": { "card1(so)": "exists x (in(x, so) & forall y (in(y, so) -> y = x))" },
  "scenarios": [
    { "id": "s1", "true": ["p", "q"] },
    { "id": "s2", "true": ["p", "r"] }
  ]
}
```

- **主張**：引用某方案的條款，或直接寫 `grounded` 與 `full`（或 `partial`）。主張是綱要式的：其中的變數取遍論域，只在被立基的事實為真時套用（立基的事實性）。立基一方為假時，主張不產生邊，引擎回報「此主張的立基不成立」，這本身就是判決的一部分（性質方案對兩球的相異）。
- **目標**：查詢的事實。預設的 `query` 可以換目標。
- **具名事實**：`facts` 給複合事實一個名稱，讓顯示寫成 $[\,|\{o\}|=1\,]$ 而不是整個公式。
- **情形**：`scenarios` 是同一結構上不同的原子真值指派（命題原子寫在 `atoms`）。只給一個情形時就是案例本身。外在論的比較、積木換或不換，都用情形表示；圖族 C 的世界由這裡延伸。

### 4.5 前提（規則開關）

前提是一個物件，鍵與預設值如下；案例可以覆寫預設，預設的 `premises` 再覆寫一次。

| 鍵 | 內容 | 值（預設在前） | 用到的文章 |
| --- | --- | --- | --- |
| `conjunction` | 連言以全部連言項為完整立基：$A,B<A\land B$ | `on` / `off` | 全部 |
| `disjunction` | 每個真選言項單獨完整立基選言；兩項都真時兩項合起來也是 | `on` / `off` | identity-fundamental、10.necessity |
| `negation` | Fine 的否定規則：$A<\neg\neg A$；$\neg A<\neg(A\land B)$；$\neg A,\neg B<\neg(A\lor B)$；$\neg\varphi(c)<\neg\forall x\varphi$；全部 $\neg\varphi(c)<\neg\exists x\varphi$；$A,\neg B<\neg(A\to B)$ | `on` / `off` | foundations-of-arithmetic |
| `equivalents` | 等值式共享立基：$A\to B$ 與 $\neg A\lor B$、$A\leftrightarrow B$ 與 $(A\land B)\lor(\neg A\land\neg B)$ | `on` / `off` | identity-fundamental 第 2 步、two-explanatory |
| `biconditional` | 真雙條件句以兩邊（都真）或兩邊的否定（都假）為完整立基 | `on` / `off` | indiscernibility-grounds-identity、higher-order-identities |
| `existential` | 存在式以每個真實例為完整立基 | `on` / `off` | higher-order-identities、grounding-identity-in-existence |
| `universal` | 全稱式以全部實例為完整立基，每個實例是部分立基；`restricted` 把 $\forall x(\psi\to\varphi)$ 讀成 $(\forall x{:}\,\psi)\varphi$、$\exists x(\psi\land\varphi)$ 讀成 $(\exists x{:}\,\psi)\varphi$ | `unrestricted` / `restricted` | foundations-of-arithmetic、grounding-identity-in-existence |
| `totality` | 全稱式的完整立基加上總體事實 $[\mathrm{Tot}]$（論域恰為所列對象） | `off` / `on` | grounding-of-identities、identity-fundamental（總體事實） |
| `beta` | λ 應用：`identify` 把 $(\lambda x.\varphi)a$ 視為 $\varphi(a)$ 本身；`ground` 視為由 $\varphi(a)$ 立基的另一事實；`off` 不連 | `identify` / `ground` / `off` | indiscernibility-grounds-identity、higher-order-identities |
| `scope` | 二階量詞 `Prop` 的範圍 | `qualitative` / `nonhaecceitistic` / `all` | identity-fundamental、indiscernibility-grounds-identity |
| `individuation` | 事實的個別化：`terms` 依撰寫的語句（$[a=b]$ 與 $[b=a]$ 同一）；`referents` 依指稱（同指的名稱給同一事實）；`intensional` 依真值條件（在所有情形中同真同假的事實合一） | `terms` / `referents` / `intensional` | puzzle-about-identity、real-definitions、unified-foundations |
| `existence` | 「$a$ 存在」的讀法 | `quantified`（$\exists y(y=a)$）/ `predicate`（$Ea$） | identity-fundamental、29.identity、higher-order-identities |
| `constituentExistence` | 非同一的原子事實（含例示與不透明的模態事實）以其中每個名稱所指者的存在為部分立基 | `off` / `on` | two-explanatory |
| `transitivity` | 部分立基可遞移 | `on` / `off` | 全部 |
| `necessitation` | 完整立基成立就必然保證被立基者成立（A 的判決用） | `on` / `off` | identity-fundamental、29.identity |
| `metaGround` | 立基事實 $[\Gamma<\varphi]$ 本身：`fundamental` 沒有立基；`upward` 以 $\Gamma$ 為立基（$\Gamma<(\Gamma<\varphi)$） | `fundamental` / `upward` | 9.meta-ground |
| `def:<name>` | 具名定義的變體 | 依 `defs` | identity-fundamental（`def:Irr`） |
| `claim:<id>` | 每條主張的開關 | `on` / `off` | 全部 |

非自反性不是前提，而是檢查：只要閉包裡有 $A\prec A$，判決就是「違反立基的非自反性」。

### 4.6 預設

照因果的 `presets`（[playground-options.ts](../src/components/playground/playground-options.ts) 的 `PlaygroundPreset`）：一次按下就設定一組前提與查詢，`expect` 是預期結果，`test` 是檢查的名稱。

```json
"presets": [
  { "id": "irr-conditional", "label": { "zh-TW": "第 1–4 步：以條件句定義非自反性", "en": "Steps 1–4: irreflexivity as a conditional" },
    "premises": { "def:Irr": "conditional", "equivalents": "on" },
    "query": { "kind": "cycle", "target": "castor != pollux" },
    "test": "相異事實是否部分立基自身",
    "expect": { "selfGround": true, "chainRules": ["disjunction", "equivalents", "universal", "claim:weak-distinct"] } },
  { "id": "irr-negation", "label": "改用 ∀x¬Rxx",
    "premises": { "def:Irr": "negation" },
    "query": { "kind": "cycle", "target": "castor != pollux" },
    "expect": { "selfGround": false } }
]
```

`query.kind` 與對應的 `expect` 鍵：

| `kind` | 回答 | `expect` 的鍵 |
| --- | --- | --- |
| `pair`（A） | 一對對象的共有性質、可分辨性與各方案判決 | `shared`、`absolute`、`relative`、`weak`、`irreflexiveWitness`、`proposals: { property: "necessitation-conflict", ... }` |
| `hypotheses`（A） | 證據容許的同一假設 | `possible: { "b=a": true, "a=c": false }`、`transitive: false`、`entailed: ["a != b \| b != c"]` |
| `cycle`（B） | 有沒有事實部分立基自身，與鏈 | `selfGround`、`selfGroundFact`、`chainRules` |
| `grounds`（B） | 目標的直接完整立基、部分立基、是否空立基 | `partial: [...]`、`notPartial: [...]`、`zeroGrounded` |
| `relation`（B） | 某事實是否部分立基另一事實，在各情形中 | `holds: { s1: true, s2: false }` |
| `fundamental`（B） | 基本事實，與依組成判準、存在判準算出的基本對象 | `composition: [...]`、`existence: [...]` |
| `descent`（B） | 最長的部分立基下降鏈 | `longest` |

`checkPresets(doc)` 對每個預設跑一次引擎，回傳不符的清單。套件的測試對每份隨附案例呼叫它；部落格的包裝元件在建置時也呼叫它。

### 4.7 文章如何宣告案例

兩種方式，元件都收：

1. **隨附案例的 id**（建議，見第 16 節第 2 題）：案例放在 `src/ground/cases/`，經 `logic-atlas/ground/cases` 匯出（`getGroundCase(id)`、`groundCaseIds`），帶出處與頁碼；元件入口不引用它們。文章寫 `<GroundFigure case="black-spheres-2mi" as="ground" presets={["irr-conditional", "irr-negation"]} />`，`presets` 列的是案例內預設的 id，決定顯示哪些、順序如何。
2. **行內文件**：宿主以 `doc={...}` 傳入（值或 JSON 字串），或部落格 `import` 自己的 JSON。適合只在一篇文章出現、不值得進資料集的小變體；預設可以寫在文件裡，也可以用 `presets={[{...}]}` 直接給。

元件不在執行期依 id 載入資料，所以不需要因果的 `#case-preload`；伺服器渲染一次就畫完整張圖。

## 5. 引擎語意：A（可分辨性）

### 5.1 每一對對象

對結構中的一對名稱 $a,b$（可以是同一個對象），`discern(structure, a, b, premises)` 計算：

1. **共有的性質**：列出兩者都有、都沒有、只有一方有的性質，各標質性或非質性；定義式性質先依結構求值。
2. **性質可分辨**：有一個質性一元性質只屬於其中一方。
3. **絕對可分辨**：有一個只用質性詞彙、帶一個自由變數的一階公式，對 $a$ 真、對 $b$ 假。在有限結構上，這等價於沒有自同構把 $a$ 送到 $b$；`structure.ts` 對 ≤ 8 個對象窮舉自同構（$8!=40320$）。證人依序找：單一質性性質、一層關係輪廓（「與某個 $F$ 有 $R$」）、兩層輪廓；三者都找不到但仍可分辨時，回報「只能以整個結構區分」與區分它們的輪廓深度。
4. **相對可分辨**：有質性關係 $R$ 使 $Rab\land\neg Rba$。
5. **弱可分辨**：有質性關係 $R$ 使 $Rab\land\neg Raa$ 或 $Rab\land\neg Rbb$；回報 Wörner 的四項事實 $[Rab]$、$[Rba]$、$[\neg Raa]$、$[\neg Rbb]$ 中成立的部分。
6. **非自反證人**：有關係 $R$ 使 $Rab$ 且 $R$ 在整個論域上非自反（以 [relations.ts](../src/logic/relations.ts) 的 `checkRelation(r, 'irreflexive')` 檢查）。Shumener 版的弱可分辨性方案要的是這一項；對每個 $Rab$ 為真的關係都列出檢查結果，失敗時附 `checkRelation` 的反例對象（「相距 0」對自身也成立）。
7. **所有關係是否自反**：弱可分辨性方案的同一條款，逐一以 `checkRelation(r, 'reflexive')` 檢查 $a,b$ 之間成立的關係。

### 5.2 各方案的判決

案例設定了 $a,b$ 同一或相異。對每個方案，引擎在目前的前提下求該方案相應條款的立基是否成立，並給出以下其中一個判決：

| 判決 | 條件 | 例子 |
| --- | --- | --- |
| `explained` | 事實成立，該條款的立基成立 | 弱可分辨性方案：Castor 與 Pollux 相異，因為 $[Rab]$ 且 $R$ 非自反 |
| `no-ground` | 事實成立，該條款的立基不成立 | 性質方案：兩球相異，但沒有只屬於一方的質性性質 |
| `necessitation-conflict` | 事實不成立，但另一條款的立基成立，且 `necessitation` 開著 | 性質方案：兩球共有一切質性性質，依立基的必然性會判為同一，與設定衝突 |
| `trivial` | 立基只靠非質性性質或此性成立 | `scope: all` 時以「與 Castor 同一」區分兩球 |
| `same-ground` | 同一條款與相異條款的完整立基相同 | 擴充的空立基方案：兩者都以空集合為完整立基 |
| `offers-no-ground` | 兩個條款都是 `null`：方案拒絕為同一或相異提供任何立基 | 拒絕解釋（Fiocco；參見 Merricks）：不論事實為何，都不給立基 |

條款寫成 `null` 與寫成 `{ "full": [] }` 意思不同。`null` 是方案沒有這個條款：事實成立時判 `no-ground`（兩個都 `null` 時判 `offers-no-ground`），立基主張引用這個條款時報 `absent-clause`。`{ "full": [] }` 是空立基：這個條款有完整立基，而且是空集合，因此總是成立（只解釋同一的空立基方案在同一時判 `explained`、相異時因相異條款為 `null` 判 `no-ground`；推廣到相異的空立基方案兩條款相同，判 `same-ground`）。

`necessitation` 關掉時，`necessitation-conflict` 改為 `no-ground`，並註明「不再推出同一，但仍說不出相異的立基」（identity-fundamental 註 16、29.identity 第 3 步）。

`ProposalTable` 把多個案例的同一對象（如「鐵塔與自身」「Black 的兩球」）排成列、方案排成欄，每格是上表的判決與一句理由，重現 identity-fundamental 文中的比較表，但每一格都是算出來的。

### 5.3 同一假設

積木謎題與不可辨別的非傳遞，問的不是結構本身，而是「憑現有證據，哪些同一安排還可能」。`identityHypotheses(case, scenario)`：

- 輸入：名稱（每次展示或呈現一個名稱）、每個名稱的觀察（質性性質），以及已知的相異或同一（證言「甲不是丙」）。
- 假設：名稱的分割，其中同一塊內的名稱觀察相同（同一者不可分辨），已知相異的名稱分在不同塊，已知同一的分在同一塊。窮舉分割，上限 6 個名稱（Bell 數 203）。
- 輸出：每一對名稱「每個假設都同一／每個假設都相異／兩者都有」；不可辨別關係（有某個假設使兩者同一）以 `relations.ts` 檢查自反、對稱、遞移，遞移失敗附反例 $(甲,乙,丙)$；作者列出的選言（$甲\neq乙\lor乙\neq丙$）在每個假設中是否都真、各選言項是否都真。
- 多個情形時（積木換或沒換），另外比較：各情形的觀察是否完全相同，實際的分割是否不同。結果是「證據不變，同一判決不同」。

選填的 `classifications` 模式處理 Williamson 的極大 $M$ 分類：給一個自反、對稱的相配關係 $M$，列出每塊都是 $M$ 團、任兩塊不能合併的分割，並標出塊數最少者（甲乙丙、甲乙丙丁兩例）。

### 5.4 上限

對象 ≤ 8（自同構窮舉）、名稱 ≤ 6（同一假設）、性質與關係合計 ≤ 24；超過回報 `too-many-individuals`、`too-many-names`。全部可判定：有限結構上的有限搜尋。

## 6. 引擎語意：B（立基推導）

### 6.1 事實的產生

1. 從目標、主張的兩側、`facts` 與方案條款出發，在目前的前提下展開定義與變體。
2. 在有限結構與目前情形上求每個閉語句的真值；量詞取遍名稱（`terms`、`intensional`）或對象（`referents`），二階量詞取遍第 4.1 節的範圍。
3. 只往下拆：每個真的複合事實依開著的規則產生它的直接完整立基（一組或多組事實），被拆出的事實再往下拆，直到原子事實、否定的原子事實與代理項。主張則從被立基者連到它的立基者。
   因為只往下拆，事實集合是有限的；需要的選言或條件句都已出現在案例的公式裡（例如 $\neg Rab\lor a\neq b$ 經 `equivalents` 從 $Rab\to a\neq b$ 得到）。
4. 依 `individuation` 合併節點：`terms` 只合併 $[a=b]$ 與 $[b=a]$（Nizzardo 與 Snodgrass 明白把兩者視為同一事實）；`referents` 把同指的名稱換成同一對象；`intensional` 以每個事實在所有情形與所有原子指派下的真值表為鍵合併（≤ 12 個原子，4096 種指派），因此 $[p\land p]$ 與 $[p]$、$[\neg\neg p]$ 與 $[p]$ 成為同一節點。
5. `beta: identify` 時，$(\lambda x.(x=h))p$ 就是 $[p=h]$；`ground` 時兩者是兩個節點，以 λ 規則相連。

### 6.2 規則

每條邊記下產生它的規則、它屬於哪一組直接完整立基，以及套用的實例，鏈才能逐行寫出理由。規則的內容見第 4.5 節的表；這裡補充細節。

- **連言**：$\{A,B\}<A\land B$。
- **選言**：每個真選言項 $\{A\}<A\lor B$；兩項都真時另有 $\{A,B\}$。
- **存在**：每個真實例 $\{\varphi(c)\}<\exists x\varphi$。受限時只取 $\psi(c)$ 為真的 $c$。
- **全稱**：$\{\varphi(c):c\}<\forall x\varphi$；受限時只取 $\psi(c)$ 為真的 $c$，範圍為空時直接完整立基為空集合（空立基）。`totality` 開著時加上 $[\mathrm{Tot}]$。
- **等值式**：$A\to B$ 取 $\neg A\lor B$ 的立基；$A\leftrightarrow B$ 取 $(A\land B)\lor(\neg A\land\neg B)$ 的立基，並保留中間的連言節點，讓 $[Pa\land Pb]$ 這類文章點名的事實出現在鏈上。
- **雙條件**：不經選言改寫，直接 $\{A,B\}<A\leftrightarrow B$（兩邊都真）或 $\{\neg A,\neg B\}$。
- **否定**：第 4.5 節的 Fine 規則；否定的原子事實（含 $a\neq b$）沒有邏輯立基，只能由主張立基。
- **構成者的存在**：原子事實 $[Fa]$、$[Rab]$、不透明的 $[\Box\ldots]$ 以其中每個名稱的 $\mathrm{Exists}$ 為部分立基；同一與存在事實本身不在此列，否則 $[a=a]$ 會因規則本身而循環。
- **主張**：從被立基者連到 `full` 的每個事實（一組直接完整立基），或 `partial` 的每個事實。`some` 的主張對每個使立基成立的關係各產生一組。

### 6.3 閉包、循環與鏈

- **部分立基**：$A\prec B$ 若且唯若 $A$ 屬於 $B$ 的某組直接完整立基；`transitivity` 開著時取遞移閉包。
- **自我立基**：以 Tarjan 演算法求強連通分量；含邊的分量（或自環）裡每個事實都部分立基自身。鏈是經過目標的最短循環（廣度優先），同長時依事實在文件中的順序；沒有指定目標時取全圖最短的循環。
- **鏈的顯示**：每一行寫 $X\prec Y$ 與規則名（「真選言項立基選言」「等值的兩式有相同的立基」「全稱事實以實例為部分立基」「弱可分辨性方案」），最後一行是 $A\prec A$（遞移性）。連續的同類量詞實例合成一行，所以 identity-fundamental 的鏈正好是文中 optional 區塊的五行；展開可看合併前的每一步。
- **空立基**：事實是空立基的，若它有一組直接完整立基，其中每個事實都是空立基的（空集合為起點）；以最小不動點計算。Donaldson 的「將完整立基逐層代入，一等於一也空立基」就是這個計算。
- **間接完整立基**：選定一個事實時，以切割（以一組完整立基替換其中一員）列出它的完整立基，深度 ≤ 3、最多 50 組；只供顯示，不影響判決。
- **基本性**：沒有直接完整立基、也不是空立基的真事實是基本事實。`metaGround` 為查詢目標的每組直接完整立基產生後設事實 $[\Gamma<\varphi]$：`fundamental` 時它是基本事實，`upward` 時它以 $\Gamma$ 為完整立基。基本對象依兩個判準列出：出現在某個基本事實中（組成判準）、存在事實沒有立基（存在判準）。
- **下降鏈**：沒有循環時，最長的部分立基鏈長度與那條鏈。

### 6.4 情形之間的比較

同一份案例的每個情形各算一次閉包。`relation` 查詢回報 $X\prec Y$ 在各情形中是否成立，以及 $X$、$Y$ 是否都為真；兩者都真而關係不同時，判決為「同樣的事實，不同的立基關係」（外在論）。

### 6.5 可判定性與上限

所有輸入有限：名稱 ≤ 8、量詞巢狀 ≤ 4、二階範圍是列出的清單，因此事實數有上限，閉包是有限圖上的遞移閉包（$O(V\cdot E)$，以位元集合實作）。上限：事實節點 ≤ 1500（`too-many-facts`）、`intensional` 的原子 ≤ 12（`too-many-atoms`）。瀏覽器上切換一條前提應在 50 毫秒內重算完；做不到就把節點上限降到 800。
無窮的結構不能直接計算：融合物的下降、所有自然數、所有二元關係都以案例列出的有限前段計算，元件在結果下方註明省略了什麼（第 7 節）。

## 7. 計算與示意的分界

| 項目 | 處理方式 |
| --- | --- |
| 共有的性質、性質／絕對／相對／弱可分辨、非自反證人 | 計算 |
| 各方案在每一對對象上的判決（含必然性衝突） | 計算 |
| 證據容許的同一假設、不可辨別的非遞移與反例 | 計算 |
| 部分立基閉包、自我立基與鏈、空立基、基本事實與基本對象 | 計算 |
| 同一組事實在兩個情形中的立基關係 | 計算 |
| 「所有性質」「所有關係」的二階量化 | 示意：只涵蓋案例列出的性質與關係，元件在說明中寫明 |
| 融合物的無窮下降、大於 3 的自然數 | 示意：計算有限前段，鏈尾標「⋯」，說明增加對象時鏈跟著變長 |
| 以任意真命題構造的關係讓任何事實都成為部分立基（Donaldson） | 只在文字說明 |
| 模態判準、必然不可分辨、跨世界同一、自由重組 | 圖族 C（第 15 節） |
| 非單調的立基（提前排除、阻卻條件） | 只在文字說明 |

## 8. 元件

共同 props：`doc`（文件、JSON 字串，或 `getGroundCase(id)` 的結果）、`locale`、`caption`、`presets`（`true` 為案例全部預設；`false`；id 的清單；或行內預設的清單）、`initialPreset`。所有元件可在伺服器端渲染，互動要用 client island。

| 元件 | 主要 props | 畫面 | 圖族 | 階段 |
| --- | --- | --- | --- | --- |
| `StructureView` | `doc`、`highlight` | 節點只標名稱；性質各佔一列，以勾叉比較各對象。關係名稱與自反性標在邊上 | 共用 | 1 |
| `DiscernibilityPanel` | `doc`、`pair`、`proposals`、`show` | 每步先問問題，再用一句話作答。比較性質時看表，討論關係時才畫出邊與證人。「計算細節」可切換性質、可分辨性、關係或方案判決 | A | 1 |
| `ProposalTable` | `rows: [{ doc, pair, label? }]`、`proposals` | 選案例與方案，圖旁顯示判決與理由；完整比較表收在「計算細節」 | A | 1 |
| `IdentityHypotheses` | `doc`、`mode: "hypotheses" \| "classifications"` | 名稱與觀察的清單、可能的分割（每個分割一列，名稱依塊上色）、每一對的「必同／必異／未定」矩陣；多個情形時並列實際分割與「證據相同」的判定 | A | 2 |
| `GroundChecker` | `doc`、`target`、`switches` | 圖旁顯示問題、答案及前八步推導的文字摘要；完整公式、各事實的立基與前提收在「計算細節」 | B | 1 |
| `GroundCompare` | `doc`、`target`、`left`、`right` | 同一目標在兩個情形或兩組前提下並排，最後一行說兩邊的差別（外在論、個別化的比較） | B | 3 |

> 現況：`IdentityHypotheses` 的 `mode` 目前只有 `classifications`（Williamson 的相配關係與分割）；`hypotheses` 尚未實作。

`GroundChecker` 的推導內容（identity-fundamental 的第一個預設；公式只在「計算細節」展開）：

```text
┌───────────────────────────────────────────────────────────────────────┐
│ [立基推導]  Black 的兩球                                   下載圖片  │
├───────────────────────────────────────────────────────────────────────┤
│  (a)Castor ──── R：相距兩英里 · 非自反 ──── (b)Pollux                 │
├───────────────────────────────────────────────────────────────────────┤
│ [a≠b] 部分立基自身                                                     │
│   [a≠b] ≺ [¬Rab ∨ a≠b]      真選言項立基選言                           │
│   [a≠b] ≺ [Rab → a≠b]       等值的兩式有相同的立基                     │
│   [Rab → a≠b] ≺ [R 是非自反的]   全稱事實以實例為部分立基（合併 2 步） │
│   [R 是非自反的] ≺ [a≠b]    弱可分辨性方案                             │
│   [a≠b] ≺ [a≠b]             遞移性                                     │
├───────────────────────────────────────────────────────────────────────┤
│ [第 1–4 步：以條件句定義]  [改用 ∀x¬Rxx]  [不承認等值式共享立基]       │
│ ▸ 計算細節                                                             │
└───────────────────────────────────────────────────────────────────────┘
```

- 「計算細節」的前提分頁只列這個案例用到的前提（`switches` 可再縮減）；立基分頁列出依據、定義變體與不成立的主張。
- 查循環時，沒有循環就顯示「沒有事實部分立基自身」；查目標的完整立基時，直接顯示所求的事實。
- 預設按鈕放在框內圖下，以 `aria-pressed` 標記；只在結果不符預期時提示。
- 鏈與判決有純文字版本（`aria-live`），螢幕閱讀器讀得到每一行。

## 9. 文章與預設的對照

每篇 A、B 文章都對應到至少一個預設，或註明不做。路徑相對於 `blog/src/content/posts/phlosophy/`；預期欄是 `expect` 的要點。

### 9.1 A：有限結構上的可分辨性

| 文章與段落 | 案例 id | 元件 | 預設與預期 | 階段 |
| --- | --- | --- | --- | --- |
| `metaphysic/identity-grounding/identity-fundamental.md`「兩個球共有一切性質」 | `black-spheres-2mi` | `DiscernibilityPanel` | `shared-qualities`：共有一切質性性質（含「距離某個球兩英里」），不絕對、不相對可分辨；性質方案 `necessitation-conflict` | 1 |
| 同上，`scope: all` 的說明（「是 Castor」） | `black-spheres-2mi` | `DiscernibilityPanel` | `haecceity`：以「與 $a$ 同一」區分，判決 `trivial` | 1 |
| 同上「從各自具有的性質到彼此具有的關係」兩步 | `black-spheres-2mi` | `DiscernibilityPanel` | `weak`：非自反證人 $R$（相距兩英里），弱可分辨性方案 `explained` | 1 |
| 同上「性質方案與弱可分辨性方案的比較」表 | `eiffel-self`、`black-spheres-2mi` | `ProposalTable` | 兩列兩欄：鐵塔與自身兩方案都 `explained`；兩球性質方案 `necessitation-conflict`、弱可分辨性 `explained` | 1 |
| 同上，重合的球與玻色子 | `coinciding-spheres` | `DiscernibilityPanel` | `coinciding`：$Rab$ 為真的關係只有「相距 0」，`checkRelation` 反例 $a$（$Raa$）；弱可分辨性方案 `no-ground`；存在方案 `explained` | 1 |
| `books/metaphysic/grounding-handbook/29.identity.md`「性質提議的立基判準」與「性質提議如何判定 Castor 與 Pollux」三步 | `black-spheres-10m`（銀、五公斤、十公尺） | `DiscernibilityPanel` | `clause-distinct`：相異條款 `no-ground`；`clause-identity`：同一條款的立基成立；`necessitation`：開著時 `necessitation-conflict`，關掉時 `no-ground` | 1 |
| 同上「部分關係」「空立基」兩節 | `black-spheres-10m` | `ProposalTable` | 自訂方案：部分關係方案 `explained`（兩球互不為部分）；擴充的空立基方案 `same-ground` | 2 |
| `metaphysic/identity-grounding/necessary-indiscernibles.md` 重疊的球 | `overlapping-spheres` | `DiscernibilityPanel` | `actual`：實際上共有一切質性性質與關係、不弱可分辨；「可能有別／必然不可分辨」的判準標為圖族 C | 2（模態部分 4） |
| 同上，布萊克的兩顆鐵球與 Wörner 的四項事實 | `black-spheres-1mi` | `DiscernibilityPanel` | `woerner`：弱可分辨，列出 $[Rab],[Rba],[\neg Raa],[\neg Rbb]$ | 2 |
| `metaphysic/identity-grounding/puzzle-about-identity.md`「展示兩次的積木」 | `lego-block`（情形 `same`、`swapped`） | `IdentityHypotheses` | `block`：兩個情形的觀察相同；$A=B$、$A\neq B$ 兩個假設都可能；實際分割不同 | 2 |
| 同上「共有所有性質」的夸克三步 | `quarks-eiffel` | `DiscernibilityPanel`；B 見 9.2 | `quark`：唯一的差別是非質性的「到鐵塔的距離」；`scope: nonhaecceitistic` 時性質方案 `explained`，`qualitative` 時 `no-ground` | 2 |
| `metaphysic/identity-grounding/grounding-of-identities.md` 三種性質的世界 | `pqr-world`（$a=b$） | `DiscernibilityPanel`；B 見 9.2 | `pqr`：共有 $P,Q,R$，性質方案 `explained` | 2 |
| `metaphysic/identity-grounding/identity-and-discrimination.md`「不可辨別何以不傳遞」 | `testimony-abc` | `IdentityHypotheses` | `testimony`：乙＝甲、乙＝丙都可能，甲＝丙不可能；不可辨別關係不遞移，反例（甲，乙，丙）；$甲\neq乙\lor乙\neq丙$ 在每個假設中為真，兩個選言項都不是 | 2 |
| 同上，相配的經驗與極大分類（甲乙丙、甲乙丙丁） | `matching-abcd` | `IdentityHypotheses` `mode="classifications"` | `maximal`：三段經驗有兩種極大分類；四段經驗有兩類與三類兩種，塊數最少者為兩類 | 2（選做） |

### 9.2 B：立基推導

| 文章與段落 | 案例 id | 預設與預期 | 階段 |
| --- | --- | --- | --- |
| `metaphysic/identity-grounding/identity-fundamental.md`「反駁與回應」四步與 optional 推導 | `black-spheres-2mi` | `irr-conditional`：$[a\neq b]\prec[a\neq b]$，鏈為真選言項、等值式、全稱實例、弱可分辨性方案、遞移；`no-equivalents`：無循環；`irr-negation`：無循環，並註明兩個定義在本結構上同真 | 1 |
| 同上「花的存在能解釋什麼？」 | `black-spheres-2mi` | `existence-quantified`：存在方案下 $[a=a]\prec[a=a]$（存在式的實例）；`existence-predicate`：無循環，$[a\neq b]$ 的完整立基為 $\{[Ea],[Eb]\}$ | 1 |
| `books/metaphysic/grounding-handbook/29.identity.md`「存在：一項存在事實和兩項存在事實」三步 | `black-spheres-10m` | `existence-quantified`：$[c=c]\prec[c=c]$；`existence-predicate`：無循環；`predicate-but-partial`：加上主張「$\exists x(x=c)$ 部分立基 $Ec$」後循環回來 | 1 |
| `metaphysic/identity-grounding/indiscernibility-grounds-identity.md`「同一與相異何以各自造成循環」 | `hesperus-phosphorus`（兩名同指） | `identity-cycle`：全稱實例 $[h=h\leftrightarrow p=h]$、雙條件、遞移，$[h=p]\prec[h=p]$；`qualitative-only`：無循環；`no-transitivity`：無循環 | 2 |
| 同上，相異的循環（蘇格拉底與鐵塔） | `socrates-eiffel` | `distinct-cycle`：見證「與蘇格拉底同一」給 $[s=s\land e\neq s]$，$[s\neq e]\prec[s\neq e]$；同時列出非循環的立基（「是人」） | 2 |
| 同上「同一事實的立基者」（代理項） | `hesperus-phosphorus` | `proxy`：立基改為 $[\forall,\lambda X.(Xh\leftrightarrow Xp)]$，無循環 | 2 |
| `metaphysic/identity-grounding/higher-order-identities.md`「存在與不可分辨性為何會造成循環？」 | `lo-self-identity` | `quantified-existence`：$[a=a]\prec[a=a]$；`primitive-E`：無循環；`some-property`：以 $\exists F\,Fa$ 立基，見證 $\lambda x.(x=x)$（質性）使循環回來，`scope: qualitative` 也一樣；`indiscernibility-partial`：只承認實例是部分立基仍循環；`proxy`：無循環 | 2 |
| `metaphysic/two-explanatory-identity-criteria.md` 兩條判準與兩個較短論證 | `ns-two-criteria`（$a,b$ 同指；性質 $H,F$ 同指） | `both`：$[a=b]\prec[H=F]\prec[a=b]$；`individual-only`：經 $a$ 的存在、見證 $b$ 回到 $[a=b]$；`property-only`：經 $F$ 的存在、見證 $G$ 回到 $[F=G]$；`no-constituent-existence`、`no-existential`、`no-transitivity`：各自無循環（結語的三項共同假設） | 2 |
| `metaphysic/grounding-identity-in-existence.md` 單元素集與 $\{o,t\}$ | `obama-sets` | `singleton`：$[o=o]\prec[\,|\{o\}|=1\,]$（存在見證、連言、受限全稱）；`unrestricted`：另有 $[t\notin\{o\}]$ 這類無關事實；`pair-set`：$[o\neq t]\prec[\,|\{o,t\}|=2\,]$ | 2 |
| `metaphysic/identity-grounding/puzzle-about-identity.md` 夸克的距離 | `quarks-eiffel` | `quark-chain`：$[q_1\neq q_2]$ 的部分立基含兩個距離事實 | 2 |
| `metaphysic/identity-grounding/grounding-of-identities.md` 三個連言與六個原子；必然論與總體事實 | `pqr-world` | `three-conjunctions`：$[a=b]$ 的部分立基含 $[Pa\land Pb]$ 等三項與六個原子；`extra-c`：情形 `with-c` 中多一個不是 $P$ 的 $c$，「一切都是 $P$」為假而兩個實例仍真；`totality`：完整立基加上 $[\mathrm{Tot}]$ | 2 |
| `metaphysic/identity-grounding/foundations-of-arithmetic.md` 三步與限制量詞 | `donaldson-numbers`（0–3；關係同一、零配零） | `unrestricted`：$[0=0]$ 部分立基於 $[1=1]$、$[1=1]$ 於 $[2\neq0]$、$[2\neq0]$ 於 $[3=3]$；`restricted`：$[0=0]$、$[1=1]$ 空立基，不含更大的數；`autoarithmetic`：以「等於一」配對，$[1=1]\prec[1=1]$，受限時仍然循環 | 3 |
| 同上，任意真命題成為數目不等的部分立基 | — | 不做：需要以任意命題構造的二元關係，第 7 節，文字說明 | — |
| `metaphysic/identity-grounding/real-definitions-generalized-identity.md` 三步 | `correia-definition` | `worldly`：`individuation: referents` 下定義關係 $[\mathrm{Def}(G,G)]$ 成立，`checkRelation` 非自反失敗，反例 $G$；`representational`：`terms` 下非自反成立；`double-negation`：`intensional` 下 $[p]<[\neg\neg p]$ 成為 $[p]\prec[p]$ | 3 |
| `metaphysic/identity-grounding/unified-foundations-essence-ground.md`「必要與充分能否彼此定義？」 | `fine-sufficiency` | `dorr-rayo`：以「$p$ 與 $p\land q$ 為同一事實」定義充分，代入 $q=p$、`intensional` 下得到 $p$ 足以構成自身；`terms`：不成立 | 3 |
| 同上，以自身為唯一成員的集合 $s$ 與切割 | `fine-singleton-self` | `cut`：本質主張加上遞移，$[s=s]$ 出現在自己的條件中；本質關係以 `relation: "essence"` 的主張表示，閉包與立基分開 | 3（選做） |
| `metaphysic/metaphysical-foundationalism.md` 融合物的無窮下降 | `fusion-descent`（$x_0$–$x_4$、$f(0)$–$f(4)$） | `generation-grounds`：最長下降鏈 4，說明 $n$ 個原子時鏈長 $n-1$、無窮時不終止（示意）；`bevan`：只以每種完整生成都需要的部分為立基，鏈止於原子 | 3 |
| `books/metaphysic/grounding-handbook/10.necessity.md` 外在論的反例兩步 | `skiles-externalism`（情形 `s1`：$p,q$；`s2`：$p,r$） | `externalism`（`GroundCompare`）：$[p]$ 與 $[(p\land q)\lor r]$ 在兩個情形中都真；$[p]\prec[(p\land q)\lor r]$ 在 `s1` 成立、在 `s2` 不成立 | 3 |
| 同上，比爾的提前排除 | — | 不做：非單調的立基，第 7 節，文字說明 | — |
| `books/metaphysic/grounding-handbook/9.meta-ground.md` 崩潰問題三步 | `litland-collapse` | `fundamental-meta`：後設立基事實沒有立基時，依組成判準 $b$ 是基本對象（崩潰）；`upward`：$\Gamma<(\Gamma<Eb)$ 下 $b$ 不是基本對象；兩者依存在判準 $b$ 都不是基本的 | 3 |
| 同上，Loss 的自由重組歸謬 | — | 圖族 C：需要基本事實在多個世界中獨立變動 | 4 |

## 10. 部落格接入

文章現在都是 `.md`，放在 MyGitNotes 的 compilation 中；`identity-grounding.compilation.yml` 以含副檔名的路徑列出每一章。Astro 的 `.md` 不能用元件，要嵌入互動圖就得改變其中一邊。

| 做法 | 怎麼做 | 好處 | 代價 |
| --- | --- | --- | --- |
| A. 改成 `.mdx`（建議） | 只改要嵌圖的那幾篇：`git mv x.md x.mdx`，同一個提交更新所有列出它的 `compilation.yml`（`29.identity`、`10.necessity`、`9.meta-ground` 另在 grounding-handbook 的 yml）與 `phd-essay/notes/readings/*/index.md` 的 `blog_post` | 與因果講義相同的機制（57 篇 `.mdx`）；Astro island、`client:visible`、建置時驗證都現成；網址不變（entry id 不含副檔名）；MyGitNotes 把 `.mdx` 列為筆記 | MDX 比 Markdown 嚴：數學以外的 `{`、`<`、HTML 註解、`<https://…>` 自動連結會讓編譯失敗，轉換前要先檢查；`blog_post` 沒有建置檢查，漏改不會報錯；MyGitNotes 裡 JSX 標籤以原文顯示 |
| B. `.md` 加 directive | 新的 remark directive `::ground{case="…" preset="…"}`，建置時以 `renderToString` 輸出伺服器 markup，頁面另載一支以 `data-` 屬性 hydrate 的腳本 | 路徑與 yml 都不動；MyGitNotes 顯示一行 directive | 自己做一套 island 機制，與 Astro 的 hydration 和 `LocaleProvider` 並存；props 只能是字串屬性，行內預設與 `doc` 都寫不進去；多一支全站腳本 |
| C. 嵌入頁與 iframe | 照 `/causal/embed/model/<id>/` 另做 `/ground/embed/<case>/<preset>/`，文章以 directive 放 iframe | 文章不動；嵌入頁也能給別站用 | iframe 高度要另行同步；暗色與語言不跟頁面；搜尋與無障礙較差；每個預設一頁 |

建議 A，理由是部落格已經以這個方式承載因果講義，建置期驗證、預設檢查與 island 都不必另做；代價集中在一次性的轉換檢查。

部落格端照 `src/components/causal/CausalModel.astro` 新增 `src/components/ground/GroundFigure.astro`：

- props：`case`（隨附案例 id）或 `doc`（行內）、`as`（`discernibility`、`proposals`、`hypotheses`、`ground`、`compare`）、`presets`、`locale`，其餘傳給元件。
- 建置時以 `parseGroundJson` 驗證、以 `checkPresets` 核對預設，任一失敗就丟錯讓建置失敗。
- 依 `as` 渲染對應元件並加 `client:visible`；樣式載入 `logic-atlas/causal/style.css` 與 `logic-atlas/ground/style.css`。

每篇文章的轉換步驟（由寫文章的那一輪做，不由套件做）：

1. 轉換前檢查：在數學以外搜尋 `{`、`}`、`<`、`<!--`、`<http`；`:::info{title=…}` 這類 directive 在 `.mdx` 中可用（因果講義已在用）。
2. `git mv` 成 `.mdx`，更新列出它的每個 `compilation.yml` 與 reading 的 `blog_post`；以 `grep -rn "<檔名>.md"` 確認沒有殘留。
3. 在文中適當處插入 `<GroundFigure …/>`；文中原有的表格與推導保留，圖是補充（第 16 節第 4 題）。
4. 跑部落格建置與 `prettier --check .`（部落格 CI 對整個 blog 跑）。

## 11. 測試與 oracle

沿用三層：引擎的單元與性質測試、外部 oracle 的 fixture、元件的伺服器渲染金檔。

- **預設**：`src/ground/cases/` 每份案例的每個預設都跑 `checkPresets`，不符就失敗；第 9 節的預期就是這些測試的內容。
- **文章的鏈**：identity-fundamental 的鏈逐行與文中 optional 推導相同（$A\prec D$、$A\prec C$、$C\prec N$、$N\prec A$、$A\prec A$）；29.identity、two-explanatory 的循環依文中步驟的順序出現。
- **性質測試**：
  - 閉包遞移、自我立基的鏈每一條邊都能在直接完整立基中找到，鏈首尾相同。
  - 關掉 `transitivity` 時只剩直接邊；每關掉一條規則，閉包只會變小。
  - 隨機的 ≤ 5 對象結構上，自同構判定的「絕對不可分辨」與窮舉深度 ≤ 2 的質性公式一致。
  - 弱可分辨性在對稱的非自反關係下成立、只有自反關係時不成立；同一假設的數目等於 Bell 數減去被證據排除的分割。
  - `intensional` 個別化下等值事實合一，`terms` 下不合一。
- **外部 oracle（`oracle/ground.py`，不隨套件發佈）**：獨立撰寫的 Python 實作讀同一份 JSON，產生事實與直接邊後，以 clingo（答案集程式）計算遞移閉包、強連通分量與空立基的不動點，可分辨性以 Python 窮舉排列核對。fixture 記錄工具版本，重新產生前全部驗證，並提供 `--break-truth` 確認驗證會失敗，同 [oracle/README.md](../oracle/README.md) 的規則。clingo 在 Docker 中建置成本過高時，退回純 Python 的閉包實作。
- **元件**：每個元件在 Node 上伺服器渲染一次（`check-dist-ssr`）；兩種語言各一份伺服器 markup 金檔；前提切換與預設按鈕的鍵盤操作；元件原始碼不得含不在訊息表中的中文（照 `no-literals.test.ts`）。

## 12. i18n 與術語

- 預設 `zh-TW`，另有 `en`；介面字串在 `src/ground/i18n/`。案例文字兩種語言必填；行內文件可只給字串。
- 引擎的判決與鏈只帶代碼與參數，句子由元件依語言組成，例如「$[a\neq b]\prec[\neg Rab\lor a\neq b]$，真選言項立基選言」。
- 記號：$\prec$ 部分立基、$<$ 完整立基（照 identity-fundamental 的推導與 Elgin），空立基寫「$\varnothing<[\varphi]$」並在文字中說「空立基」。

| 英文 | 譯名 | 備註 |
| --- | --- | --- |
| ground / grounding | 立基 | |
| full ground | 完整立基 | |
| partial ground | 部分立基 | |
| zero-grounding | 空立基 | 與「無立基」（ungrounded）分開 |
| ungrounded / fundamental fact | 無立基／基本事實 | |
| qualitative property | 質性性質 | 「純質性」用於 Thornton（圖族 C） |
| haecceity | 此性 | 介面同時寫「與 $a$ 同一」 |
| conjunction / conjunct | 連言／連言項 | |
| disjunction / disjunct | 選言／選言項 | |
| instance / witness | 實例／見證 | |
| restricted / unrestricted generality | 受限／不受限的全稱 | |
| totality fact | 總體事實 | |
| weak discernibility | 弱可分辨性 | |
| absolute / relative discernibility | 絕對／相對可分辨 | |
| reflexive / irreflexive relation | 自反關係／非自反關係 | |
| irreflexivity of ground | 立基的非自反性 | |
| transitivity | 遞移性 | 文章兩種寫法都有，見第 16 節第 5 題 |
| grounding necessitation | 立基的必然性 | |
| identity of indiscernibles | 不可分辨者同一原則 | |
| indiscernibility of identicals | 同一者不可分辨 | |
| indiscriminability | 不可辨別 | 與「不可分辨」分開 |
| proposal | 方案 | 文章有「方案」「提議」「說」三種寫法，見第 16 節第 5 題 |
| proxy | 代理項 | |
| individuation of facts | 事實的個別化 | |
| meta-ground | 後設立基 | |
| infinite descent / well-founded | 無窮下降／良基 | |

## 13. 大小預算

計量方式同 [check-size.mjs](../scripts/check-size.mjs)：入口加上它靜態引用的所有檔案，gzip 逐檔計算，不計 React、KaTeX、zod。下表是依程式量的估計；第一次 `build:lib` 後改成量測值加約 10%。

| 入口 | raw | gzip | 估計依據 |
| --- | --- | --- | --- |
| `logic-atlas/ground` | 95 kB | 28 kB | 剖析器、求值、規則與閉包約 1,600 行，五個元件約 1,200 行；對照 `logic-atlas/modal` 量測 102.7 kB／27.8 kB |
| `logic-atlas/ground/cases` | 40 kB | 10 kB | 約 25 份案例 |
| 既有的因果與模態入口 | 不得變大 | 不得變大 | 分開建置 |

現行預算以 check-size.mjs 為準：ground 建置（`ground`、`ground/cases`、`ground/pairing`、`ground/spacetime` 及其案例）輸出壓縮後的檔案，以壓縮後的大小計量；`ground/structure` 另外建置，未壓縮。

硬性檢查：元件入口不得靜態引用案例；ground 以外的入口不得引用 ground 建置的檔案；每個入口在 Node 上能伺服器渲染。

## 14. 階段

```steps
items:
  - title: 階段 0：骨架
    status: todo
    body: "src/logic/structure.ts（類別、指稱、外延、自同構）、vite.lib.ground.config.ts、logic-atlas/ground 與 /ground/cases 入口、訊息表、大小與伺服器渲染檢查；因果與模態入口不變。"
  - title: 階段 1：identity-fundamental 與 29.identity
    status: todo
    body: "A：共有性質、四種可分辨性、非自反證人、性質／弱可分辨性／存在三個方案的判決與必然性開關；B：連言、選言、存在、全稱（不受限）、等值式、遞移、主張與定義變體、terms 個別化、循環與鏈。元件 StructureView、DiscernibilityPanel、ProposalTable、GroundChecker。案例 black-spheres-2mi、black-spheres-10m、eiffel-self、coinciding-spheres。部落格：兩篇轉 .mdx、GroundFigure.astro。"
  - title: 階段 2：不可分辨性與存在的循環
    status: todo
    body: "B：雙條件、β、二階範圍與此性、名稱同指、構成者的存在、受限全稱、總體事實、代理項；A：同一假設與 IdentityHypotheses、自訂方案。文章：indiscernibility-grounds-identity、higher-order-identities、two-explanatory、grounding-identity-in-existence、puzzle-about-identity、grounding-of-identities、identity-and-discrimination、necessary-indiscernibles（實際部分）。"
  - title: 階段 3：數、定義、外在論與基本性
    status: todo
    body: "否定規則、空立基、referents 與 intensional 個別化、情形與 GroundCompare、後設立基與基本對象、生成與下降鏈。文章：foundations-of-arithmetic、real-definitions-generalized-identity、unified-foundations-essence-ground、10.necessity、9.meta-ground、metaphysical-foundationalism。"
  - title: 階段 4：圖族 C（帶個體的可能世界）
    status: todo
    body: "每個世界一個 A 的結構、跨世界同一、模態方案（可能有別／必然不可分辨）、Loss 的自由重組；Kripke 的標準公尺、Bizet／Verdi 等 C 清單的文章。另行設計。"
```

階段 2 的 A 與 B 互不相依，可以分兩個工作樹並行；階段 3 依賴階段 2 的規則與個別化。每個階段結束時，該階段的元件都要有示範站頁面、兩種語言的金檔、oracle fixture，與部落格對應文章的嵌入。

## 15. 圖族 C 的預留

C 不在本設計的實作範圍，這裡只定它要沿用的形狀，免得階段 1–3 做出阻礙它的決定。

- 世界就是情形的推廣：`scenarios` 從「原子真值指派」擴成「每個情形一個結構」（各自的 `individuals`、性質與關係的外延），共用一份名稱表；跨世界同一就是同一名稱在兩個世界指同一對象。
- 模態方案寫成條款：同一 $\Box\forall P(Pa\leftrightarrow Pb)$、相異 $\Diamond\exists P(Pa\land\neg Pb)$，由 C 的引擎在世界清單上求值，A 的判決表多一欄。
- `WorldLanes` 繼續只服務因果案例；C 的世界並列圖另做，借用 `StructureView` 畫每個世界。
- 部落格的 C 文章（`kripke-naming-and-necessity`、`fact-that-x-equals-y`、`essence-and-identity-2020`、hale-and-hoffman 兩章）與上表標為 4 的段落，在 C 的設計文件中對照。

## 16. 風險

- **把論證畫成判決的錯覺**：讀者可能以為引擎證明了文章的結論。圖只說「在這些前提與這個有限結構下」，每個判決旁列出用到的前提；切換鈕讓「放棄哪一條就沒有循環」直接可見。
- **有限化的誤導**：「所有性質」只是列出的性質，下降鏈只是前段。元件在結果下方固定寫出範圍與省略，不只寫在說明裡。
- **規則的爭議**：等值式共享立基、構成者的存在、β 同一都是文獻中有爭議的前提，預設值會被讀成作者立場。每個案例的預設值照該篇文章的論證設定，並在切換列上標出「本文採用」。
- **MDX 轉換**：個別文章的轉換可能因 `{` 或 `<` 失敗，或漏改 `blog_post`；第 10 節的檢查步驟與部落格建置負責攔下前者，`grep` 負責後者。
- **事實數膨脹**：二階量詞乘上名稱與巢狀量詞，`donaldson-numbers` 最接近上限；若超過，案例縮成 0–3 並把四項配對條件拆成具名事實。
- **clingo oracle 的建置成本**未知；已備純 Python 的退路。

## 17. 決定

2026-11-30 Wei Hung 決定：以下五題都照建議做。

1. **子路徑的名稱與位置**：建議新開 `logic-atlas/ground`（A、B 與日後的 C 都在這裡，有限結構放 `src/logic/structure.ts` 與模態、集合共用）；另一個選擇是放進保留的 `logic-atlas/set`，代價是集合論講義與同一性文章互相拖大，且 `/set` 的 ZFC 範圍要改寫。
2. **案例資料放哪裡**：建議隨套件發佈（`logic-atlas/ground/cases`，CC BY，附出處），因為判決是對文獻的主張，預期要在套件的測試裡核對，而且 Black 的兩球被三篇文章共用；另一個選擇是照模態的前例放在部落格，套件只附元件，代價是預設的檢查只在部落格建置時發生。
3. **嵌入機制**：建議只把要嵌圖的文章改成 `.mdx`，同一提交更新 compilation 與 `blog_post`（第 10 節做法 A）；另兩個選擇是 `.md` 加自訂 directive 與 hydration 腳本，或 iframe 嵌入頁。
4. **文中原有的表格與推導是否保留**：建議保留（例如 identity-fundamental 的比較表與 optional 推導），圖放在其後作為可操作的補充，MyGitNotes 與 RSS 讀者仍讀得到內容；另一個選擇是以 `ProposalTable` 取代文中的表，避免重複。
5. **介面術語的兩處不一致**：文章對立基的這項性質有「傳遞性」（identity-fundamental）與「遞移性」（29.identity）兩種寫法，對 proposal 有「方案」「提議」「說」三種寫法。建議介面一律用「遞移性」（與模態的關係性質一致）與「方案」（階段 1 的主文 identity-fundamental 用「方案」）；文章本身不改。
