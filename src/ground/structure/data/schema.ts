import { z } from 'zod'
import { PARTHOOD_VERDICTS } from '../engine/parthood.ts'

/**
 * The documents of `logic-atlas/ground/structure`, as JSON:
 * - `grounding-structure`: a grounding structure drawn as a picture (Dixon, Fig. 16.2; Bevan, Figs 1–2),
 * - `parthood-model`: a finite model of parthood drawn as a Hasse diagram (Varzi, SEP "Mereology", Figs 2–3, 6).
 * The schema checks the shape; `checkStructureDoc` (load.ts) checks the ids and the structure.
 */

const id = z.string().regex(/^[A-Za-z_][A-Za-z0-9_]*$/)
const caseId = z.string().regex(/^[a-z0-9][a-z0-9-]*$/)

/** Text in both languages, or one string for both. */
export const structureTextSchema = z.union([z.string(), z.object({ 'zh-TW': z.string(), en: z.string() }).strict()])

const sourcesSchema = z.array(z.object({ cite: z.string(), pages: z.string().optional() }).strict()).default([])

const nodeSchema = z
  .object({
    id,
    /** How the node is written: `a0` and `a_0` are a with the subscript 0, `0_b` is 0 with the subscript b; default the id. */
    symbol: z.string().min(1).optional(),
    label: structureTextSchema.optional(),
  })
  .strict()

/** The column each node is drawn in (0 is the leftmost); a node not listed is placed by the layout. */
const columnsSchema = z.record(id, z.number().min(0).max(16)).default({})

export const groundingStructureSchema = z
  .object({
    kind: z.literal('grounding-structure'),
    id: caseId,
    title: structureTextSchema,
    sources: sourcesSchema,
    /**
     * `lines` (Dixon): a line runs down from the grounded node to its ground; solid, dashed and dotted
     * for full, partial and properly partial ground, a box around joint full grounds.
     * `arrows` (Bevan): an arrow runs up from a ground to what it grounds.
     */
    notation: z.enum(['lines', 'arrows']).default('lines'),
    nodes: z.array(nodeSchema).min(1).max(16),
    /** Ellipses for the infinite rest of a sequence. A tail listed among its own grounds: each one is grounded by the next. */
    tails: z.array(id).default([]),
    /** `grounded` is fully grounded by the nodes `by` jointly. */
    full: z.array(z.object({ grounded: id, by: z.array(id).min(1) }).strict()).default([]),
    /** `grounded` is partially (with `proper`, properly partially) grounded by `by`. */
    partial: z.array(z.object({ grounded: id, by: id, proper: z.boolean().default(false) }).strict()).default([]),
    columns: columnsSchema,
    /** The row a node is drawn in, over the computed one (0 is the top). */
    rows: z.record(id, z.number().min(0).max(16)).default({}),
    /** Priority orders drawn over the structure (Bevan, Fig. 1): each tie pairs two nodes it ranks as equally fundamental. */
    priorities: z
      .array(z.object({ id, label: structureTextSchema, style: z.enum(['dashed', 'dotted']), ties: z.array(z.tuple([id, id])).min(1) }).strict())
      .default([]),
    /** What the engine should find. */
    expect: z.object({ fullFoundations: z.boolean().optional(), descent: z.boolean().optional(), fundamental: z.array(id).optional() }).strict().optional(),
  })
  .strict()

const pairPresetSchema = z
  .object({
    id: caseId,
    label: structureTextSchema,
    pair: z.tuple([id, id]),
    /** Prose accompanying the computed result while this preset is active. */
    explanation: structureTextSchema.optional(),
    /** Legacy prompt; accepted for documents written before 0.29, never displayed. */
    test: structureTextSchema.optional(),
    expect: z
      .object({
        /** The parthood proposal's verdict for the pair (Shumener 2020). */
        verdict: z.enum(PARTHOOD_VERDICTS).optional(),
        mutual: z.boolean().optional(),
        overlap: z.boolean().optional(),
      })
      .strict(),
  })
  .strict()

export const parthoodModelSchema = z
  .object({
    kind: z.literal('parthood-model'),
    id: caseId,
    title: structureTextSchema,
    sources: sourcesSchema,
    individuals: z.array(nodeSchema).min(1).max(16),
    /** Pairs [x, y]: x is part of y. Parthood is read as transitive (Varzi's lines are transitive parthood). */
    parts: z.array(z.tuple([id, id])).default([]),
    /** Everything is part of itself (Varzi's (16)); false for a nihilist who denies all parthood. */
    reflexive: z.boolean().default(true),
    /** Individuals whose pattern of parts repeats without end, drawn with an ellipsis under them (Varzi, Fig. 6). */
    continues: z.array(id).default([]),
    columns: columnsSchema,
    presets: z.array(pairPresetSchema).default([]),
    expect: z.object({ antisymmetric: z.boolean().optional(), atoms: z.array(id).optional() }).strict().optional(),
  })
  .strict()

export const truthmakerModelSchema = z.object({
  kind: z.literal('truthmaker-model'), id: caseId, title: structureTextSchema, sources: sourcesSchema,
  // At most 256 distinct unions in each intermediate conjunction.
  atoms: z.array(id).min(1).max(8),
  statements: z.array(z.object({ id, symbol: z.string().min(1), verifiers: z.array(z.array(id)) }).strict()).min(1),
  presets: z.array(z.object({
    id: caseId, label: structureTextSchema, grounds: z.array(id).min(1), grounded: id,
    expect: z.object({ c1: z.boolean(), c2: z.boolean(), ground: z.boolean() }).strict(),
  }).strict()).min(1),
}).strict()

export type TruthmakerModelDoc = z.infer<typeof truthmakerModelSchema>
export type TruthmakerModelInput = z.input<typeof truthmakerModelSchema>
export type TruthmakerPreset = TruthmakerModelDoc['presets'][number]

export const structureCaseSchema = z.discriminatedUnion('kind', [groundingStructureSchema, parthoodModelSchema, truthmakerModelSchema])

export type StructureText = z.infer<typeof structureTextSchema>
export type GroundingStructureDoc = z.infer<typeof groundingStructureSchema>
export type ParthoodModelDoc = z.infer<typeof parthoodModelSchema>
export type StructureCaseDoc = z.infer<typeof structureCaseSchema>
/** A document as written, before defaults are filled in. */
export type StructureCaseInput = z.input<typeof structureCaseSchema>
export type GroundingStructureInput = z.input<typeof groundingStructureSchema>
export type ParthoodModelInput = z.input<typeof parthoodModelSchema>
export type PairPreset = z.infer<typeof pairPresetSchema>
