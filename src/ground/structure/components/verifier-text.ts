import type { TruthmakerReport } from '../engine/truthmaker.ts'
import { nodeSymbol } from './layered-layout.ts'

type States = TruthmakerReport['conjunction']
export const stateText = (s: States[number]) => s.map(atom => nodeSymbol(atom).text).join('⊔') || '∅'
export const extentText = (states: States) => states.length ? `{${states.map(stateText).join(', ')}}` : '∅'
