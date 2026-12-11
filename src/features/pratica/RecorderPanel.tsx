import { useEffect, useRef, useState } from 'react'
import { audioPlayer } from '@/audio'
import { addFileAttachment, useSongs } from '@/data'
import { encodeMidiFile, notesFromEvents, type RecordedNote } from '@/domain/practice'
import { midiInput, useMidi } from '@/input'
import { playNotes } from './playNotes.ts'
import styles from './Treino.module.css'

type RecordedEvent = Parameters<typeof notesFromEvents>[0][number]

const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`

function fileName(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `Gravação ${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}h${pad(date.getMinutes())}.mid`
}

/**
 * Gravar a si mesmo pelo teclado MIDI: grava as notas (com pedal), toca de volta,
 * salva como anexo MIDI da música e baixa o .mid. Com `songId`, salva direto
 * nessa música; sem ele, deixa escolher.
 */
export function RecorderPanel({
  songId,
  bpm,
}: {
  readonly songId?: string
  readonly bpm?: number | null
}) {
  const midi = useMidi()
  const songs = useSongs()
  const [recording, setRecording] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [notes, setNotes] = useState<readonly RecordedNote[] | null>(null)
  const [target, setTarget] = useState(songId ?? '')
  const [message, setMessage] = useState<string | null>(null)
  const events = useRef<RecordedEvent[]>([])
  const startedAt = useRef(0)
  const stopListening = useRef<() => void>(() => {})

  useEffect(() => () => stopListening.current(), [])

  useEffect(() => {
    if (!recording) return
    const id = window.setInterval(
      () => setElapsed((performance.now() - startedAt.current) / 1000),
      250,
    )
    return () => window.clearInterval(id)
  }, [recording])

  function start() {
    events.current = []
    setNotes(null)
    setMessage(null)
    setElapsed(0)
    startedAt.current = performance.now()
    const offNote = midiInput.onNote((e) =>
      events.current.push({
        type: 'note',
        midi: e.midi,
        velocity: e.velocity,
        on: e.on,
        time: e.time,
      }),
    )
    const offPedal = midiInput.onPedal((down) =>
      events.current.push({ type: 'pedal', down, time: performance.now() }),
    )
    stopListening.current = () => {
      offNote()
      offPedal()
    }
    setRecording(true)
  }

  function stop() {
    stopListening.current()
    stopListening.current = () => {}
    setRecording(false)
    setNotes(notesFromEvents(events.current, performance.now()))
  }

  async function save() {
    if (!notes || !target) return
    const bytes = encodeMidiFile(notes, bpm ?? 120)
    const name = fileName(new Date())
    await addFileAttachment(
      target,
      {
        name,
        type: 'audio/midi',
        size: bytes.byteLength,
        arrayBuffer: () => Promise.resolve(bytes.slice().buffer),
      },
      'midi',
    )
    setMessage(`Salva como “${name}” nos anexos da música.`)
  }

  function download() {
    if (!notes) return
    const blob = new Blob([encodeMidiFile(notes, bpm ?? 120)], { type: 'audio/midi' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = fileName(new Date())
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  if (midi.status !== 'ready') {
    return (
      <p className="muted small">
        Para gravar, conecte o teclado MIDI (Configurações → Teclado MIDI). A gravação guarda as
        notas que você toca — dá para ouvir de volta, salvar na música e baixar o arquivo .mid.
      </p>
    )
  }

  const duration = notes?.length ? Math.max(...notes.map((n) => n.start + n.duration)) : 0

  return (
    <div className={styles.recorder}>
      <div className={styles.actions}>
        {recording ? (
          <button type="button" className="button primary" onClick={stop}>
            ■ Parar ({clock(elapsed)})
          </button>
        ) : (
          <button type="button" className="button" onClick={start}>
            <span className={styles.recDot} aria-hidden="true" /> Gravar
          </button>
        )}
      </div>
      {recording && (
        <p className="small" role="status">
          Gravando… toque à vontade; a gravação começa na primeira nota.
        </p>
      )}
      {notes && !recording && (
        <div className="stack">
          <p className="small" role="status">
            {notes.length === 0
              ? 'Nenhuma nota gravada.'
              : `${notes.length} notas · ${clock(duration)}`}
          </p>
          {notes.length > 0 && (
            <div className={styles.actions}>
              <button type="button" className="button sm" onClick={() => playNotes(notes)}>
                ▶ Ouvir
              </button>
              <button type="button" className="button ghost sm" onClick={() => audioPlayer.stop()}>
                Parar
              </button>
              {!songId && (
                <label className="visually-hidden" htmlFor="gravacao-musica">
                  Música
                </label>
              )}
              {!songId && (
                <select
                  id="gravacao-musica"
                  className="select"
                  value={target}
                  onChange={(event) => setTarget(event.target.value)}
                >
                  <option value="">Salvar em qual música?</option>
                  {songs?.map((song) => (
                    <option key={song.id} value={song.id}>
                      {song.title}
                    </option>
                  ))}
                </select>
              )}
              <button
                type="button"
                className="button sm"
                disabled={!target}
                onClick={() => void save()}
              >
                Salvar na música
              </button>
              <button type="button" className="button ghost sm" onClick={download}>
                Baixar .mid
              </button>
              <button type="button" className="button ghost sm" onClick={() => setNotes(null)}>
                Descartar
              </button>
            </div>
          )}
          {message && <p className="small muted">{message}</p>}
        </div>
      )}
    </div>
  )
}
