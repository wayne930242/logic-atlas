import type { Locale } from '../../engine/types.ts'
import { useLocale } from '../../components/i18n/messages.ts'
import type { GroundProblem } from '../engine/errors.ts'
import { groundProblemOf, groundProblemText } from '../engine/errors.ts'
import { GROUND_EN } from './en.ts'
import type { GroundMessages } from './zh.ts'
import { GROUND_ZH } from './zh.ts'

/**
 * The ground figures' text, in Traditional Chinese (zh.ts, the default) and English (en.ts). The
 * language comes from the same {@link useLocale} as the other figures; the tables stay apart so no
 * family loads another's.
 */

export type { GroundMessages }

export const GROUND_MESSAGES: Readonly<Record<Locale, GroundMessages>> = { 'zh-TW': GROUND_ZH, en: GROUND_EN }

export function useGroundMessages(): GroundMessages {
  return GROUND_MESSAGES[useLocale()]
}

export function groundProblemMessage(p: GroundProblem, t: GroundMessages): string {
  return groundProblemText(p, t.problems)
}

/** Any thrown value as text: our problems per locale, anything else by its own message. */
export function groundErrorMessage(error: unknown, t: GroundMessages): string {
  const p = groundProblemOf(error)
  if (p !== undefined) return groundProblemMessage(p, t)
  return error instanceof Error ? error.message : String(error)
}
