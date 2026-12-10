import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { useConsult } from '@/app/consult'
import { useProgress } from '@/app/progress'
import { catalog } from '@/content'
import {
  endSession,
  setCheckpointCompleted,
  setSessionSong,
  startSession,
  updateSession,
  useActiveSession,
  useSongs,
} from '@/data'
import type { PracticeSession } from '@/domain/practice'
import { ConceptMark } from '@/features/biblioteca/QuickConsult'
import { ExerciseRunner } from '@/features/exercicios/ExerciseRunner'
import { EarDrill } from '@/features/pratica/EarDrill'
import { formatDuration } from '@/features/pratica/format'
import { practicePaths } from '@/features/pratica/paths'
import { ChordDrill } from '@/features/pratica/TrainingPage'
import { Icon } from '@/ui/Icon'
import { Markdown } from '@/ui/markdown/Markdown'
import { Loading } from '@/ui/Page'
import { paths } from '@/ui/paths'
import { useDocumentTitle } from '@/ui/useDocumentTitle'
import { STAGE_LABEL } from '../aulas/stages.ts'
import { isDuration, ROMAN, type Duration, type Movement } from './program.ts'
import { rememberedDuration, sessionPath } from './sessionPath.ts'
import styles from './Sessao.module.css'
import { describeMovement, usePlan } from './usePlan.ts'

const FEELINGS = ['Leve', 'No ponto', 'Puxado'] as const

/** Tempo desde o início da sessão, atualizado a cada segundo. */
function Clock({ since }: { readonly since: string }) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [])
  return (
    <span className={styles.clock} role="timer" aria-label="Tempo da sessão">
      {formatDuration(now - Date.parse(since))}
    </span>
  )
}

/** Uma sessão de prática aberta para a sessão guiada (ou a que já estava aberta). */
function useOpenSession(focus: string): PracticeSession | null | undefined {
  const active = useActiveSession()
  const starting = useRef(false)
  useEffect(() => {
    if (active !== null || starting.current) return
    starting.current = true
    void startSession(focus)
  }, [active, focus])
  return active
}

/** A sessão guiada: um movimento por vez, com a consulta à mão e o relógio correndo. */
export function SessionRunPage() {
  useDocumentTitle('Sessão')
  const [params] = useSearchParams()
  const asked = Number(params.get('min'))
  const minutes: Duration = isDuration(asked) ? asked : rememberedDuration()
  const plan = usePlan(minutes)
  const session = useOpenSession(`Sessão guiada · ${minutes} min`)
  if (!plan || !session) return <Loading />
  return <Runner initialPlan={plan} minutes={minutes} session={session} />
}

