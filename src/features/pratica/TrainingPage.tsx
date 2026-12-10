import { useEffect, useReducer, useRef, useState } from 'react'
import { Link } from 'react-router'
import { useAudio } from '@/audio'
import { DEFAULT_SETTINGS, useSettings } from '@/data'
import {
  chroma,
  formatChord,
  formatPitchClass,
  matchesChord,
  noteToMidi,
  SCALE_TYPES,
  spellChroma,
  voiceChord,
  voiceScale,
  type Chord,
  type NoteNaming,
  type PitchClass,
  type ScaleType,
} from '@/domain/music'
import {
  CHORD_DRILL_LABEL,
  chordPool,
  drawChords,
  SCALE_DRILL_TYPES,
  scaleRoute,
  summarizeRounds,
  type ChordDrillKind,
} from '@/domain/practice'
import { midiInput, useMidi } from '@/input'
import { PageHeader } from '@/ui/Page'
import { paths } from '@/ui/paths'
import { useDocumentTitle } from '@/ui/useDocumentTitle'
import { Keyboard } from '@/ui/music/Keyboard'
import { MidiMonitor } from '@/ui/music/MidiMonitor'
import { EarDrill } from './EarDrill.tsx'
import { RecorderPanel } from './RecorderPanel.tsx'
import styles from './Treino.module.css'

