import { useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { catalog } from '@/content'
import type { Module } from '@/domain/catalog'
import type { ProgressSnapshot, StudyMap } from '@/domain/progress'
import { STUDY_STATUS } from '@/ui/labels'
import { paths } from '@/ui/paths'
import styles from './Atlas.module.css'

export type Lens = 'percurso' | 'dominio'

const LEVELS = [...new Set(catalog.modules.map((m) => m.level))].sort((a, b) => a - b)

/** Fração das competências do módulo que você já domina. */
function moduleMastery(module: Module, snapshot: ProgressSnapshot): number {
  const ids = new Set(
    module.lessons.flatMap((id) => catalog.lessonById.get(id)?.competencies ?? []),
  )
  if (ids.size === 0) return 0
  return (
    [...ids].filter((id) => snapshot.competencies.get(id)?.satisfied === true).length / ids.size
  )
}

interface Edge {
  readonly d: string
  readonly active: boolean
}

/** Linhas de pré-requisito entre os cartões, medidas depois de eles ocuparem seu lugar. */
function useEdges(map: StudyMap) {
  const ref = useRef<HTMLDivElement>(null)
  const [edges, setEdges] = useState<readonly Edge[]>([])
  useLayoutEffect(() => {
    const root = ref.current
    if (!root || typeof ResizeObserver === 'undefined') return
    const draw = () => {
      const box = root.getBoundingClientRect()
      const rect = (id: string) =>
        root.querySelector<HTMLElement>(`[data-node="${CSS.escape(id)}"]`)?.getBoundingClientRect()
      const next: Edge[] = []
      for (const module of catalog.modules) {
        const to = rect(module.id)
        if (!to || to.width === 0) continue
        for (const pre of module.prerequisites) {
          const from = rect(pre)
          if (!from || from.width === 0) continue
          const x1 = from.right - box.left
          const y1 = from.top + from.height / 2 - box.top
          const x2 = to.left - box.left
          const y2 = to.top + to.height / 2 - box.top
          const mid = (x1 + x2) / 2
          const status = map.modules.get(pre)?.status
          next.push({
            d:
              x2 > x1
                ? `M${x1} ${y1} C ${mid} ${y1}, ${mid} ${y2}, ${x2} ${y2}`
                : `M${from.left - box.left + from.width / 2} ${from.bottom - box.top} L ${to.left - box.left + to.width / 2} ${to.top - box.top}`,
            active: status === 'completed' || status === 'review',
          })
        }
      }
      setEdges(next)
    }
    draw()
    const observer = new ResizeObserver(draw)
    observer.observe(root)
    return () => observer.disconnect()
  }, [map])
  return { ref, edges }
}

/**
 * O Atlas: todos os módulos de todos os cursos num mapa, por nível, com as linhas do que
 * abre o quê. Na lente "Domínio", cada cartão mostra quanto do assunto você já domina.
 */
export function AtlasMap({
  map,
  snapshot,
  lens,
  here,
  highlight,
}: {
  readonly map: StudyMap
  readonly snapshot: ProgressSnapshot
  readonly lens: Lens
  readonly here: string | null
  readonly highlight: string | null
}) {
  const { ref, edges } = useEdges(map)
  return (
    <div className={styles.mapScroll}>
      <div className={styles.map} ref={ref} data-lens={lens}>
        <svg className={styles.edges} aria-hidden="true">
          {edges.map((edge, i) => (
            <path key={i} d={edge.d} data-active={edge.active} />
          ))}
        </svg>
        <div className={styles.levelHead} aria-hidden="true">
          <span />
          {LEVELS.map((level) => (
            <span key={level}>Nível {level}</span>
          ))}
        </div>
        {catalog.courses.map((course) => (
          <section
            key={course.id}
            className={styles.lane}
            aria-label={course.title}
            data-highlight={course.id === highlight}
          >
            <h3 className={styles.laneName}>{course.title}</h3>
            {LEVELS.map((level) => (
              <ul key={level} className={styles.cell} aria-label={`Nível ${level}`}>
                {course.modules
                  .filter((m) => m.level === level)
                  .map((module) => {
                    const status = map.modules.get(module.id)?.status ?? 'new'
                    const mastery = Math.round(moduleMastery(module, snapshot) * 100)
                    const detail =
                      lens === 'dominio'
                        ? `${mastery}% dominado`
                        : STUDY_STATUS[status].label.toLowerCase()
                    return (
                      <li key={module.id}>
                        <Link
                          to={paths.module(module.id)}
                          data-node={module.id}
                          className={`plain ${styles.node}`}
                          data-status={status}
                          data-here={module.id === here}
                          style={{ ['--mastery' as string]: `${mastery}%` }}
                        >
                          {module.id === here && (
                            <span className={styles.here}>você está aqui</span>
                          )}
                          {module.title}
                          <span className="visually-hidden">, {detail}</span>
                          {lens === 'dominio' && (
                            <span className={styles.masteryBar} aria-hidden="true" />
                          )}
                        </Link>
                      </li>
                    )
                  })}
              </ul>
            ))}
          </section>
        ))}
      </div>
    </div>
  )
}
