import { useEffect, useState, type ReactNode } from 'react'
import { audioPlayer } from '@/audio'
import { catalog } from '@/content'
import type { Exercise, Lesson, MarkdownRoot, QuizExercise } from '@/domain/catalog'
import { formatChord, matchesChord } from '@/domain/music'
import { chordPool, drawChords } from '@/domain/practice'
import { Icon } from '@/ui/Icon'
import { Markdown } from '@/ui/markdown/Markdown'
import { Keyboard } from '@/ui/music/Keyboard'
import { ListenButton } from '@/ui/music/ListenButton'
import { ConceptMark } from '@/features/biblioteca/QuickConsult'
import styles from './shared.module.css'

/* ------------------------------------------------------------------ */
/* Conteúdo da aula                                                    */
/* ------------------------------------------------------------------ */

/**
 * O texto de uma parte da aula. Os verbetes citados viram um "marcador" que abre a
 * consulta ao lado (em vez de despejar o verbete inteiro no meio da aula).
 */
export function PartBody({
  lesson,
  index,
  onConcept,
}: {
  readonly lesson: Lesson
  readonly index: number
  readonly onConcept: (id: string) => void
}) {
  const checkpoint = lesson.checkpoints[index]
  if (!checkpoint) return null
  return (
    <Markdown
      root={checkpoint.body}
      embeds={{
        concept: (id) => <ConceptMark id={id} onOpen={onConcept} />,
        exercise: (id) => {
          const exercise = catalog.exerciseById.get(id)
          return exercise ? <ExerciseCard exercise={exercise} /> : null
        },
      }}
    />
  )
}

/* ------------------------------------------------------------------ */
/* Exercícios                                                          */
/* ------------------------------------------------------------------ */

export function ExerciseCard({ exercise }: { readonly exercise: Exercise }) {
  return (
    <section className={styles.exercise} aria-label={`Exercício: ${exercise.title}`}>
      <header className={styles.exerciseHead}>
        <span className={styles.exerciseKind}>
          {exercise.type === 'quiz' ? 'Responda' : 'No teclado'}
        </span>
        <strong>{exercise.title}</strong>
      </header>
      {exercise.type === 'quiz' ? (
        <Quiz exercise={exercise} />
      ) : (
        <Routine
          routine={exercise.routine}
          checklist={exercise.checklist}
          minutes={exercise.minutes}
        />
      )}
    </section>
  )
}

function Quiz({ exercise }: { readonly exercise: QuizExercise }) {
  const [index, setIndex] = useState(0)
  const [picked, setPicked] = useState<number | null>(null)
  const [right, setRight] = useState(0)
  const question = exercise.questions[index]
  if (!question) {
    return (
      <p className={styles.quizDone}>
        <Icon name="check" size={18} /> {right} de {exercise.questions.length} certas.{' '}
        <button
          type="button"
          className="link-button"
          onClick={() => {
            setIndex(0)
            setRight(0)
            setPicked(null)
          }}
        >
          Refazer
        </button>
      </p>
    )
  }
  const answered = picked !== null
  const correct = answered && question.correct.includes(picked)
  return (
    <div className={styles.quiz}>
      <p className={styles.quizCount}>
        Questão {index + 1} de {exercise.questions.length}
      </p>
      <p className={styles.quizPrompt}>{question.prompt}</p>
      {question.audio && <ListenButton audio={question.audio} />}
      <div className={styles.options}>
        {question.options.map((option, i) => (
          <button
            key={option}
            type="button"
            className={styles.option}
            disabled={answered}
            data-state={
              !answered
                ? undefined
                : question.correct.includes(i)
                  ? 'right'
                  : i === picked
                    ? 'wrong'
                    : undefined
            }
            onClick={() => {
              setPicked(i)
              if (question.correct.includes(i)) setRight((n) => n + 1)
            }}
          >
            {option}
          </button>
        ))}
      </div>
      {answered && (
        <div className={styles.feedback} data-correct={correct}>
          <strong>{correct ? 'Isso.' : 'Ainda não.'}</strong> {question.explanation ?? ''}
          <button
            type="button"
            className="button sm"
            onClick={() => {
              setIndex((i) => i + 1)
              setPicked(null)
            }}
          >
            Continuar
          </button>
        </div>
      )}
    </div>
  )
}

function Routine({
  routine,
  checklist,
  minutes,
}: {
  readonly routine: MarkdownRoot | null
  readonly checklist: readonly { readonly id: string; readonly text: string }[]
  readonly minutes: number | null
}) {
  const [checked, setChecked] = useState<ReadonlySet<string>>(new Set())
  const all = checklist.length > 0 && checked.size === checklist.length
  return (
    <div className={styles.routine}>
      {minutes && <p className={styles.quizCount}>Cerca de {minutes} min</p>}
      {routine && <Markdown root={routine} />}
      {checklist.length > 0 && (
        <ul className={styles.checklist}>
          {checklist.map((item) => (
            <li key={item.id}>
              <label>
                <input
                  type="checkbox"
                  checked={checked.has(item.id)}
                  onChange={() =>
                    setChecked((current) => {
                      const next = new Set(current)
                      if (next.has(item.id)) next.delete(item.id)
                      else next.add(item.id)
                      return next
                    })
                  }
                />
                <span>{item.text}</span>
              </label>
            </li>
          ))}
        </ul>
      )}
      {all && <p className={styles.quizDone}>Tudo marcado — isso conta para o seu nível.</p>}
    </div>
  )
}

