import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { audioPlayer } from '@/audio'
import { catalog } from '@/content'
import type { Exercise, Lesson, MarkdownRoot, QuizExercise } from '@/domain/catalog'
import { formatChord, matchesChord, tryParseChord, type Chord } from '@/domain/music'
import { chordPool, drawChords } from '@/domain/practice'
import { Icon } from '@/ui/Icon'
import { Markdown } from '@/ui/markdown/Markdown'
import { ChordBlock } from '@/ui/music/MusicBlocks'
import { Keyboard } from '@/ui/music/Keyboard'
import { ListenButton } from '@/ui/music/ListenButton'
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

function ConceptMark({
  id,
  onOpen,
}: {
  readonly id: string
  readonly onOpen: (id: string) => void
}) {
  const concept = catalog.conceptById.get(id)
  if (!concept) return null
  return (
    <button type="button" className={styles.conceptMark} onClick={() => onOpen(id)}>
      <Icon name="library" size={16} />
      <span>
        <strong>{concept.title}</strong>
        <span>{concept.summary}</span>
      </span>
      <span className={styles.conceptOpen}>Consultar</span>
    </button>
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

/* ------------------------------------------------------------------ */
/* Consulta (Biblioteca)                                               */
/* ------------------------------------------------------------------ */

const normalize = (text: string) => text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

/**
 * Consulta rápida: verbetes da Biblioteca e cifras. Digitar um acorde ("Cmaj7", "F#m")
 * mostra o acorde no teclado, sem sair do que se está fazendo.
 */
export function Consult({
  suggestions = [],
  selected,
  onSelect,
  autoFocus = false,
}: {
  readonly suggestions?: readonly string[]
  readonly selected: string | null
  readonly onSelect: (id: string | null) => void
  readonly autoFocus?: boolean
}) {
  const [query, setQuery] = useState('')
  const chord = query.trim().length > 0 ? tryParseChord(query.trim()) : null
  const results = useMemo(() => {
    const q = normalize(query.trim())
    if (!q) return []
    return catalog.concepts.filter((c) =>
      [c.title, ...c.aliases, c.summary].some((text) => normalize(text).includes(q)),
    )
  }, [query])

  if (selected) {
    return <ConceptView id={selected} onBack={() => onSelect(null)} onConcept={onSelect} />
  }

  const list = query.trim()
    ? results
    : suggestions.flatMap((id) => catalog.conceptById.get(id) ?? [])

  return (
    <div className={styles.consult}>
      <label className={styles.search}>
        <Icon name="search" size={18} />
        <input
          type="search"
          value={query}
          placeholder="Verbete ou acorde: tríade, Cmaj7…"
          onChange={(event) => setQuery(event.target.value)}
          // oxlint-disable-next-line jsx-a11y/no-autofocus -- abrir a consulta é pedir para digitar
          autoFocus={autoFocus}
          aria-label="Consultar"
        />
      </label>
      {chord && <ChordLookup chord={chord} />}
      {!query.trim() && suggestions.length > 0 && (
        <p className={styles.consultHint}>Citados aqui</p>
      )}
      {query.trim() && results.length === 0 && !chord && (
        <p className={styles.consultHint}>Nada encontrado para “{query}”.</p>
      )}
      <ul className={styles.results}>
        {list.map((concept) => (
          <li key={concept.id}>
            <button type="button" onClick={() => onSelect(concept.id)}>
              <strong>{concept.title}</strong>
              <span>{concept.summary}</span>
            </button>
          </li>
        ))}
      </ul>
      {!query.trim() && (
        <>
          <p className={styles.consultHint}>Toda a Biblioteca</p>
          <ul className={styles.chips}>
            {catalog.concepts
              .filter((c) => !suggestions.includes(c.id))
              .map((concept) => (
                <li key={concept.id}>
                  <button type="button" onClick={() => onSelect(concept.id)}>
                    {concept.title}
                  </button>
                </li>
              ))}
          </ul>
        </>
      )}
    </div>
  )
}

function ChordLookup({ chord }: { readonly chord: Chord }) {
  return (
    <div className={styles.chordLookup}>
      <p className={styles.consultHint}>Acorde</p>
      <ChordBlock symbol={chord.symbol} />
    </div>
  )
}

export function ConceptView({
  id,
  onBack,
  onConcept,
}: {
  readonly id: string
  readonly onBack?: () => void
  readonly onConcept: (id: string) => void
}) {
  const concept = catalog.conceptById.get(id)
  if (!concept) return null
  return (
    <article className={styles.concept}>
      {onBack && (
        <button type="button" className={styles.back} onClick={onBack}>
          <Icon name="back" size={16} /> Consulta
        </button>
      )}
      <h3 className={styles.conceptTitle}>{concept.title}</h3>
      <p className={styles.conceptSummary}>{concept.summary}</p>
      <Markdown root={concept.body} />
      {concept.related.length > 0 && (
        <>
          <p className={styles.consultHint}>Relacionados</p>
          <ul className={styles.chips}>
            {concept.related.map((rid) => (
              <li key={rid}>
                <button type="button" onClick={() => onConcept(rid)}>
                  {catalog.conceptById.get(rid)?.title ?? rid}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </article>
  )
}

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

/** Painel lateral que desliza (consulta, estante, detalhes). */
export function Sheet({
  open,
  title,
  onClose,
  children,
  side = 'right',
  wide = false,
}: {
  readonly open: boolean
  readonly title: string
  readonly onClose: () => void
  readonly children: ReactNode
  readonly side?: 'right' | 'bottom'
  readonly wide?: boolean
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])
  return (
    <>
      <div className={styles.scrim} data-open={open} onClick={onClose} aria-hidden="true" />
      <aside
        className={styles.sheet}
        data-open={open}
        data-side={side}
        data-wide={wide}
        aria-label={title}
        aria-hidden={!open}
        inert={!open}
      >
        <header className={styles.sheetHead}>
          <span>{title}</span>
          <button type="button" className={styles.close} onClick={onClose} aria-label="Fechar">
            ×
          </button>
        </header>
        <div className={styles.sheetBody}>{children}</div>
      </aside>
    </>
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
