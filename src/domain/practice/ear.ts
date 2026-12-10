import {
  chroma,
  noteToMidi,
  parseChord,
  progressionToChords,
  scaleNotes,
  spellChroma,
  voiceChord,
  voiceLead,
  type Chord,
  type PitchClass,
} from '@/domain/music'

/** Tirar de ouvido: o app toca, o aluno responde tocando. */
export type EarMode = 'note' | 'interval' | 'chord' | 'melody' | 'progression'

export const EAR_MODE_LABEL: Readonly<Record<EarMode, string>> = {
  note: 'Nota',
  interval: 'Intervalo',
  chord: 'Acorde',
  melody: 'Melodia curta',
  progression: 'Progressão',
}

export const EAR_MODE_HINT: Readonly<Record<EarMode, string>> = {
  note: 'O app toca uma nota; toque a mesma nota (em qualquer oitava).',
  interval: 'O app toca duas notas; a primeira é dita. Toque a segunda.',
  chord: 'O app toca um acorde e diz a fundamental. Toque o acorde que você ouviu.',
  melody: 'O app toca uma frase de 4 notas no tom indicado. Toque a frase, nota por nota.',
  progression: 'O app toca quatro acordes; o primeiro é o I. Toque os quatro, na ordem.',
}

/** Um passo da resposta: uma nota (classe de nota 0–11) ou um acorde. */
export type EarStep =
  | { readonly kind: 'note'; readonly pitchClass: number; readonly label: string }
  | { readonly kind: 'chord'; readonly chord: Chord; readonly label: string }

export interface EarQuestion {
  readonly mode: EarMode
  /** O que é dito antes de ouvir ("Tom: Sol maior · primeira nota: Sol"). */
  readonly given: string
  /** O que tocar: grupos de notas MIDI, um por tempo. */
  readonly audio: readonly (readonly number[])[]
  /** Tocar os grupos juntos (acorde) ou em sequência. */
  readonly together: boolean
  readonly steps: readonly EarStep[]
}

type Random = () => number

const pick = <T>(items: readonly T[], random: Random): T =>
  items[Math.floor(random() * items.length) % items.length] as T

const NATURALS = [60, 62, 64, 65, 67, 69, 71]
const ALL_NOTES = Array.from({ length: 12 }, (_, i) => 60 + i)
const KEYS: readonly PitchClass[] = ['C', 'G', 'D', 'F', 'A', 'E', 'Bb']

const INTERVALS: readonly { semitones: number; name: string }[] = [
  { semitones: 2, name: '2ª maior' },
  { semitones: 3, name: '3ª menor' },
  { semitones: 4, name: '3ª maior' },
  { semitones: 5, name: '4ª justa' },
  { semitones: 7, name: '5ª justa' },
  { semitones: 9, name: '6ª maior' },
  { semitones: 12, name: 'oitava' },
]
const MORE_INTERVALS: readonly { semitones: number; name: string }[] = [
  ...INTERVALS,
  { semitones: 1, name: '2ª menor' },
  { semitones: 6, name: 'trítono' },
  { semitones: 8, name: '6ª menor' },
  { semitones: 10, name: '7ª menor' },
  { semitones: 11, name: '7ª maior' },
]

const name = (midi: number, tonic: PitchClass = 'C') => spellChroma(midi % 12, tonic)

/**
 * Gera uma pergunta. `hard` amplia o material (todas as notas, todos os intervalos,
 * tétrades). `random` em [0, 1) — Math.random no app, sequência fixa nos testes.
 */
export function earQuestion(
  mode: EarMode,
  hard = false,
  random: Random = Math.random,
): EarQuestion {
  switch (mode) {
    case 'note': {
      const midi = pick(hard ? ALL_NOTES : NATURALS, random)
      return {
        mode,
        given: hard ? 'Qualquer nota da oitava.' : 'Só teclas brancas.',
        audio: [[midi]],
        together: false,
        steps: [{ kind: 'note', pitchClass: midi % 12, label: name(midi) }],
      }
    }
    case 'interval': {
      const from = pick([60, 62, 64, 65, 67], random)
      const interval = pick(hard ? MORE_INTERVALS : INTERVALS, random)
      const to = from + interval.semitones
      const tonic = name(from)
      return {
        mode,
        given: `Primeira nota: ${tonic}.`,
        audio: [[from], [to]],
        together: false,
        steps: [
          {
            kind: 'note',
            pitchClass: to % 12,
            label: `${spellChroma(to % 12, tonic)} (${interval.name})`,
          },
        ],
      }
    }
    case 'chord': {
      const root = pick(['C', 'D', 'E', 'F', 'G', 'A'] as const, random)
      const quality = pick(hard ? ['', 'm', 'dim', 'aug', 'maj7', '7', 'm7'] : ['', 'm'], random)
      const chord = parseChord(`${root}${quality}`)
      const midis = voiceChord(chord, { octave: 4 }).map(noteToMidi)
      return {
        mode,
        given: `Fundamental: ${root}.`,
        audio: [midis],
        together: true,
        steps: [{ kind: 'chord', chord, label: chord.symbol }],
      }
    }
    case 'melody': {
      const tonic = pick(KEYS.slice(0, hard ? KEYS.length : 4), random)
      const scale = scaleNotes(tonic, 'major')
      // Índices na escala (0 = tônica, 7 = tônica uma oitava acima), começando num grau do acorde.
      let degree = pick([0, 2, 4], random)
      const degrees = [degree]
      for (let i = 1; i < 4; i++) {
        const move = pick(hard ? [-3, -2, -1, 1, 2, 3] : [-2, -1, 1, 2], random)
        degree = Math.min(7, Math.max(0, degree + move))
        degrees.push(degree)
      }
      const base = noteToMidi(`${tonic}4`)
      const midis = degrees.map((d) => {
        const pc = scale[d % 7] ?? tonic
        let midi = base + ((chroma(pc) - chroma(tonic) + 12) % 12)
        if (d >= 7) midi += 12
        return midi
      })
      return {
        mode,
        given: `Tom: ${tonic} maior · primeira nota: ${spellChroma((midis[0] ?? 0) % 12, tonic)}.`,
        audio: midis.map((m) => [m]),
        together: false,
        steps: midis.map((m) => ({ kind: 'note', pitchClass: m % 12, label: name(m, tonic) })),
      }
    }
    case 'progression': {
      const tonic = pick(KEYS.slice(0, 4), random)
      const middle = hard ? ['IIm', 'IIIm', 'IV', 'V', 'VIm'] : ['IV', 'V', 'VIm']
      const second = pick(middle, random)
      const third = pick(
        middle.filter((d) => d !== second),
        random,
      )
      const chords = progressionToChords(tonic, `I ${second} ${third} V`)
      const audio = voiceLead(chords).map((notes) => notes.map(noteToMidi))
      return {
        mode,
        given: `Tom: ${tonic} maior · o primeiro acorde é o I (${tonic}).`,
        audio,
        together: false,
        steps: chords.map((chord, i) => ({
          kind: 'chord',
          chord,
          label: `${chord.symbol} (${['I', second, third, 'V'][i] ?? ''})`,
        })),
      }
    }
  }
}