function Runner({
  initialPlan,
  minutes,
  session,
}: {
  readonly initialPlan: readonly Movement[]
  readonly minutes: Duration
  readonly session: PracticeSession
}) {
  // O programa fica fixo durante a sessão: concluir uma parte não muda o roteiro.
  const [plan] = useState(initialPlan)
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const consult = useConsult()
  const songs = useSongs()
  const [feeling, setFeeling] = useState<string | null>(null)
  const [note, setNote] = useState('')
  const asked = Number(params.get('passo')) - 1
  const step = Number.isInteger(asked) && asked >= 0 && asked < plan.length ? asked : 0
  const movement = plan[step]
  const last = step === plan.length - 1
  const go = (next: number) => {
    void navigate(sessionPath(minutes, next))
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function finish() {
    const line = [feeling ? `${feeling}.` : '', note.trim()].filter(Boolean).join(' ')
    if (line) {
      await updateSession(session.id, {
        notes: session.notes ? `${session.notes}\n${line}` : line,
      })
    }
    await endSession(session.id)
    void navigate(practicePaths.session(session.id))
  }

  return (
    <div className={styles.session}>
      <header className={styles.sessionBar}>
        <Link to={paths.home} className={styles.quiet}>
          <Icon name="back" size={16} /> <span>Sair</span>
        </Link>
        <nav aria-label="Programa">
          <ol className={styles.movements}>
            {plan.map((m, i) => (
              <li key={m.kind} data-state={i < step ? 'done' : i === step ? 'now' : 'later'}>
                <Link
                  to={sessionPath(minutes, i)}
                  replace
                  aria-current={i === step ? 'step' : undefined}
                >
                  <span className={styles.roman}>{ROMAN[i]}</span>
                  <span className={styles.movLabel}>{describeMovement(m, songs).title}</span>
                </Link>
              </li>
            ))}
          </ol>
        </nav>
        <Clock since={session.startedAt} />
      </header>

      {movement && (
        <section key={step} className={styles.stage} aria-labelledby="movimento">
          <p className={styles.kicker}>
            {ROMAN[step]}. {describeMovement(movement, songs).title} · {movement.minutes} min
          </p>
          <MovementBody
            movement={movement}
            session={session}
            onConcept={(concept) => consult({ concept })}
            feeling={feeling}
            onFeeling={setFeeling}
            note={note}
            onNote={setNote}
          />
          <footer className={styles.stageFoot}>
            {last ? (
              <button type="button" className="button primary lg" onClick={() => void finish()}>
                Encerrar a sessão <Icon name="check" size={16} />
              </button>
            ) : (
              <button type="button" className="button primary lg" onClick={() => go(step + 1)}>
                {ROMAN[step + 1]}. {describeMovement(plan[step + 1] ?? movement, songs).title}
                <Icon name="arrow" size={16} />
              </button>
            )}
          </footer>
        </section>
      )}

      <button
        type="button"
        className={styles.ask}
        onClick={() => consult()}
        aria-label="Consultar um verbete ou acorde"
        title="Consultar (tecla /)"
      >
        ?
      </button>
    </div>
  )
}

function MovementBody({
  movement,
  session,
  onConcept,
  feeling,
  onFeeling,
  note,
  onNote,
}: {
  readonly movement: Movement
  readonly session: PracticeSession
  readonly onConcept: (id: string) => void
  readonly feeling: string | null
  readonly onFeeling: (feeling: string) => void
  readonly note: string
  readonly onNote: (note: string) => void
}) {
  switch (movement.kind) {
    case 'aquecer':
      return (
        <>
          <h1 id="movimento" className={styles.movTitle}>
            Mãos no teclado
          </h1>
          <p className={styles.lead}>
            Dez acordes, um de cada vez. Sem pressa: o tempo é só para você comparar com a última
            vez.
          </p>
          <ChordDrill />
        </>
      )
    case 'aprender':
      return (
        <LessonPart
          lessonId={movement.lessonId}
          checkpointId={movement.checkpointId}
          onConcept={onConcept}
        />
      )
    case 'aplicar':
      return <Apply movement={movement} session={session} />
    case 'ouvir':
      return (
        <>
          <h1 id="movimento" className={styles.movTitle}>
            De ouvido
          </h1>
          <p className={styles.lead}>O app toca; você responde tocando ou clicando.</p>
          <EarDrill />
        </>
      )
    case 'fechar':
      return (
        <>
          <h1 id="movimento" className={styles.movTitle}>
            Como foi?
          </h1>
          <div className={styles.feelings} role="radiogroup" aria-label="Como foi a sessão">
            {FEELINGS.map((f) => (
              <button
                key={f}
                type="button"
                role="radio"
                aria-checked={feeling === f}
                onClick={() => onFeeling(f)}
              >
                {f}
              </button>
            ))}
          </div>
          <label className={styles.noteField}>
            <span>Uma linha para o seu diário (opcional)</span>
            <textarea
              rows={3}
              value={note}
              placeholder="Ex.: Ré maior saiu limpo; diminutas ainda demoram."
              onChange={(event) => onNote(event.target.value)}
            />
          </label>
        </>
      )
  }
}

/** Uma parte da aula, lida dentro da sessão. Verbetes citados abrem a consulta ao lado. */
function LessonPart({
  lessonId,
  checkpointId,
  onConcept,
}: {
  readonly lessonId: string
  readonly checkpointId: string | null
  readonly onConcept: (id: string) => void
}) {
  const progress = useProgress()
  const lesson = catalog.lessonById.get(lessonId)
  if (!lesson) return null
  const index = lesson.checkpoints.findIndex((c) => c.id === checkpointId)
  const part = lesson.checkpoints[index]
  const done = new Set(progress?.snapshot.lessons.get(lessonId)?.completedCheckpoints ?? [])

  if (!part) {
    return (
      <>
        <h1 id="movimento" className={styles.movTitle}>
          {lesson.title}
        </h1>
        <p className={styles.lead}>
          Você já concluiu todas as partes desta aula. Use o tempo para rever o que ficou menos
          firme.
        </p>
        <Link to={paths.lesson(lesson.id)} className="arrow-link">
          Abrir a aula <Icon name="arrow" size={14} />
        </Link>
      </>
    )
  }

  const completed = done.has(part.id)
  return (
    <>
      <h1 id="movimento" className={styles.movTitle}>
        {part.title}
      </h1>
      <p className={styles.where}>
        {lesson.title} · parte {index + 1} de {lesson.checkpoints.length}
        {part.stage ? ` · ${STAGE_LABEL[part.stage]}` : ''} ·{' '}
        <Link to={paths.lesson(lesson.id, part.id)}>abrir a aula completa</Link>
      </p>
      <div className={styles.reading}>
        <Markdown
          root={part.body}
          embeds={{
            concept: (id) => <ConceptMark id={id} onOpen={onConcept} />,
            exercise: (id) => {
              const exercise = catalog.exerciseById.get(id)
              return exercise ? (
                <ExerciseRunner
                  exercise={exercise}
                  context={{ lessonId: lesson.id, checkpointId: part.id }}
                  embedded
                />
              ) : null
            },
          }}
        />
      </div>
      {completed ? (
        <p className={styles.settled}>
          <Icon name="check" size={16} /> Parte concluída
        </p>
      ) : (
        <button
          type="button"
          className="button"
          onClick={() => void setCheckpointCompleted(lesson.id, part.id, true)}
        >
          Concluir esta parte <Icon name="check" size={16} />
        </button>
      )}
    </>
  )
}

/** Aplicar: o exercício (ou a música) que transforma o assunto em mão. */
function Apply({
  movement,
  session,
}: {
  readonly movement: Extract<Movement, { kind: 'aplicar' }>
  readonly session: PracticeSession
}) {
  const songs = useSongs()
  const { target } = movement
  if (target.kind === 'song') {
    const song = songs?.find((s) => s.id === target.songId)
    const played = session.songs.some((s) => s.songId === target.songId)
    return (
      <>
        <h1 id="movimento" className={styles.movTitle}>
          {song?.title ?? 'Uma música do repertório'}
        </h1>
        <p className={styles.lead}>
          Faz um tempo que você não toca esta música. Abra a cifra, toque do começo ao fim e anote o
          trecho que pede mais atenção.
        </p>
        <p className={styles.actions}>
          <Link to={practicePaths.song(target.songId)} className="button">
            Abrir a música
          </Link>
          {played ? (
            <span className={styles.settled}>
              <Icon name="check" size={16} /> Registrada nesta sessão
            </span>
          ) : (
            <button
              type="button"
              className="button"
              onClick={() =>
                void setSessionSong(session.id, {
                  songId: target.songId,
                  minutes: movement.minutes,
                  note: '',
                })
              }
            >
              Toquei <Icon name="check" size={16} />
            </button>
          )}
        </p>
      </>
    )
  }
  const exercise = catalog.exerciseById.get(target.exerciseId)
  const competency = catalog.competencyById.get(target.competencyId)
  return (
    <>
      <h1 id="movimento" className={styles.movTitle}>
        Agora na prática
      </h1>
      {competency && (
        <p className={styles.where}>
          Conta para: <Link to={paths.competency(competency.id)}>{competency.title}</Link>
        </p>
      )}
      {exercise && <ExerciseRunner exercise={exercise} embedded />}
    </>
  )
}
