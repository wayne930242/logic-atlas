import { referent } from '../../logic/structure.ts'
import type { Premises } from '../engine/premises.ts'
import type { GroundCase } from '../data/case.ts'
import { useGroundMessages } from '../i18n/messages.ts'
import { labelOf } from './case-text.ts'

/** One row per property, one column per selected individual, even for a self-pair. */
export function PropertyGrid({
  c,
  names,
  scope = 'all',
  onlyHaecceities = false,
}: {
  readonly c: GroundCase
  readonly names: readonly string[]
  readonly scope?: Premises['scope']
  readonly onlyHaecceities?: boolean
}) {
  const t = useGroundMessages()
  const ids = [...new Set(names.map((id) => referent(c.structure, id) ?? id))]
  return (
    <div className="ca-ground-scroll">
      <table className="ca-ground-table ca-ground-properties" data-table="properties" aria-label={t.propertiesHeading}>
        <thead>
          <tr>
            <th scope="col">{t.propertiesHeading}</th>
            {ids.map((id) => (
              <th key={id} scope="col">
                {labelOf(c, id, t)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {c.structure.properties.map((p) => {
            if ((scope === 'qualitative' && !p.qualitative) || (p.haecceityOf !== undefined && scope !== 'all')) return null
            const cells = ids.map((id) => p.extension.includes(id))
            const differs = cells.some((v) => v !== cells[0])
            if (onlyHaecceities && (!differs || p.haecceityOf === undefined)) return null
            return (
              <tr key={p.id} data-property={p.id} data-differs={differs || undefined}>
                <th scope="row">
                  {labelOf(c, p.id, t)} <small>{p.haecceityOf !== undefined ? t.haecceity : p.qualitative ? t.qualitative : t.nonQualitative}</small>
                </th>
                {cells.map((v, i) => (
                  <td key={ids[i]}>
                    <span aria-label={v ? t.yes : t.no} role="img">
                      {v ? '✓' : '✗'}
                    </span>
                  </td>
                ))}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
