import { catalog } from '@/content'
import type { Declaration, LessonProgress, UserFacts } from '@/domain/progress'

/**
 * Aluno de exemplo dos protótipos: algumas aulas concluídas, uma em andamento.
 * Fica só na memória — os protótipos nunca leem nem gravam os dados reais do app.
 */

const DAY = 24 * 60 * 60 * 1000
const ago = (days: number, hour = 19) => {
  const date = new Date(Date.now() - days * DAY)
  date.setHours(hour, 10, 0, 0)
  return date.toISOString()
}

const COMPLETED: readonly (readonly [string, number])[] = [
  ['teoria.intervalos-no-teclado-e-de-ouvido', 21],
  ['teoria.escala-maior-e-escalas-menores', 12],
  ['timbre.osciladores-filtro-adsr-e-lfo', 6],
]

/** A aula em andamento e quantas partes já foram feitas. */
export const CURRENT_LESSON = 'harmonia.revisao-campo-harmonico-maior'
const CURRENT_DONE = 2

function progressFor(lessonId: string, days: number, parts?: number): LessonProgress | null {
  const lesson = catalog.lessonById.get(lessonId)
  if (!lesson) return null
  const checkpoints = lesson.checkpoints.slice(0, parts ?? lesson.checkpoints.length)
  return {
    lessonId,
    startedAt: ago(days + 2),
    lastVisitedAt: ago(days),
    checkpoints: Object.fromEntries(checkpoints.map((c, i) => [c.id, ago(days + 1 - i * 0.2)])),
  }
}

export function initialFacts(): UserFacts {
  const lessonProgress = [
    ...COMPLETED.map(([id, days]) => progressFor(id, days)),
    progressFor(CURRENT_LESSON, 1, CURRENT_DONE),
  ].filter((p): p is LessonProgress => p !== null)
  // Competências das aulas concluídas: declaradas (o aluno já sabia ou comprovou).
  const declarations: Declaration[] = COMPLETED.flatMap(([id, days]) =>
    (catalog.lessonById.get(id)?.competencies ?? []).map((competencyId) => ({
      competencyId,
      declaredAt: ago(days),
    })),
  )
  return { attempts: [], declarations, lessonProgress }
}

/** Minutos tocados por dia nas últimas duas semanas (do mais antigo a hoje). */
export const PRACTICE_DAYS: readonly number[] = [0, 25, 0, 30, 15, 0, 40, 20, 0, 35, 0, 25, 30, 15]

/** Músicas do repertório de exemplo. */
export const REPERTOIRE: readonly {
  readonly title: string
  readonly artist: string
  readonly key: string
  readonly chords: string
  readonly status: 'aprendendo' | 'pronta' | 'polindo'
}[] = [
  {
    title: 'Hallelujah',
    artist: 'Leonard Cohen',
    key: 'C',
    chords: 'C Am C Am F G C G',
    status: 'pronta',
  },
  {
    title: 'Let It Be',
    artist: 'The Beatles',
    key: 'C',
    chords: 'C G Am F C G F C',
    status: 'polindo',
  },
  {
    title: 'Garota de Ipanema',
    artist: 'Tom Jobim',
    key: 'F',
    chords: 'Fmaj7 G7 Gm7 Gb7 Fmaj7',
    status: 'aprendendo',
  },
]

/** Sessão de prática da semana, para o diário. */
export const JOURNAL: readonly {
  readonly when: string
  readonly minutes: number
  readonly did: string
  readonly note: string
}[] = [
  {
    when: 'Ontem',
    minutes: 30,
    did: 'Tríades em 4 tons · Campo harmônico maior',
    note: 'As diminutas ainda demoram. Ré maior saiu limpo.',
  },
  {
    when: 'Domingo',
    minutes: 25,
    did: 'Hallelujah no ensaio · Desafio de acordes',
    note: '10 acordes em 41 s — 6 s mais rápido que sexta.',
  },
  {
    when: 'Sexta',
    minutes: 35,
    did: 'Escala menor harmônica · Tirar de ouvido',
    note: 'Errei terças menores e maiores de ouvido. Rever.',
  },
]
