import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { catalog } from '@/content'
import { computeProgress, computeStudyMap, type UserFacts } from '@/domain/progress'
import { initialFacts } from './mock.ts'
import { ProtoContext } from './progress.ts'

/** Progresso em memória: concluir partes nos protótipos muda o estado na hora, sem tocar no banco. */
export function ProtoProvider({ children }: { readonly children: ReactNode }) {
  const [facts, setFacts] = useState<UserFacts>(initialFacts)
  const [today] = useState(() => new Date())

  const completeCheckpoint = useCallback((lessonId: string, checkpointId: string) => {
    setFacts((current) => {
      const now = new Date().toISOString()
      const existing = current.lessonProgress.find((p) => p.lessonId === lessonId)
      const updated = {
        lessonId,
        startedAt: existing?.startedAt ?? now,
        lastVisitedAt: now,
        checkpoints: { ...existing?.checkpoints, [checkpointId]: now },
      }
      return {
        ...current,
        lessonProgress: [...current.lessonProgress.filter((p) => p.lessonId !== lessonId), updated],
      }
    })
  }, [])

  const reset = useCallback(() => setFacts(initialFacts()), [])

  const value = useMemo(() => {
    const snapshot = computeProgress(catalog, facts)
    const studyMap = computeStudyMap(catalog, snapshot, facts, today)
    return { facts, snapshot, studyMap, completeCheckpoint, reset }
  }, [facts, today, completeCheckpoint, reset])

  return <ProtoContext.Provider value={value}>{children}</ProtoContext.Provider>
}
