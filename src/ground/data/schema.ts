import { z } from 'zod'
import { PROPOSAL_VERDICTS } from '../engine/proposals.ts'
import { IDENTIFIER_PATTERN, RANGE_NAMES } from '../engine/syntax.ts'

/**
 * Ground case documents (`kind: "ground-case"`), as hosts and the bundled cases write them in JSON:
 * a finite structure, definitions, proposals, grounding claims and targets, premise defaults and
 * presets. Formulas are strings in the authoring syntax (`parseRaw`). The schema checks the shape;
 * `checkGroundDoc` checks what the shape cannot say (known ids, formulas that resolve, premises).
 */

/** Text in both languages, or one string for both. */
export const groundTextSchema = z.union([z.string(), z.object({ 'zh-TW': z.string(), en: z.string() }).strict()])

const id = z.string().regex(IDENTIFIER_PATTERN)

const individualSchema = z
  .object({
    id,
    /** The letter facts are written with ([Rab]); default the id. */
    symbol: z.string().min(1).optional(),
    label: groundTextSchema.optional(),
  })
  .strict()

const propertySchema = z
  .object({
    id,
    symbol: z.string().min(1).optional(),
    /** Qualitative properties mention no particular individual. */
    qualitative: z.boolean(),
    label: groundTextSchema.optional(),
    /** The individuals that have it; or `define`, a formula in x. */
    holds: z.array(id).optional(),
    define: z.string().optional(),
  })
  .strict()

const relationSchema = z
  .object({
    id,
    symbol: z.string().min(1).optional(),
    qualitative: z.boolean(),
    label: groundTextSchema.optional(),
    /** The pairs (a, b) with a R b; or `define`, a formula in x and y. */
    pairs: z.array(z.tuple([id, id])).optional(),
    define: z.string().optional(),
  })
  .strict()

export const structureSchema = z
  .object({
    individuals: z.array(individualSchema).min(1),
    /** Extra names → the individual each refers to (two names for Venus). */
    names: z.record(id, id).default({}),
    properties: z.array(propertySchema).default([]),
    relations: z.array(relationSchema).default([]),
    /** `available`: every individual has the haecceity λx.(x = o), which `Prop` covers only under `scope: all`. */
    haecceities: z.enum(['none', 'available']).default('none'),
  })
  .strict()

const defSchema = z.union([
  z.string(),
  z
    .object({
      variants: z.record(z.string().regex(IDENTIFIER_PATTERN), z.string()),
      default: z.string(),
      /** How a fact of this definition is shown, with `{param}` for the arguments: `{R} is irreflexive`. */
      label: groundTextSchema.optional(),
    })
    .strict(),
])

const rangeSchema = z.enum(RANGE_NAMES as unknown as ['Qual', 'Prop', 'Rel'])

const clauseSchema = z
  .object({
    full: z.array(z.string()),
    some: z.record(id, rangeSchema).optional(),
  })
  .strict()

const proposalSchema = z
  .object({
    id,
    label: groundTextSchema,
    identity: clauseSchema.nullable(),
    distinctness: clauseSchema.nullable(),
  })
  .strict()

const claimId = z.string().regex(/^[A-Za-z][A-Za-z0-9_-]*$/)

const proposalClaimSchema = z
  .object({
    id: claimId,
    /** A proposal's clause, as a claim over x and y. */
    proposal: id,
    clause: z.enum(['identity', 'distinctness']),
    label: groundTextSchema.optional(),
  })
  .strict()

const directClaimSchema = z
  .object({
    id: claimId,
    /** The grounded fact, schematic in its free variables. */
    grounded: z.string(),
    full: z.array(z.string()).optional(),
    partial: z.array(z.string()).optional(),
    some: z.record(id, rangeSchema).optional(),
    label: groundTextSchema.optional(),
  })
  .strict()

const premiseSettingsSchema = z.record(z.string(), z.string())

