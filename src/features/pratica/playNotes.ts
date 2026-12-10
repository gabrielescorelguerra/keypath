import { audioPlayer } from '@/audio'
import type { RecordedNote } from '@/domain/practice'

/** Toca notas gravadas (ou lidas de um .mid) pelo som do app. */
export function playNotes(notes: readonly RecordedNote[]) {
  audioPlayer.stop()
  audioPlayer.playEvents(notes.map((n) => ({ midis: [n.midi], at: n.start, seconds: n.duration })))
}
