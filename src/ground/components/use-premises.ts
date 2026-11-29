import { useMemo, useState } from 'react'
import type { Premises } from '../engine/premises.ts'
import { premiseValue } from '../engine/premises.ts'
import type { GroundCase } from '../data/case.ts'
import { premisesFor } from '../data/case.ts'
import type { PresetMismatch } from '../data/presets.ts'
import { checkPreset } from '../data/presets.ts'
import type { GroundPreset } from '../data/schema.ts'

/**
 * A figure's premises and its pressed preset. Pressing a preset sets its premises over the case's
 * defaults; changing a switch afterwards clears the preset, and with it the expectation line.
 */
export interface PremiseState {
  readonly premises: Premises
  /** Every premise key's current value, for the switches. */
  readonly values: Readonly<Record<string, string>>
  readonly active: GroundPreset | undefined
  /** The active preset's unmet expectations (undefined when none is active). */
  readonly mismatches: readonly PresetMismatch[] | undefined
  readonly setPremise: (key: string, value: string) => void
  readonly pick: (p: GroundPreset) => void
  /** Clears the active preset without changing the premises (the reader changed the query). */
  readonly release: () => void
}

export function usePremiseState(c: GroundCase, presets: readonly GroundPreset[], initialPreset: string | undefined, base?: Readonly<Record<string, string>>): PremiseState {
  const initial = presets.find((p) => p.id === initialPreset)
  const [settings, setSettings] = useState<Readonly<Record<string, string>>>(() => ({ ...base, ...initial?.premises }))
  const [activeId, setActiveId] = useState<string | undefined>(initial?.id)
  const premises = useMemo(() => premisesFor(c, settings), [c, settings])
  const active = presets.find((p) => p.id === activeId)
  const mismatches = useMemo(() => (active === undefined ? undefined : checkPreset(c, active)), [c, active])
  const keys = [...Object.keys(premises).filter((k) => k !== 'defs' && k !== 'claims'), ...Object.keys(premises.defs).map((d) => `def:${d}`), ...Object.keys(premises.claims).map((id) => `claim:${id}`)]
  const values = Object.fromEntries(keys.map((k) => [k, premiseValue(premises, k)]))
  return {
    premises,
    values,
    active,
    mismatches,
    setPremise: (key, value) => {
      setSettings((s) => ({ ...s, [key]: value }))
      setActiveId(undefined)
    },
    pick: (p) => {
      setSettings({ ...base, ...p.premises })
      setActiveId(p.id)
    },
    release: () => setActiveId(undefined),
  }
}
