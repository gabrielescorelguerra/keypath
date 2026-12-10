import { createContext, useContext } from 'react'
import { catalog } from '@/content'
import type { Lesson } from '@/domain/catalog'
import type { ProgressSnapshot, StudyMap, UserFacts } from '@/domain/progress'

export interface ProtoProgress {
  readonly facts: UserFacts
  readonly snapshot: ProgressSnapshot
  readonly studyMap: StudyMap
  readonly completeCheckpoint: (lessonId: string, checkpointId: string) => void
  readonly reset: () => void
}

export const ProtoContext = createContext<ProtoProgress | null>(null)

export function useProto(): ProtoProgress {
  const value = useContext(ProtoContext)
  if (!value) throw new Error('useProto fora do ProtoProvider')
  return value
}

export interface LessonParts {
  readonly lesson: Lesson
  readonly done: readonly boolean[]
  /** Primeira parte pendente (ou a última, se todas feitas). */
  readonly current: number
  readonly completed: boolean
}

export function lessonParts(snapshot: ProgressSnapshot, lessonId: string): LessonParts | null {
  const lesson = catalog.lessonById.get(lessonId)
  if (!lesson) return null
  const doneIds = new Set(snapshot.lessons.get(lessonId)?.completedCheckpoints ?? [])
  const done = lesson.checkpoints.map((c) => doneIds.has(c.id))
  const pending = done.indexOf(false)
  return {
    lesson,
    done,
    current: pending === -1 ? done.length - 1 : pending,
    completed: pending === -1,
  }
}

/** "Harmonia e técnica · Tríades e campo harmônico maior" */
export function whereIs(lessonId: string): string {
  const module = catalog.moduleByLesson.get(lessonId)
  if (!module) return ''
  const course = catalog.courseById.get(module.course)
  return `${course ? `${course.title} · ` : ''}${module.title}`
}

export const STAGE_NAME: Readonly<Record<string, string>> = {
  fundamentos: 'Entender',
  visualizacao: 'Ver',
  aplicacao: 'Aplicar',
  pratica: 'Tocar',
  revisao: 'Revisar',
}
