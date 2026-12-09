import { parseChord } from './chords.ts'
import { identifyChord, matchesChord } from './identify.ts'

describe('identifyChord', () => {
  it('reconhece tríades e tétrades em posição fundamental', () => {
    expect(identifyChord([60, 64, 67])?.symbol).toBe('C')
    expect(identifyChord([57, 60, 64])?.symbol).toBe('Am')
    expect(identifyChord([55, 59, 62, 65])?.symbol).toBe('G7')
    expect(identifyChord([62, 65, 69, 72])?.symbol).toBe('Dm7')
    expect(identifyChord([63, 67, 70, 74])?.symbol).toBe('Ebmaj7')
  })

  it('reconhece inversões como baixo invertido e ignora dobramentos', () => {
    expect(identifyChord([52, 60, 67, 72])?.symbol).toBe('C/E')
    expect(identifyChord([43, 60, 64, 67])?.symbol).toBe('C/G')
    expect(identifyChord([48, 60, 64, 67, 72, 76])?.symbol).toBe('C')
  })

  it('usa o baixo para decidir entre acordes com as mesmas notas', () => {
    expect(identifyChord([48, 64, 67, 69])?.symbol).toBe('C6')
    expect(identifyChord([45, 60, 64, 67])?.symbol).toBe('Am7')
  })

  it('devolve null para nota sozinha ou conjunto sem nome', () => {
    expect(identifyChord([60])).toBeNull()
    expect(identifyChord([60, 72])).toBeNull()
    expect(identifyChord([60, 61, 62])).toBeNull()
  })
})

describe('matchesChord', () => {
  it('aceita qualquer inversão e dobramento', () => {
    const chord = parseChord('F')
    expect(matchesChord([53, 57, 60], chord)).toBe(true)
    expect(matchesChord([57, 60, 65, 69], chord)).toBe(true)
    expect(matchesChord([53, 57, 60, 62], chord)).toBe(false)
    expect(matchesChord([53, 57], chord)).toBe(false)
  })

  it('com requireBass, exige o baixo da cifra', () => {
    expect(matchesChord([52, 60, 67], parseChord('C/E'), { requireBass: true })).toBe(true)
    expect(matchesChord([48, 64, 67], parseChord('C/E'), { requireBass: true })).toBe(false)
  })
})
