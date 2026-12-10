import {
  chordToDegree,
  chroma,
  formatDegree,
  harmonicField,
  MAJOR_KEYS,
  MINOR_KEYS,
  parseKey,
  prettyAccidentals,
  spellChroma,
  tryParseChord,
  type Chord,
  type PitchClass,
} from '@/domain/music'

/**
 * Cifras do repertório (texto colado pelo usuário): reconhece as linhas de acordes
 * (acordes acima da letra) e acordes entre colchetes no meio da letra ("[G]Graça"),
 * transpõe mantendo o sufixo como foi escrito e converte em graus.
 */

/** Um pedaço de linha: texto comum ou um acorde (com a coluna onde começa). */
export type ChartToken =
  | { readonly kind: 'text'; readonly text: string }
  | {
      readonly kind: 'chord'
      readonly text: string
      readonly chord: Chord
      readonly column: number
    }

export interface ChartLine {
  /** Linha só de acordes (fica acima da letra); `false` para letra, título ou vazia. */
  readonly chords: boolean
  readonly tokens: readonly ChartToken[]
}

const ROOT_RE = /^([A-G](?:#|b|♯|♭)?)(.*)$/
/** Marcas que podem aparecer numa linha de acordes sem ser acorde. */
const NEUTRAL_RE = /^(\||\|\||:\||\|:|-+|\/|%|\(?\d+x\)?|x\d+|\(|\)|N\.?C\.?)$/i

function asChord(word: string): Chord | null {
  return ROOT_RE.test(word) ? tryParseChord(word) : null
}

/** Lê uma linha: se todas as palavras forem acordes (ou marcas), é linha de acordes. */
export function parseChartLine(line: string): ChartLine {
  const words = [...line.matchAll(/\S+/g)]
  const chordWords = words.map((m) => ({ text: m[0], column: m.index, chord: asChord(m[0]) }))
  // Um rótulo no começo ("Intro:", "Refrão:", "Final:") não impede a linha de ser de acordes.
  const isLabel = (w: { text: string }, i: number) => i === 0 && /^\S+:$/.test(w.text)
  const isChordLine =
    words.length > 0 &&
    chordWords.some((w) => w.chord) &&
    chordWords.every((w, i) => w.chord || NEUTRAL_RE.test(w.text) || isLabel(w, i))
  if (isChordLine) {
    const tokens: ChartToken[] = []
    let cursor = 0
    for (const word of chordWords) {
      if (word.column > cursor) tokens.push({ kind: 'text', text: line.slice(cursor, word.column) })
      tokens.push(
        word.chord
          ? { kind: 'chord', text: word.text, chord: word.chord, column: word.column }
          : { kind: 'text', text: word.text },
      )
      cursor = word.column + word.text.length
    }
    if (cursor < line.length) tokens.push({ kind: 'text', text: line.slice(cursor) })
    return { chords: true, tokens }
  }
  // Letra com acordes entre colchetes: "[G]Graça [D/F#]excelsa".
  const tokens: ChartToken[] = []
  let cursor = 0
  for (const match of line.matchAll(/\[([^\]\s]+)\]/g)) {
    const chord = tryParseChord(match[1] ?? '')
    if (!chord) continue
    if (match.index > cursor) tokens.push({ kind: 'text', text: line.slice(cursor, match.index) })
    tokens.push({ kind: 'chord', text: match[1] ?? '', chord, column: match.index })
    cursor = match.index + match[0].length
  }
  if (cursor < line.length) tokens.push({ kind: 'text', text: line.slice(cursor) })
  return { chords: false, tokens }
}

export function parseChart(text: string): readonly ChartLine[] {
  return text.replace(/\r\n?/g, '\n').split('\n').map(parseChartLine)
}

/** Todos os acordes da cifra, em ordem. */
export function chartChords(lines: readonly ChartLine[]): readonly Chord[] {
  return lines.flatMap((line) =>
    line.tokens.flatMap((token) => (token.kind === 'chord' ? [token.chord] : [])),
  )
}

/** Transpõe uma cifra escrita, mantendo o sufixo original ("Am7(b5)" → "Bm7(b5)"). */
export function transposeChordText(text: string, semitones: number, tonic: PitchClass): string {
  const [main = '', bass] = splitBass(text)
  const match = ROOT_RE.exec(main)
  if (!match) return text
  const move = (root: string) => {
    const chord = tryParseChord(root)
    if (!chord) return root
    return spellChroma((chroma(chord.root) + semitones + 120) % 12, tonic)
  }
  const root = move(match[1] ?? '')
  return `${root}${match[2] ?? ''}${bass ? `/${move(bass)}` : ''}`
}

/** Separa o baixo ("C/E" → ["C", "E"]), sem confundir com "6/9". */
function splitBass(text: string): readonly [string, string | undefined] {
  const slash = text.lastIndexOf('/')
  if (slash === -1) return [text, undefined]
  const bass = text.slice(slash + 1)
  return ROOT_RE.test(bass) && /^[A-G](#|b|♯|♭)?$/.test(bass)
    ? [text.slice(0, slash), bass]
    : [text, undefined]
}

/** O tom de destino a partir do original e dos semitons (mantém maior/menor). */
export function transposeKey(key: string, semitones: number): string {
  const parsed = parseKey(key)
  const pool = parsed.mode === 'minor' ? MINOR_KEYS : MAJOR_KEYS
  const target = (chroma(parsed.tonic) + semitones + 120) % 12
  const tonic = pool.find((k) => chroma(k as PitchClass) === target) ?? spellChroma(target)
  return parsed.mode === 'minor' ? `${tonic}m` : tonic
}

/**
 * Reescreve a cifra num novo modo: transposta (`semitones`) ou em graus (`degrees`,
 * em relação ao tom). Nas linhas de acordes, cada acorde fica na mesma coluna
 * (ou logo depois do anterior, se o novo nome for mais comprido), para continuar
 * acima da mesma sílaba.
 */
export function renderChart(
  lines: readonly ChartLine[],
  options: { readonly key: string; readonly semitones?: number; readonly degrees?: boolean },
): readonly { readonly chords: boolean; readonly text: string }[] {
  const { key, semitones = 0, degrees = false } = options
  const targetKey = transposeKey(key, semitones)
  const tonic = parseKey(targetKey).tonic
  const sourceTonic = parseKey(key).tonic
  const rename = (token: Extract<ChartToken, { kind: 'chord' }>) =>
    degrees
      ? formatDegree(chordToDegree(sourceTonic, token.chord))
      : prettyAccidentals(transposeChordText(token.text, semitones, tonic))

  return lines.map((line) => {
    if (line.chords) {
      let out = ''
      // Nomes que crescem empurram os seguintes; os que encolhem não puxam (a coluna
      // original continua acima da mesma sílaba).
      let shift = 0
      for (const token of line.tokens) {
        if (token.kind === 'text') {
          if (token.text.trim()) out += (out && !out.endsWith(' ') ? ' ' : '') + token.text
          continue
        }
        const name = rename(token)
        const column = Math.max(token.column + shift, out.length + (out ? 1 : 0))
        out = out.padEnd(column) + name
        shift += Math.max(0, name.length - token.text.length)
      }
      return { chords: true, text: out }
    }
    const text = line.tokens
      .map((token) => (token.kind === 'chord' ? `[${rename(token)}]` : token.text))
      .join('')
    return { chords: false, text }
  })
}

/**
 * Adivinha o tom pelos acordes: o tom cujo campo harmônico contém mais acordes da
 * cifra; no empate, o que tem o primeiro (ou o último) acorde como tônica.
 */
export function guessKey(chords: readonly Chord[]): string | null {
  if (chords.length === 0) return null
  const first = chords[0]
  const last = chords.at(-1)
  let best: { key: string; score: number } | null = null
  const candidates = [
    ...MAJOR_KEYS.map((k) => ({ key: k, tonic: k as PitchClass, minor: false })),
    ...MINOR_KEYS.map((k) => ({ key: `${k}m`, tonic: k as PitchClass, minor: true })),
  ]
  for (const candidate of candidates) {
    const field = [
      ...harmonicField(candidate.tonic, candidate.minor ? 'natural-minor' : 'major', 'triads'),
      ...harmonicField(candidate.tonic, candidate.minor ? 'natural-minor' : 'major', 'sevenths'),
    ]
    const roots = new Map(field.map((f) => [chroma(f.chord.root), f.chord]))
    let score = 0
    for (const chord of chords) {
      const fieldChord = roots.get(chroma(chord.root))
      if (!fieldChord) continue
      const minorish = (q: string) => q.startsWith('m') && !q.startsWith('maj')
      score += minorish(fieldChord.quality) === minorish(chord.quality) ? 1 : 0.25
    }
    const isTonic = (c: Chord | undefined) =>
      c !== undefined &&
      chroma(c.root) === chroma(candidate.tonic) &&
      (c.quality.startsWith('m') && !c.quality.startsWith('maj')) === candidate.minor
    if (isTonic(first)) score += 1.5
    if (isTonic(last)) score += 1
    if (!best || score > best.score) best = { key: candidate.key, score }
  }
  return best?.key ?? null
}
