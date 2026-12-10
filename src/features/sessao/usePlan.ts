import { useMemo } from 'react'
import { useProgress } from '@/app/progress'
import { catalog } from '@/content'
import { usePastSessions, useSongs } from '@/data'
import { practiceSuggestions, type Song } from '@/domain/practice'
import { recommend } from '@/domain/progress'
import { MOVEMENT_TITLE, planSession, type Duration, type Movement } from './program.ts'

/** O programa da sessão para a duração escolhida; `undefined` enquanto os dados carregam. */
export function usePlan(minutes: Duration): readonly Movement[] | undefined {
  const progress = useProgress()
  const songs = useSongs()
  const sessions = usePastSessions()
  return useMemo(() => {
    if (!progress || !songs || !sessions) return undefined
    const steps = recommend(catalog, progress.snapshot)
    const suggestions = practiceSuggestions(
      catalog,
      progress.snapshot,
      progress.facts,
      songs,
      sessions,
    )
    return planSession(minutes, catalog, progress.snapshot, steps, suggestions)
  }, [minutes, progress, songs, sessions])
}

/** Título e linha de detalhe de um movimento, para o programa e a barra da sessão. */
export function describeMovement(
  movement: Movement,
  songs: readonly Song[] | undefined,
): { readonly title: string; readonly detail: string } {
  const title = MOVEMENT_TITLE[movement.kind]
  switch (movement.kind) {
    case 'aquecer':
      return { title, detail: 'Desafio de acordes no teclado' }
    case 'aprender': {
      const lesson = catalog.lessonById.get(movement.lessonId)
      const part = lesson?.checkpoints.find((c) => c.id === movement.checkpointId)
      return {
        title,
        detail: part ? `${lesson?.title ?? ''}: ${part.title}` : `Rever ${lesson?.title ?? ''}`,
      }
    }
    case 'aplicar': {
      const { target } = movement
      if (target.kind === 'song') {
        const song = songs?.find((s) => s.id === target.songId)
        return { title, detail: `Tocar ${song?.title ?? 'uma música do repertório'}` }
      }
      return { title, detail: catalog.exerciseById.get(target.exerciseId)?.title ?? '' }
    }
    case 'ouvir':
      return { title, detail: 'Tirar de ouvido: intervalos e acordes' }
    case 'fechar':
      return { title, detail: 'Uma linha sobre como foi' }
  }
}