export { ConceptView, QuickConsult as Consult } from '@/features/biblioteca/QuickConsult'
export { Sheet } from '@/ui/Sheet'

/* ------------------------------------------------------------------ */
/* Prática                                                             */
/* ------------------------------------------------------------------ */

/** Desafio de acordes: aparece uma cifra; toque no teclado da tela (ou no MIDI). */
export function ChordChallenge({
  count = 5,
  onDone,
}: {
  readonly count?: number
  readonly onDone?: (seconds: number) => void
}) {
  const [chords, setChords] = useState(() => drawChords(chordPool('major-minor'), count))
  const [index, setIndex] = useState(0)
  const [held, setHeld] = useState<ReadonlySet<number>>(new Set())
  const [startedAt, setStartedAt] = useState(() => Date.now())
  const [finished, setFinished] = useState<number | null>(null)
  const chord = chords[index]

  useEffect(() => {
    if (!chord || !matchesChord(held, chord)) return
    const timer = window.setTimeout(() => {
      setHeld(new Set())
      if (index + 1 >= chords.length) {
        const seconds = Math.round((Date.now() - startedAt) / 1000)
        setFinished(seconds)
        onDone?.(seconds)
      } else setIndex(index + 1)
    }, 450)
    return () => window.clearTimeout(timer)
  }, [held, chord, index, chords.length, startedAt, onDone])

  if (finished !== null) {
    return (
      <div className={styles.challengeDone}>
        <strong>
          {chords.length} acordes em {finished} s
        </strong>
        <button
          type="button"
          className="button sm"
          onClick={() => {
            setChords(drawChords(chordPool('major-minor'), count))
            setIndex(0)
            setFinished(null)
            setStartedAt(Date.now())
          }}
        >
          De novo
        </button>
      </div>
    )
  }

  const ok = chord ? matchesChord(held, chord) : false
  return (
    <div className={styles.challenge}>
      <div className={styles.challengeHead}>
        <span className={styles.challengeSymbol} data-ok={ok}>
          {chord ? formatChord(chord) : ''}
        </span>
        <span className={styles.quizCount}>
          {index + 1} de {chords.length} · toque as três notas
        </span>
      </div>
      <Keyboard
        notes={[]}
        naming="latin"
        minOctaves={2}
        pressed={held}
        onPress={(midi) => {
          audioPlayer.playChord([midi], 0.6)
          setHeld((current) => {
            const next = new Set(current)
            if (next.has(midi)) next.delete(midi)
            else next.add(midi)
            return next
          })
        }}
      />
      <p className={styles.challengeHint}>Clique para marcar ou desmarcar teclas.</p>
    </div>
  )
}

/** Cronômetro de sessão. */
export function Timer({ running }: { readonly running: boolean }) {
  const [seconds, setSeconds] = useState(0)
  useEffect(() => {
    if (!running) return
    const id = window.setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => window.clearInterval(id)
  }, [running])
  const mm = String(Math.floor(seconds / 60)).padStart(2, '0')
  const ss = String(seconds % 60).padStart(2, '0')
  return (
    <span className={styles.timer} aria-label="Tempo de sessão">
      {mm}:{ss}
    </span>
  )
}

/** Duas semanas de prática como uma pauta: cada dia é uma haste, mais alta quanto mais tocou. */
export function PracticeStaff({ days }: { readonly days: readonly number[] }) {
  const max = Math.max(...days, 1)
  return (
    <div className={styles.staff} role="img" aria-label="Minutos de prática nos últimos 14 dias">
      {days.map((minutes, i) => (
        <span
          key={i}
          className={styles.stem}
          data-today={i === days.length - 1}
          style={{ height: `${minutes === 0 ? 0 : 18 + (minutes / max) * 82}%` }}
          title={`${minutes} min`}
        />
      ))}
    </div>
  )
}

/** Fotos enviadas para os protótipos (src/prototipos/fotos). Sem o arquivo, fica um fundo quente. */
export type PhotoName =
  'luz-nas-teclas' | 'estudio' | 'maos-de-cima' | 'partitura' | 'teclas-gastas'

const PHOTO_BASE = import.meta.env.DEV ? '/src/prototipos/fotos/' : './fotos/'

export function Photo({
  name,
  className = '',
  position = 'center',
  children,
}: {
  readonly name: PhotoName
  readonly className?: string | undefined
  readonly position?: string
  readonly children?: ReactNode
}) {
  return (
    <div
      className={`${styles.photo} ${className}`}
      style={{
        backgroundImage: `url("${PHOTO_BASE}${name}.jpg"), var(--photo-fallback)`,
        backgroundPosition: `${position}, center`,
      }}
    >
      {children}
    </div>
  )
}
