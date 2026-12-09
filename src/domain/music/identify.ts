import { buildChord, CHORD_QUALITIES, type Chord } from './chords.ts'
import { chroma, spellChroma, type PitchClass } from './notes.ts'

/** Semitons de cada intervalo usado nas qualidades de acorde (as compostas viram simples). */
const SEMITONES: Readonly<Record<string, number>> = {
  '1P': 0,
  '2m': 1,
  '2M': 2,
  '3m': 3,
  '3M': 4,
  '4P': 5,
  '4A': 6,
  '5d': 6,
  '5P': 7,
  '5A': 8,
  '6m': 8,
  '6M': 9,
  '7d': 9,
  '7m': 10,
  '7M': 11,
  '8P': 0,
  '9m': 1,
  '9M': 2,
  '9A': 3,
  '11P': 5,
  '11A': 6,
  '13m': 8,
  '13M': 9,
}

const key = (values: Iterable<number>) => [...new Set(values)].sort((a, b) => a - b).join(',')

/** Qualidades indexadas pelo conjunto de semitons a partir da fundamental. */
const QUALITY_BY_SHAPE = new Map<string, string>()
for (const quality of CHORD_QUALITIES.values()) {
  const shape = key(quality.intervals.map((i) => SEMITONES[i] ?? -1))
  if (!QUALITY_BY_SHAPE.has(shape)) QUALITY_BY_SHAPE.set(shape, quality.id)
}

/** Classes de nota (0–11) de um conjunto de notas MIDI, sem repetição. */
export function pitchClassSet(midis: Iterable<number>): ReadonlySet<number> {
  return new Set([...midis].map((m) => ((m % 12) + 12) % 12))
}

/**
 * Reconhece o acorde formado por notas MIDI tocadas juntas, em qualquer inversão e
 * com notas dobradas. A nota mais grave é testada primeiro como fundamental; se ela
 * não for a fundamental, a cifra sai com baixo invertido (C/E). Devolve `null` para
 * menos de duas classes de nota ou conjuntos que não formam um acorde conhecido.
 */
export function identifyChord(midis: Iterable<number>): Chord | null {
  const sorted = [...midis].sort((a, b) => a - b)
  if (sorted.length === 0) return null
  const classes = pitchClassSet(sorted)
  if (classes.size < 2) return null
  const bass = (((sorted[0] ?? 0) % 12) + 12) % 12
  const candidates = [bass, ...[...classes].filter((c) => c !== bass)]
  for (const root of candidates) {
    const shape = key([...classes].map((c) => (c - root + 12) % 12))
    const quality = QUALITY_BY_SHAPE.get(shape)
    if (!quality) continue
    const rootName = spellChroma(root)
    const bassName: PitchClass | null = root === bass ? null : spellChroma(bass, rootName)
    return buildChord(rootName, quality as Chord['quality'], bassName)
  }
  return null
}

/**
 * As notas tocadas formam o acorde pedido? Compara classes de nota (qualquer
 * inversão, oitava ou dobramento). Com `requireBass`, a nota mais grave precisa ser
 * o baixo da cifra (a fundamental, ou a nota depois da barra).
 */
export function matchesChord(
  midis: Iterable<number>,
  chord: Chord,
  { requireBass = false }: { readonly requireBass?: boolean } = {},
): boolean {
  const sorted = [...midis].sort((a, b) => a - b)
  if (sorted.length === 0) return false
  const played = pitchClassSet(sorted)
  const wanted = new Set(chord.notes.map(chroma))
  if (chord.bass) wanted.add(chroma(chord.bass))
  if (played.size !== wanted.size || ![...wanted].every((c) => played.has(c))) return false
  if (!requireBass) return true
  const lowest = (((sorted[0] ?? 0) % 12) + 12) % 12
  return lowest === chroma(chord.bass ?? chord.root)
}