const KEYS: readonly PitchClass[] = [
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
const ROUNDS = 10

function useNaming(): NoteNaming {
  return (useSettings() ?? DEFAULT_SETTINGS).noteNaming
}

const seconds = (ms: number) => `${(ms / 1000).toFixed(1).replace('.', ',')} s`

/** Ligar o teclado MIDI, ou explicar que dá para treinar clicando. */
function Connection() {
  const midi = useMidi()
  if (midi.status === 'ready') return <MidiMonitor />
  return (
    <div className={`panel ${styles.connect}`}>
      <p>
        {midi.status === 'unsupported'
          ? 'Este navegador não oferece MIDI (use Chrome ou Edge). Você ainda pode treinar clicando no teclado da tela.'
          : 'Ligue seu teclado por cabo para treinar tocando de verdade. Sem ele, dá para treinar clicando no teclado da tela.'}
      </p>
      {midi.status !== 'unsupported' && (
        <span className={styles.connectActions}>
          <button
            type="button"
            className="button primary sm"
            disabled={midi.status === 'requesting'}
            onClick={() => void midiInput.connect()}
          >
            Conectar teclado MIDI
          </button>
          <Link to={paths.settings} className="small">
            Ajuda para conectar
          </Link>
        </span>
      )}
    </div>
  )
}

interface Round {
  readonly symbol: string
  readonly ms: number
  readonly misses: number
}

/** Desafio de acordes: aparece uma cifra, você toca (MIDI) ou marca as teclas (tela). */
export function ChordDrill() {
  const naming = useNaming()
  const midi = useMidi()
  const { player } = useAudio()
  const live = midi.status === 'ready'
  const [kind, setKind] = useState<ChordDrillKind>('major-minor')
  const [key, setKey] = useState<PitchClass>('C')
  const [queue, setQueue] = useState<readonly Chord[]>([])
  const [index, setIndex] = useState(0)
  const [rounds, setRounds] = useState<readonly Round[]>([])
  const [selected, setSelected] = useState<ReadonlySet<number>>(new Set())
  const [misses, setMisses] = useState(0)
  const [feedback, setFeedback] = useState<string | null>(null)
  const [hint, setHint] = useState(false)
  const startedAt = useRef(0)
  const target = queue[index]
  const running = target !== undefined && rounds.length < queue.length
  const finished = queue.length > 0 && rounds.length === queue.length

  function start() {
    setQueue(drawChords(chordPool(kind, key), ROUNDS))
    setIndex(0)
    setRounds([])
    setSelected(new Set())
    setMisses(0)
    setFeedback(null)
    startedAt.current = performance.now()
  }

  function succeed(chord: Chord) {
    setRounds((done) => [
      ...done,
      { symbol: formatChord(chord), ms: performance.now() - startedAt.current, misses },
    ])
    setIndex((i) => i + 1)
    setSelected(new Set())
    setMisses(0)
    setFeedback(null)
    startedAt.current = performance.now()
  }

  // Com MIDI, acertar o acorde já conta.
  const hit = live && target !== undefined && running && matchesChord(midi.held, target)
  useEffect(() => {
    if (!hit || !target) return
    const timer = window.setTimeout(() => succeed(target), 250)
    return () => window.clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- só reage ao acerto
  }, [hit])

  function check() {
    if (!target) return
    if (matchesChord(selected, target)) {
      succeed(target)
      return
    }
    setMisses((m) => m + 1)
    const wanted = new Set([...target.notes, ...(target.bass ? [target.bass] : [])].map(chroma))
    const played = new Set([...selected].map((m) => m % 12))
    const name = (c: number) => formatPitchClass(spellChroma(c, target.root), naming)
    const missing = [...wanted].filter((c) => !played.has(c)).map(name)
    const extra = [...played].filter((c) => !wanted.has(c)).map(name)
    setFeedback(
      [
        missing.length && `Falta: ${missing.join(', ')}.`,
        extra.length && `Sobra: ${extra.join(', ')}.`,
      ]
        .filter(Boolean)
        .join(' ') || 'Ainda não.',
    )
  }

  const hintNotes = target && hint ? voiceChord(target, { octave: 4 }) : []
  const summary = finished ? summarizeRounds(rounds) : null

  return (
    <section className={`panel ${styles.drill}`} aria-labelledby="desafio-acordes">
      <h2 id="desafio-acordes" className={styles.drillTitle}>
        Desafio de acordes
      </h2>
      <p className="muted small">
        Aparece uma cifra; toque o acorde em qualquer inversão. São {ROUNDS} acordes por rodada, e o
        tempo de cada um é medido.
      </p>

      {!running && (
        <div className={styles.setup}>
          <label>
            <span>Acordes</span>
            <select
              className="select"
              value={kind}
              onChange={(event) => setKind(event.target.value as ChordDrillKind)}
            >
              {(Object.keys(CHORD_DRILL_LABEL) as ChordDrillKind[]).map((k) => (
                <option key={k} value={k}>
                  {CHORD_DRILL_LABEL[k]}
                </option>
              ))}
            </select>
          </label>
          {kind === 'field' && (
            <label>
              <span>Tom</span>
              <select
                className="select"
                value={key}
                onChange={(event) => setKey(event.target.value as PitchClass)}
              >
                {KEYS.map((k) => (
                  <option key={k} value={k}>
                    {formatPitchClass(k, naming)} maior
                  </option>
                ))}
              </select>
            </label>
          )}
          <button type="button" className="button primary" onClick={start}>
            {finished ? 'Nova rodada' : 'Começar'}
          </button>
        </div>
      )}

      {summary && !running && (
        <div className={styles.result} role="status">
          <strong>
            {summary.firstTry} de {rounds.length} de primeira · tempo médio{' '}
            {seconds(summary.averageMs)}
          </strong>
          <span className="small muted">
            Os que mais demoraram: {summary.slowest.join(', ')}. Treine esses antes da próxima
            rodada.
          </span>
        </div>
      )}

      {running && target && (
        <div className={styles.round}>
          <span className={styles.counter}>
            {index + 1} de {queue.length}
          </span>
          <span className={styles.target} aria-live="polite">
            {formatChord(target)}
          </span>
          <Keyboard
            notes={hintNotes}
            naming={naming}
            pressed={live ? undefined : selected}
            onPress={
              live
                ? undefined
                : (m) => {
                    setFeedback(null)
                    setSelected((current) => {
                      const next = new Set(current)
                      if (next.has(m)) next.delete(m)
                      else next.add(m)
                      return next
                    })
                  }
            }
          />
          {feedback && (
            <p className={styles.feedback} role="alert">
              {feedback}
            </p>
          )}
          <div className={styles.actions}>
            {!live && (
              <button
                type="button"
                className="button primary"
                disabled={selected.size === 0}
                onClick={check}
              >
                Conferir
              </button>
            )}
            <button
              type="button"
              className="button ghost sm"
              aria-pressed={hint}
              onClick={() => setHint((h) => !h)}
            >
              {hint ? 'Esconder dica' : 'Mostrar no teclado'}
            </button>
            <button
              type="button"
              className="button ghost sm"
              onClick={() => player.playChord(voiceChord(target, { octave: 4 }).map(noteToMidi))}
            >
              Ouvir
            </button>
            <button
              type="button"
              className="button ghost sm"
              onClick={() => {
                setMisses((m) => m + 1)
                succeed(target)
              }}
            >
              Pular
            </button>
          </div>
          {live ? (
            <p className="xsmall faint">Toque no seu teclado — ao acertar, o próximo aparece.</p>
          ) : (
            <p className="xsmall faint">Clique nas teclas para marcar o acorde e confira.</p>
          )}
        </div>
      )}
    </section>
  )
}

interface ScaleRun {
  readonly route: readonly number[]
  readonly position: number
  readonly errors: number
  readonly wrong: number | null
  readonly startedAt: number | null
  readonly elapsed: number | null
}

const EMPTY_RUN: ScaleRun = {
  route: [],
  position: 0,
  errors: 0,
  wrong: null,
  startedAt: null,
  elapsed: null,
}

type ScaleAction =
  | { readonly type: 'start'; readonly route: readonly number[] }
  | { readonly type: 'note'; readonly pitchClass: number; readonly now: number }

function scaleReducer(run: ScaleRun, action: ScaleAction): ScaleRun {
  if (action.type === 'start') return { ...EMPTY_RUN, route: action.route }
  if (run.position >= run.route.length) return run
  const startedAt = run.startedAt ?? action.now
  if (action.pitchClass !== run.route[run.position]) {
    return { ...run, startedAt, errors: run.errors + 1, wrong: action.pitchClass }
  }
  const position = run.position + 1
  return {
    ...run,
    startedAt,
    position,
    wrong: null,
    elapsed: position === run.route.length ? action.now - startedAt : null,
  }
}

/** Treino de escalas: subir e descer uma oitava, nota a nota. */
function ScaleDrill() {
  const naming = useNaming()
  const midi = useMidi()
  const live = midi.status === 'ready'
  const [root, setRoot] = useState<PitchClass>('C')
  const [type, setType] = useState<ScaleType>('major')
  const [hint, setHint] = useState(false)
  const [run, dispatch] = useReducer(scaleReducer, EMPTY_RUN)
  const { route, position, errors, wrong, elapsed } = run
  const running = route.length > 0 && position < route.length

  const play = (midiNote: number) =>
    dispatch({ type: 'note', pitchClass: midiNote % 12, now: performance.now() })
  const start = () => dispatch({ type: 'start', route: scaleRoute(root, type) })

  useEffect(
    () =>
      midiInput.onNote((event) => {
        if (event.on) dispatch({ type: 'note', pitchClass: event.midi % 12, now: event.time })
      }),
    [],
  )

  const notes = voiceScale(root, type, { octave: 4 })
  const done = route.length > 0 && position >= route.length
  const expected = running ? route[position] : undefined

  return (
    <section className={`panel ${styles.drill}`} aria-labelledby="treino-escalas">
      <h2 id="treino-escalas" className={styles.drillTitle}>
        Escalas nota a nota
      </h2>
      <p className="muted small">
        Suba uma oitava e desça de volta. O app confere cada nota (em qualquer oitava) e conta os
        erros.
      </p>

      <div className={styles.setup}>
        <label>
          <span>Tônica</span>
          <select
            className="select"
            value={root}
            disabled={running}
            onChange={(event) => setRoot(event.target.value as PitchClass)}
          >
            {KEYS.map((k) => (
              <option key={k} value={k}>
                {formatPitchClass(k, naming)}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Escala</span>
          <select
            className="select"
            value={type}
            disabled={running}
            onChange={(event) => setType(event.target.value as ScaleType)}
          >
            {SCALE_DRILL_TYPES.map((t) => (
              <option key={t} value={t}>
                {SCALE_TYPES[t].name}
              </option>
            ))}
          </select>
        </label>
        <button type="button" className="button primary" onClick={start}>
          {running ? 'Recomeçar' : 'Começar'}
        </button>
      </div>

      {route.length > 0 && (
        <div className={styles.round}>
          <ol className={styles.route} aria-label="Notas da escala">
            {route.map((c, i) => (
              <li key={i} data-state={i < position ? 'done' : i === position ? 'next' : 'todo'}>
                {i < position || hint ? formatPitchClass(spellChroma(c, root), naming) : '·'}
              </li>
            ))}
          </ol>
          <Keyboard notes={hint ? notes : []} naming={naming} onPress={live ? undefined : play} />
          {wrong !== null && expected !== undefined && (
            <p className={styles.feedback} role="alert">
              {formatPitchClass(spellChroma(wrong, root), naming)} não é a próxima nota.
            </p>
          )}
          {done && elapsed !== null && (
            <p className={styles.result} role="status">
              <strong>
                Escala completa em {seconds(elapsed)} · {errors} {errors === 1 ? 'erro' : 'erros'}
              </strong>
            </p>
          )}
          <div className={styles.actions}>
            <button
              type="button"
              className="button ghost sm"
              aria-pressed={hint}
              onClick={() => setHint((h) => !h)}
            >
              {hint ? 'Esconder as notas' : 'Mostrar as notas'}
            </button>
          </div>
          {!live && <p className="xsmall faint">Sem MIDI: clique nas teclas da tela, em ordem.</p>}
        </div>
      )}
    </section>
  )
}

export function TrainingPage() {
  useDocumentTitle('Treino no teclado')
  return (
    <>
      <PageHeader
        title="Treino no teclado"
        crumbs={[{ label: 'Estúdio', to: '/pratica' }]}
        subtitle="Tirar de ouvido, acordes e escalas conferidos na hora pelo app — tocando no teclado MIDI ou clicando na tela."
      />
      <div className={styles.page}>
        <Connection />
        <EarDrill />
        <ChordDrill />
        <ScaleDrill />
        <section className={`panel ${styles.drill}`} aria-labelledby="gravar-se">
          <h2 id="gravar-se" className={styles.drillTitle}>
            Gravar a si mesmo
          </h2>
          <p className="muted small">
            Grave o que você toca, ouça de volta com atenção (tempo, dinâmica, erros) e guarde na
            música do repertório.
          </p>
          <RecorderPanel />
        </section>
      </div>
    </>
  )
}
