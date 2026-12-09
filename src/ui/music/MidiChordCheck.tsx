import {
  chroma,
  formatPitchClass,
  matchesChord,
  spellChroma,
  type Chord,
  type NoteNaming,
} from '@/domain/music'
import { useMidi } from '@/input'
import styles from './Music.module.css'

/**
 * Com o teclado MIDI conectado, confere o acorde tocado contra o acorde do bloco
 * (qualquer inversão). Sem MIDI, não aparece.
 */
export function MidiChordCheck({
  chord,
  naming,
}: {
  readonly chord: Chord
  readonly naming: NoteNaming
}) {
  const { status, held } = useMidi()
  if (status !== 'ready') return null
  const played = new Set([...held].map((m) => m % 12))
  const wanted = new Set(chord.notes.map(chroma))
  if (chord.bass) wanted.add(chroma(chord.bass))
  const name = (c: number) => formatPitchClass(spellChroma(c, chord.root), naming)
  const missing = [...wanted].filter((c) => !played.has(c)).map(name)
  const extra = [...played].filter((c) => !wanted.has(c)).map(name)
  const ok = matchesChord(held, chord)

  return (
    <p className={styles.midiCheck} data-ok={ok} role="status" aria-live="polite">
      {held.size === 0
        ? 'Toque este acorde no seu teclado (em qualquer inversão).'
        : ok
          ? '✓ Isso! Acorde certo.'
          : [
              missing.length > 0 && `Falta: ${missing.join(', ')}.`,
              extra.length > 0 && `Sobra: ${extra.join(', ')}.`,
            ]
              .filter(Boolean)
              .join(' ')}
    </p>
  )
}
