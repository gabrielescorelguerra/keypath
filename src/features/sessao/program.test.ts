import { catalog } from '@/content'
import { computeProgress, NO_FACTS, recommend } from '@/domain/progress'
import { planSession } from './program.ts'

const snapshot = computeProgress(catalog, NO_FACTS)
const steps = recommend(catalog, snapshot)

describe('programa da sessão guiada', () => {
  it('cabe no tempo: 15 min sem aplicar, 30 com, 60 também com ouvir', () => {
    const kinds = (minutes: 15 | 30 | 60) =>
      planSession(minutes, catalog, snapshot, steps, []).map((m) => m.kind)
    expect(kinds(15)).toEqual(['aquecer', 'aprender', 'fechar'])
    expect(kinds(30)).toEqual(['aquecer', 'aprender', 'aplicar', 'fechar'])
    expect(kinds(60)).toEqual(['aquecer', 'aprender', 'aplicar', 'ouvir', 'fechar'])
    for (const minutes of [15, 30, 60] as const) {
      const total = planSession(minutes, catalog, snapshot, steps, []).reduce(
        (sum, m) => sum + m.minutes,
        0,
      )
      expect(total).toBeLessThanOrEqual(minutes)
    }
  })

  it('estuda a primeira parte ainda não feita da aula recomendada', () => {
    const learn = planSession(30, catalog, snapshot, steps, []).find((m) => m.kind === 'aprender')
    const lesson = catalog.lessonById.get('teoria.intervalos-no-teclado-e-de-ouvido')
    expect(learn).toMatchObject({
      lessonId: lesson?.id,
      checkpointId: lesson?.checkpoints[0]?.id,
    })
  })

  it('aplica o que a prática pede antes do exercício da aula', () => {
    const plan = planSession(30, catalog, snapshot, steps, [
      { kind: 'song', songId: 'oceanos', lastPracticedAt: null },
    ])
    expect(plan.find((m) => m.kind === 'aplicar')).toMatchObject({
      target: { kind: 'song', songId: 'oceanos' },
    })
  })

  it('sem nada para estudar, a sessão curta ainda aquece e fecha', () => {
    expect(planSession(15, catalog, snapshot, [], []).map((m) => m.kind)).toEqual([
      'aquecer',
      'fechar',
    ])
  })
})