const pairExpectSchema = z
  .object({
    /** The pair shares every qualitative property. */
    shared: z.boolean().optional(),
    propertyDiscernible: z.boolean().optional(),
    absolute: z.boolean().optional(),
    relative: z.boolean().optional(),
    weak: z.boolean().optional(),
    /** The relation found as the irreflexive witness, or null for none. */
    irreflexiveWitness: id.nullable().optional(),
    allReflexive: z.boolean().optional(),
    proposals: z.record(id, z.enum(PROPOSAL_VERDICTS)).optional(),
    /** Whether each clause's ground holds for the pair. */
    clauses: z.record(id, z.object({ identity: z.boolean().optional(), distinctness: z.boolean().optional() }).strict()).optional(),
  })
  .strict()

const groundExpectSchema = z
  .object({
    /** Some fact partially grounds itself. */
    selfGround: z.boolean().optional(),
    /** The fact whose chain is shown. */
    selfGroundFact: z.string().optional(),
    /** The chain's rules in order, without the closing transitivity. */
    chainRules: z.array(z.string()).optional(),
    /** Facts that are (or are not) partial grounds of the target. */
    partial: z.array(z.string()).optional(),
    notPartial: z.array(z.string()).optional(),
    /** Direct full grounds the target has, each a list of facts. */
    fullGrounds: z.array(z.array(z.string())).optional(),
    /** Claims whose ground does not hold for some true instance. */
    claimFails: z.array(claimId).optional(),
  })
  .strict()

const querySchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('pair'), pair: z.tuple([id, id]) }).strict(),
  z.object({ kind: z.literal('cycle'), target: z.string().optional() }).strict(),
  z.object({ kind: z.literal('grounds'), target: z.string() }).strict(),
])

const sectionSchema = z.enum(['structure', 'properties', 'discern', 'relations', 'verdicts', 'controls'])
export type Section = z.infer<typeof sectionSchema>

export const presetSchema = z
  .object({
    id: claimId,
    label: groundTextSchema,
    premises: premiseSettingsSchema.optional(),
    query: querySchema,
    show: z.array(sectionSchema).optional(),
    /** Prose accompanying the computed result while this preset is active. */
    explanation: groundTextSchema.optional(),
    /** Legacy prompt; accepted for documents written before 0.29, never displayed. */
    test: groundTextSchema.optional(),
    expect: z.union([pairExpectSchema, groundExpectSchema]),
  })
  .strict()

export const groundCaseSchema = z
  .object({
    kind: z.literal('ground-case'),
    id: z.string().regex(/^[a-z0-9][a-z0-9-]*$/),
    title: groundTextSchema,
    description: groundTextSchema.optional(),
    sources: z.array(z.object({ cite: z.string(), pages: z.string().optional() }).strict()).default([]),
    structure: structureSchema,
    /** `Name(params)` → body, or variants with a default (chosen by the premise `def:Name`). */
    defs: z.record(z.string(), defSchema).default({}),
    /** Proposals besides the built-in property, weak and existence proposals. */
    proposals: z.array(proposalSchema).default([]),
    ground: z
      .object({
        claims: z.array(z.union([proposalClaimSchema, directClaimSchema])).default([]),
        targets: z.array(z.string()).default([]),
      })
      .strict()
      .default({ claims: [], targets: [] }),
    /** Premise defaults for this case (`claim:<id>` keys included). */
    premises: premiseSettingsSchema.default({}),
    /** The premises the checker shows switches for, in order; default every one the case uses. */
    switches: z.array(z.string()).optional(),
    presets: z.array(presetSchema).default([]),
  })
  .strict()

export type GroundText = z.infer<typeof groundTextSchema>
/** A checked case document. */
export type GroundCaseDoc = z.infer<typeof groundCaseSchema>
/** A case document as written, before defaults are filled in. */
export type GroundCaseInput = z.input<typeof groundCaseSchema>
export type GroundPreset = z.infer<typeof presetSchema>
export type GroundPresetInput = z.input<typeof presetSchema>
export type GroundQuery = GroundPreset['query']
export type PairExpect = z.infer<typeof pairExpectSchema>
export type GroundExpect = z.infer<typeof groundExpectSchema>
export type ClaimDoc = GroundCaseDoc['ground']['claims'][number]

/** The expect keys a pair query answers. */
export const PAIR_EXPECT_KEYS: readonly string[] = Object.keys(pairExpectSchema.shape)
