import type { CatalogIndex } from '@/domain/catalog'
import type { PracticeSuggestion } from '@/domain/practice'
import type { ProgressSnapshot, Recommendation } from '@/domain/progress'

export const DURATIONS = [15, 30, 60] as const
export type Duration = (typeof DURATIONS)[number]

export const ROMAN = ['I', 'II', 'III', 'IV', 'V'] as const

/** O que fazer no movimento "Aplicar": um exercício ou uma música do repertório. */
export type ApplyTarget =
  | { readonly kind: 'exercise'; readonly exerciseId: string; readonly competencyId: string }
  | { readonly kind: 'song'; readonly songId: string }

export type Movement =
  | { readonly kind: 'aquecer'; readonly minutes: number }
  | {
      readonly kind: 'aprender'
      readonly minutes: number
      readonly lessonId: string
      /** Parte da aula a estudar; `null` se a aula já está toda feita (revisão). */
      readonly checkpointId: string | null
    }
  | { readonly kind: 'aplicar'; readonly minutes: number; readonly target: ApplyTarget }
  | { readonly kind: 'ouvir'; readonly minutes: number }
  | { readonly kind: 'fechar'; readonly minutes: number }

export type MovementKind = Movement['kind']

export const MOVEMENT_TITLE: Record<MovementKind, string> = {
  aquecer: 'Aquecer',
  aprender: 'Aprender',
  aplicar: 'Aplicar',
  ouvir: 'Ouvir',
  fechar: 'Fechar',
}

/** Minutos de cada movimento, por duração da sessão. */
const MINUTES: Record<Duration, Record<MovementKind, number>> = {
  15: { aquecer: 3, aprender: 10, aplicar: 10, ouvir: 0, fechar: 2 },
  30: { aquecer: 5, aprender: 15, aplicar: 8, ouvir: 0, fechar: 2 },
  60: { aquecer: 8, aprender: 25, aplicar: 15, ouvir: 10, fechar: 2 },
}

/** A aula (e a parte dela) que a sessão vai estudar: a primeira recomendação de aula. */
function learnTarget(
  catalog: CatalogIndex,
  snapshot: ProgressSnapshot,
  steps: readonly Recommendation[],
): { lessonId: string; checkpointId: string | null } | null {
  for (const step of steps) {
    if (step.kind === 'demonstrate') continue
    const lesson = catalog.lessonById.get(step.lessonId)
    if (!lesson) continue
    const done = new Set(snapshot.lessons.get(lesson.id)?.completedCheckpoints ?? [])
    const next = lesson.checkpoints.find((c) => !done.has(c.id))
    return { lessonId: lesson.id, checkpointId: next?.id ?? null }
  }
  return null
}

/** Primeiro exercício de domínio de uma competência. */
function masteryExercise(catalog: CatalogIndex, competencyId: string): ApplyTarget | null {
  const exerciseId = catalog.competencyById.get(competencyId)?.mastery[0]?.exercise
  return exerciseId && catalog.exerciseById.has(exerciseId)
    ? { kind: 'exercise', exerciseId, competencyId }
    : null
}

/**
 * O que aplicar: o que a prática já pede (critério começado, música parada) e, se não houver,
 * o exercício de domínio do assunto da aula — para o que se aprendeu virar mão.
 */
function applyTarget(
  catalog: CatalogIndex,
  steps: readonly Recommendation[],
  suggestions: readonly PracticeSuggestion[],
  lessonId: string | null,
): ApplyTarget | null {
  const first = suggestions[0]
  if (first?.kind === 'criterion') {
    return { kind: 'exercise', exerciseId: first.exerciseId, competencyId: first.competencyId }
  }
  if (first?.kind === 'song') return { kind: 'song', songId: first.songId }
  const lesson = lessonId ? catalog.lessonById.get(lessonId) : undefined
  for (const competencyId of lesson?.competencies ?? []) {
    const target = masteryExercise(catalog, competencyId)
    if (target) return target
  }
  for (const step of steps) {
    const competencyId = step.kind === 'continue-lesson' ? null : step.competencyId
    const target = competencyId ? masteryExercise(catalog, competencyId) : null
    if (target) return target
  }
  return null
}

/**
 * O programa de uma sessão guiada: cabe no tempo escolhido e parte do que você está
 * estudando. Aquecer e fechar sempre; aprender e aplicar quando há o que estudar;
 * ouvir só na sessão longa.
 */
export function planSession(
  minutes: Duration,
  catalog: CatalogIndex,
  snapshot: ProgressSnapshot,
  steps: readonly Recommendation[],
  suggestions: readonly PracticeSuggestion[],
): readonly Movement[] {
  const time = MINUTES[minutes]
  const learn = learnTarget(catalog, snapshot, steps)
  const apply = applyTarget(catalog, steps, suggestions, learn?.lessonId ?? null)
  const plan: Movement[] = [{ kind: 'aquecer', minutes: time.aquecer }]
  if (learn) plan.push({ kind: 'aprender', minutes: time.aprender, ...learn })
  // Na sessão curta, aplicar só entra se não houver o que aprender.
  if (apply && (minutes !== 15 || !learn)) {
    plan.push({ kind: 'aplicar', minutes: time.aplicar, target: apply })
  }
  if (time.ouvir > 0) plan.push({ kind: 'ouvir', minutes: time.ouvir })
  plan.push({ kind: 'fechar', minutes: time.fechar })
  return plan
}

export function isDuration(value: number): value is Duration {
  return (DURATIONS as readonly number[]).includes(value)
}
