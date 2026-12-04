import { useLocale } from '../../../components/i18n/messages.ts'
import type { Locale } from '../../../engine/types.ts'
import type { StructureProblem } from '../data/problems.ts'
import { structureProblemText } from '../data/problems.ts'
import { STRUCTURE_EN } from './en.ts'
import type { StructureMessages } from './zh.ts'
import { STRUCTURE_ZH } from './zh.ts'

/** The structure figures' text in Traditional Chinese (zh.ts, the default) and English (en.ts), by the surrounding locale. */

export type { StructureMessages }

export const STRUCTURE_MESSAGES: Readonly<Record<Locale, StructureMessages>> = { 'zh-TW': STRUCTURE_ZH, en: STRUCTURE_EN }

export function useStructureMessages(): StructureMessages {
  return STRUCTURE_MESSAGES[useLocale()]
}

export function structureProblemMessage(p: StructureProblem, t: StructureMessages): string {
  return structureProblemText(p, t.problems)
}
