import { chordPool, drawChords, scaleRoute, summarizeRounds } from './drills.ts'

describe('treino no teclado', () => {
  it('monta os conjuntos de acordes', () => {
    expect(chordPool('major-minor')).toHaveLength(24)
    expect(chordPool('triads')).toHaveLength(48)
    expect(chordPool('sevenths')).toHaveLength(48)
    expect(chordPool('field', 'G').map((c) => c.symbol)).toEqual([
      'G',
      'Am',
      'Bm',
      'C',
      'D',
      'Em',
      'F#dim',
      'Gmaj7',
      'Am7',
      'Bm7',
      'Cmaj7',
      'D7',
      'Em7',
      'F#m7b5',
    ])
  })

  it('sorteia sem repetir o mesmo acorde em seguida', () => {
    const pool = chordPool('major-minor')
    const drawn = drawChords(pool, 5, () => 0)
    expect(drawn).toHaveLength(5)
    for (let i = 1; i < drawn.length; i++) {
      expect(drawn[i]?.symbol).not.toBe(drawn[i - 1]?.symbol)
    }
  })

  it('a rota da escala sobe uma oitava e desce', () => {
    expect(scaleRoute('C', 'major')).toEqual([0, 2, 4, 5, 7, 9, 11, 0, 11, 9, 7, 5, 4, 2, 0])
    expect(scaleRoute('A', 'minor-pentatonic')).toEqual([9, 0, 2, 4, 7, 9, 7, 4, 2, 0, 9])
  })

  it('resume a rodada', () => {
    const summary = summarizeRounds([
      { symbol: 'C', ms: 1000, misses: 0 },
      { symbol: 'Am', ms: 3000, misses: 1 },
      { symbol: 'F', ms: 2000, misses: 0 },
    ])
    expect(summary).toEqual({ averageMs: 2000, firstTry: 2, slowest: ['Am', 'F', 'C'] })
  })
})
