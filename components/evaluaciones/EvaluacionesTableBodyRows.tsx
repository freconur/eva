import React from 'react'
import { RiGlobalLine, RiMapPin2Line } from 'react-icons/ri'
import { UgelEvaluacionGroup } from '@/features/utils/ugelOrganization'
import styles from '../../pages/admin/evaluaciones/evaluaciones.module.css'

interface EvaluacionesTableBodyRowsProps {
  orderedEvaluaciones: any[]
  groupByUgel: boolean
  groupedEvaluaciones: UgelEvaluacionGroup[]
  colSpan: number
  selectedUgel?: string
  onFilterByUgel?: (ugelValue: string) => void
  renderRow: (eva: any) => React.ReactNode
}

const EvaluacionesTableBodyRows: React.FC<EvaluacionesTableBodyRowsProps> = ({
  orderedEvaluaciones,
  groupByUgel,
  groupedEvaluaciones,
  colSpan,
  selectedUgel = 'all',
  onFilterByUgel,
  renderRow,
}) => {
  if (!groupByUgel) {
    return <>{orderedEvaluaciones.map((eva) => renderRow(eva))}</>
  }

  return (
    <>
      {groupedEvaluaciones.map((group) => {
        const count = group.evaluaciones.length
        const isSingleSpecificUgel = !group.isGeneral && group.ugels.length === 1
        const quickFilterTarget = group.isGeneral
          ? 'general'
          : isSingleSpecificUgel
          ? String(group.ugels[0])
          : null
        const isFilteredToThisGroup =
          quickFilterTarget !== null && selectedUgel === quickFilterTarget

        return (
          <React.Fragment key={group.key}>
            <tr className={styles.ugelGroupHeaderRow}>
              <td colSpan={colSpan} className={styles.ugelGroupHeaderCell}>
                <div className={styles.ugelGroupHeaderContent}>
                  <div className={styles.ugelGroupHeaderLeft}>
                    <span
                      className={`${styles.ugelGroupIconBox} ${
                        group.isGeneral
                          ? styles.ugelGroupIconGeneral
                          : styles.ugelGroupIconSpecific
                      }`}
                    >
                      {group.isGeneral ? <RiGlobalLine /> : <RiMapPin2Line />}
                    </span>
                    <span className={styles.ugelGroupTitle}>{group.title}</span>
                    <span className={styles.ugelGroupCountBadge}>
                      {count} {count === 1 ? 'evaluación' : 'evaluaciones'}
                    </span>
                  </div>

                  {onFilterByUgel && quickFilterTarget && (
                    <button
                      type="button"
                      onClick={() =>
                        onFilterByUgel(isFilteredToThisGroup ? 'all' : quickFilterTarget)
                      }
                      className={`${styles.ugelGroupQuickBtn} ${
                        isFilteredToThisGroup ? styles.ugelGroupQuickBtnActive : ''
                      }`}
                    >
                      {isFilteredToThisGroup ? 'Ver todas' : 'Solo este grupo'}
                    </button>
                  )}
                </div>
              </td>
            </tr>
            {group.evaluaciones.map((eva) => renderRow(eva))}
          </React.Fragment>
        )
      })}
    </>
  )
}

export default EvaluacionesTableBodyRows
