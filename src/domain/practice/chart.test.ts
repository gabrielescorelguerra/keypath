import { chartChords, guessKey, parseChart, renderChart, transposeKey } from './chart.ts'

const SAMPLE = [
  'Intro: G  D/F#  Em  C',
  '',
  'G           D/F#',
  'Graça excelsa, quão doce o som',
  'Em7         C7M(9)',
  'que um dia me salvou',
  '[G]Fui per[D]dido, [Em]sem lugar',
].join('\n')

describe('cifras', () => {
  it('reconhece linhas de acordes, letra e acordes entre colchetes', () => {
    const lines = parseChart(SAMPLE)
    expect(lines.map((l) => l.chords)).toEqual([true, false, true, false, true, false, false])
    expect(chartChords(lines).map((c) => c.symbol)).toEqual([
      'G',
      'D/F#',
      'Em',
      'C',
      'G',
      'D/F#',
      'Em7',
      'Cmaj9',
      'G',
      'D',
      'Em',
    ])
  })

  it('"Intro:" seguido de acordes é linha de acordes; letra comum não', () => {
    const [intro] = parseChart('Intro: G D Em C')
    expect(intro?.chords).toBe(true)
    expect(renderChart(parseChart('Intro: G D Em C'), { key: 'G', semitones: 2 })[0]?.text).toBe(
      'Intro: A E F♯m D',
    )
    const [lyric] = parseChart('E agora o que fazer')
    expect(lyric?.chords).toBe(false)
  })

  it('transpõe mantendo o sufixo escrito e a coluna dos acordes', () => {
    const out = renderChart(parseChart(SAMPLE), { key: 'G', semitones: 2 })
    expect(out[2]?.text).toBe('A           E/G♯')
    expect(out[4]?.text).toBe('F♯m7         D7M(9)')
    expect(out[6]?.text).toBe('[A]Fui per[E]dido, [F♯m]sem lugar')
  })

  it('usa a grafia do tom de destino (bemóis em Fá)', () => {
    const out = renderChart(parseChart('C  G7  Am  E7'), { key: 'C', semitones: 5 })
    expect(out[0]?.text).toBe('F  C7  Dm  A7')
    const flat = renderChart(parseChart('G  D  Em'), { key: 'G', semitones: 3 })
    expect(flat[0]?.text).toBe('B♭  F  Gm')
  })

  it('mostra em graus', () => {
    const out = renderChart(parseChart('G  D/F#  Em7  C7M(9)  Cm'), { key: 'G', degrees: true })
    expect(out[0]?.text).toBe('I  V/VII  VIm7  IV7M(9)  IVm')
  })

  it('transpõe o tom e adivinha o tom pelos acordes', () => {
    expect(transposeKey('G', 2)).toBe('A')
    expect(transposeKey('Em', 1)).toBe('Fm')
    expect(transposeKey('C', 1)).toBe('Db')
    expect(guessKey(chartChords(parseChart(SAMPLE)))).toBe('G')
    expect(guessKey(chartChords(parseChart('Am  F  C  G  Am')))).toBe('Am')
  })
})
