import { DEFAULT_SETTINGS, useSettings } from '@/data'
import { formatChord, formatPitchClass, identifyChord, spellChroma } from '@/domain/music'
import { useMidi } from '@/input'
import styles from './Music.module.css'

/** "Tocando agora": as notas pressionadas no teclado MIDI e o acorde que elas formam. */
export function MidiMonitor() {
  const naming = (useSettings() ?? DEFAULT_SETTINGS).noteNaming
  const { held, sustain } = useMidi()
  const sorted = [...held].sort((a, b) => a - b)
  const chord = identifyChord(sorted)
  return (
    <div className={styles.midiMonitor} role="status" aria-live="polite">
      <span className={styles.midiMonitorLabel}>Tocando agora</span>
      {sorted.length === 0 ? (
        <span className={styles.midiMonitorEmpty}>Toque algo no seu teclado…</span>
      ) : (
        <>
          <span className={styles.midiMonitorChord}>{chord ? formatChord(chord) : '—'}</span>
          <span className={styles.midiMonitorNotes}>
            {sorted.map((m) => formatPitchClass(spellChroma(m % 12), naming)).join(' · ')}
          </span>
        </>
      )}
      {sustain && <span className={styles.midiMonitorPedal}>pedal</span>}
    </div>
  )
}
