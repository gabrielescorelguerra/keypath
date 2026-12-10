import { EAR_MODE_LABEL, earQuestion, type EarMode } from './ear.ts'

/** Sequência fixa de "aleatórios". */
const seq = (...values: number[]) => {
  let i = 0
  return () => values[i++ % values.length] ?? 0
}

describe('tirar de ouvido', () => {
  it('nota: uma nota natural, resposta pela classe de nota', () => {
    const q = earQuestion('note', false, seq(0))
    expect(q.audio).toEqual([[60]])
    expect(q.steps).toEqual([{ kind: 'note', pitchClass: 0, label: 'C' }])
  })

  it('intervalo: diz a primeira nota e pede a segunda', () => {
    const q = earQuestion('interval', false, seq(0, 0.6)) // Dó + 5ª justa
    expect(q.given).toBe('Primeira nota: C.')
    expect(q.audio).toEqual([[60], [67]])
    expect(q.steps[0]).toMatchObject({ pitchClass: 7, label: 'G (5ª justa)' })
  })

  it('acorde: toca junto e pede o acorde', () => {
    const q = earQuestion('chord', false, seq(0.4, 0.9)) // Mi menor
    expect(q.together).toBe(true)
    expect(q.steps[0]).toMatchObject({ kind: 'chord', label: 'Em' })
  })

  it('melodia: 4 notas do tom, começando num grau do acorde', () => {
    const q = earQuestion('melody', false, seq(0.1, 0, 0.6, 0.6, 0.6))
    expect(q.steps).toHaveLength(4)
    expect(q.given).toMatch(/^Tom: C maior · primeira nota: C\.$/)
    expect(q.steps.map((s) => (s.kind === 'note' ? s.pitchClass : -1))).toEqual([0, 2, 4, 5])
  })

  it('progressão: I, dois acordes do campo e V', () => {
    const q = earQuestion('progression', false, seq(0, 0, 0.5))
    expect(q.steps.map((s) => s.label)).toEqual(['C (I)', 'F (IV)', 'Am (VIm)', 'G (V)'])
    expect(q.audio).toHaveLength(4)
  })

  it('todos os modos geram perguntas válidas, fáceis e difíceis', () => {
    for (const mode of Object.keys(EAR_MODE_LABEL) as EarMode[]) {
      for (let i = 0; i < 20; i++) {
        for (const hard of [false, true]) {
          const q = earQuestion(mode, hard)
          expect(q.steps.length).toBeGreaterThan(0)
          expect(q.audio.flat().every((m) => m >= 36 && m <= 96)).toBe(true)
        }
      }
    }
  })
})
