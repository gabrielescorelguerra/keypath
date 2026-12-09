import {
  chroma,
  harmonicField,
  parseChord,
  scaleNotes,
  type Chord,
  type PitchClass,
  type ScaleType,
} from '@/domain/music'

/** Conjuntos de acordes do desafio. */
export type ChordDrillKind = 'major-minor' | 'triads' | 'sevenths' | 'field'

export const CHORD_DRILL_LABEL: Readonly<Record<ChordDrillKind, string>> = {
  'major-minor': 'Tríades maiores e menores',
  triads: 'Os quatro tipos de tríade',
  sevenths: 'Tétrades (7M, 7, m7, m7(♭5))',
  field: 'Campo harmônico de um tom',
}

const ROOTS: readonly PitchClass[] = [
  'C',
  'Db',
  'D',
  'Eb',
  'E',
  'F',
  'F#',
  'G',
  'Ab',
  'A',
  'Bb',
  'B',
]
const MINOR_ROOTS: readonly PitchClass[] = [
  'C',
  'C#',
  'D',
  'Eb',
  'E',
  'F',
  'F#',
  'G',
  'G#',
  'A',
  'Bb',
  'B',
]

/** Acordes possíveis para um tipo de desafio (`key` é usado em "field"). */
export function chordPool(kind: ChordDrillKind, key: PitchClass = 'C'): readonly Chord[] {
  const symbols: string[] = []
  switch (kind) {
    case 'major-minor':
      symbols.push(...ROOTS, ...MINOR_ROOTS.map((r) => `${r}m`))
      break
    case 'triads':
      symbols.push(
        ...ROOTS,
        ...MINOR_ROOTS.map((r) => `${r}m`),
        ...MINOR_ROOTS.map((r) => `${r}dim`),
        ...ROOTS.map((r) => `${r}aug`),
      )
      break
    case 'sevenths':
      for (const r of ROOTS) symbols.push(`${r}maj7`, `${r}7`)
      for (const r of MINOR_ROOTS) symbols.push(`${r}m7`, `${r}m7b5`)
      break
    case 'field':
      return [
        ...harmonicField(key, 'major', 'triads').map((c) => c.chord),
        ...harmonicField(key, 'major', 'sevenths').map((c) => c.chord),
      ]
  }
  return symbols.map((s) => parseChord(s))
}

/**
 * Sorteia `count` acordes do conjunto, sem repetir o mesmo acorde em seguida.
 * `random` devolve um número em [0, 1) (Math.random; nos testes, uma sequência fixa).
 */
export function drawChords(
  pool: readonly Chord[],
  count: number,
  random: () => number = Math.random,
): readonly Chord[] {
  const result: Chord[] = []
  for (let i = 0; i < count && pool.length > 0; i++) {
    let pick = pool[Math.floor(random() * pool.length)] ?? pool[0]
    if (pool.length > 1 && pick?.symbol === result.at(-1)?.symbol) {
      pick = pool[(pool.indexOf(pick as Chord) + 1) % pool.length]
    }
    if (pick) result.push(pick)
  }
  return result
}

/** Escalas oferecidas no treino de escalas. */
export const SCALE_DRILL_TYPES: readonly ScaleType[] = [
  'major',
  'natural-minor',
  'harmonic-minor',
  'melodic-minor',
  'major-pentatonic',
  'minor-pentatonic',
  'blues',
  'dorian',
  'mixolydian',
]

/** As notas da escala subindo uma oitava e descendo de volta (classes de nota, 0–11). */
export function scaleRoute(root: PitchClass, type: ScaleType): readonly number[] {
  const up = [...scaleNotes(root, type).map(chroma), chroma(root)]
  return [...up, ...up.slice(0, -1).reverse()]
}

/** Resumo de uma rodada do desafio: tempo médio e os acordes mais demorados. */
export function summarizeRounds(
  rounds: readonly { readonly symbol: string; readonly ms: number; readonly misses: number }[],
): {
  readonly averageMs: number
  readonly firstTry: number
  readonly slowest: readonly string[]
} {
  const total = rounds.reduce((sum, r) => sum + r.ms, 0)
  return {
    averageMs: rounds.length ? total / rounds.length : 0,
    firstTry: rounds.filter((r) => r.misses === 0).length,
    slowest: [...rounds]
      .sort((a, b) => b.ms - a.ms)
      .slice(0, 3)
      .map((r) => r.symbol),
  }
}
