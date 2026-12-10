import { useEffect, useMemo, useState } from 'react'
import { catalog } from '@/content'
import type { LevelNumber } from '@/domain/catalog'
import { LevelMeter } from '@/ui/Badges'
import { BrandMark, Icon, type IconName } from '@/ui/Icon'
import { emptyLevels, levelName, trackLevelLabel } from '@/ui/labels'
import { Measures } from '@/ui/Notation'
import { CURRENT_LESSON, JOURNAL, PRACTICE_DAYS } from '../mock.ts'
import { lessonParts, STAGE_NAME, useProto, whereIs } from '../progress.ts'
import { Bench, Repertoire } from '../shared/Bench.tsx'
import {
  ChordChallenge,
  Consult,
  PartBody,
  Photo,
  PracticeStaff,
  Sheet,
  Timer,
} from '../shared/Pieces.tsx'
import styles from './a.module.css'

type Go = (screen: string) => void

const PLACES: readonly { id: string; label: string; icon: IconName }[] = [
  { id: 'a-hoje', label: 'Hoje', icon: 'home' },
  { id: 'a-aprender', label: 'Aprender', icon: 'book' },
  { id: 'a-praticar', label: 'Praticar', icon: 'practice' },
  { id: 'a-evolucao', label: 'Evolução', icon: 'track' },
]

/** Conceitos ligados às competências de uma aula (o que a consulta sugere primeiro). */
function lessonConcepts(lessonId: string): string[] {
  const lesson = catalog.lessonById.get(lessonId)
  const ids = (lesson?.competencies ?? []).flatMap(
    (id) => catalog.competencyById.get(id)?.concepts ?? [],
  )
  return [...new Set(ids)]
}

export function DirectionA({ screen, go }: { readonly screen: string; readonly go: Go }) {
  const [consult, setConsult] = useState<{ open: boolean; selected: string | null }>({
    open: false,
    selected: null,
  })
  const [session, setSession] = useState(false)
  const [lessonId, setLessonId] = useState(CURRENT_LESSON)
  const openConsult = (selected: string | null = null) => setConsult({ open: true, selected })

  // Tecla "/" abre a consulta de qualquer tela.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      if (event.key === '/' && !target?.closest('input, textarea')) {
        event.preventDefault()
        setConsult({ open: true, selected: null })
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const focus = screen === 'a-aula'
  const suggestions = focus ? lessonConcepts(lessonId) : ['triade', 'campo-harmonico', 'intervalo']

  return (
    <div className={styles.shell} data-focus={focus}>
      {!focus && <Rail screen={screen} go={go} onConsult={() => openConsult()} session={session} />}
      <main className={styles.main}>
        <div key={screen} className="page-enter">
          {screen === 'a-hoje' && (
            <Today
              go={go}
              onPractice={() => {
                setSession(true)
                go('a-praticar')
              }}
              onLesson={(id) => {
                setLessonId(id)
                go('a-aula')
              }}
            />
          )}
          {screen === 'a-aprender' && (
            <Learn
              onLesson={(id) => {
                setLessonId(id)
                go('a-aula')
              }}
            />
          )}
          {screen === 'a-aula' && (
            <LessonFocus
              lessonId={lessonId}
              go={go}
              onConcept={(id) => openConsult(id)}
              onConsult={() => openConsult()}
              onNext={(id) => setLessonId(id)}
            />
          )}
          {screen === 'a-praticar' && <Practice session={session} onSession={setSession} />}
          {screen === 'a-evolucao' && <Progress go={go} />}
        </div>
      </main>

      <Sheet
        open={consult.open}
        title={focus ? 'Consulta · sem sair da aula' : 'Consulta'}
        onClose={() => setConsult((c) => ({ ...c, open: false }))}
      >
        <Consult
          suggestions={suggestions}
          selected={consult.selected}
          onSelect={(selected) => setConsult({ open: true, selected })}
          autoFocus={consult.open && consult.selected === null}
        />
      </Sheet>
    </div>
  )
}

/* ------------------------------------------------------------------ */

function Rail({
  screen,
  go,
  onConsult,
  session,
}: {
  readonly screen: string
  readonly go: Go
  readonly onConsult: () => void
  readonly session: boolean
}) {
  return (
    <nav className={styles.rail} aria-label="Principal">
      <button type="button" className={styles.railBrand} onClick={() => go('a-hoje')}>
        <BrandMark size={22} />
      </button>
      <ul className={styles.railList}>
        {PLACES.map((place) => (
          <li key={place.id}>
            <button
              type="button"
              className={styles.railItem}
              data-active={screen === place.id}
              aria-current={screen === place.id ? 'page' : undefined}
              onClick={() => go(place.id)}
            >
              <Icon name={place.icon} size={20} />
              <span>{place.label}</span>
              {place.id === 'a-praticar' && session && <i className={styles.railRec} />}
            </button>
          </li>
        ))}
      </ul>
      <button type="button" className={styles.railConsult} onClick={onConsult}>
        <Icon name="search" size={20} />
        <span>Consultar</span>
        <kbd>/</kbd>
      </button>
      <div className={styles.railFoot}>
        <span className={styles.midi} title="Teclado MIDI conectado">
          <i /> MIDI
        </span>
        <button type="button" className={styles.railItem} title="Ajustes, backup e teclado">
          <Icon name="settings" size={20} />
          <span>Ajustes</span>
        </button>
      </div>
    </nav>
  )
}

/* ------------------------------------------------------------------ */
/* Hoje                                                                */
/* ------------------------------------------------------------------ */

function greeting() {
  const hour = new Date().getHours()
  return hour < 12 ? 'Bom dia' : hour < 18 ? 'Boa tarde' : 'Boa noite'
}

function Today({
  go,
  onPractice,
  onLesson,
}: {
  readonly go: Go
  readonly onPractice: () => void
  readonly onLesson: (id: string) => void
}) {
  const { snapshot, studyMap } = useProto()
  const inProgress = [...snapshot.lessons.values()]
    .filter((l) => l.status === 'in-progress')
    .sort((a, b) => Date.parse(b.lastVisitedAt ?? '') - Date.parse(a.lastVisitedAt ?? ''))[0]
  const currentId = inProgress?.lessonId ?? CURRENT_LESSON
  const parts = lessonParts(snapshot, currentId)
  const nextModule = [...studyMap.modules.values()].find(
    (m) => m.status === 'new' && m.nextLesson && m.nextLesson !== currentId,
  )
  const next = nextModule?.nextLesson ? catalog.lessonById.get(nextModule.nextLesson) : undefined
  const reviewLesson = catalog.lessonById.get('teoria.intervalos-no-teclado-e-de-ouvido')
  const minutes = PRACTICE_DAYS.slice(-7).reduce((a, b) => a + b, 0)
  const days = PRACTICE_DAYS.slice(-7).filter(Boolean).length

  if (!parts) return null
  const part = parts.lesson.checkpoints[parts.current]

  return (
    <div className={styles.today}>
      <p className={styles.hello}>
        {greeting()}. <span>Você tocou {days} dias esta semana.</span>
      </p>

      <section className={styles.resume} aria-labelledby="retomar">
        <Photo name="luz-nas-teclas" className={styles.resumePhoto} position="30% 60%" />
        <div className={styles.resumeText}>
          <p className={styles.kicker}>{parts.completed ? 'Aula concluída' : 'Você parou em'}</p>
          <h1 id="retomar" className={styles.resumeTitle}>
            {parts.lesson.title}
          </h1>
          <p className={styles.where}>{whereIs(currentId)}</p>
          <ol className={styles.stageRow} aria-label="Partes da aula">
            {parts.lesson.checkpoints.map((c, i) => (
              <li key={c.id} data-done={parts.done[i]} data-current={i === parts.current}>
                <span>{STAGE_NAME[c.stage ?? ''] ?? `Parte ${i + 1}`}</span>
              </li>
            ))}
          </ol>
          <div className={styles.resumeAction}>
            <button type="button" className="button primary lg" onClick={() => onLesson(currentId)}>
              {parts.completed ? 'Rever' : 'Continuar'}
              <Icon name="arrow" size={16} />
            </button>
            {part && !parts.completed && (
              <span className={styles.resumeNext}>
                Parte {parts.current + 1}: {part.title} · cerca de 15 min
              </span>
            )}
          </div>
        </div>
      </section>

      <div className={styles.todayGrid}>
        <section className={styles.playNow} aria-labelledby="tocar">
          <h2 id="tocar" className={styles.h2}>
            Tocar agora
          </h2>
          <p className={styles.muted}>Uma sessão de 20 min, montada a partir do que você estuda.</p>
          <ol className={styles.program}>
            <li>
              <span>5 min</span> Aquecer: desafio de acordes maiores e menores
            </li>
            <li>
              <span>10 min</span> Tríades do campo de Ré maior, nos dois sentidos
            </li>
            <li>
              <span>5 min</span> Hallelujah, do começo, em Dó
            </li>
          </ol>
          <button type="button" className="button" onClick={onPractice}>
            <Icon name="play" size={14} /> Começar sessão
          </button>
        </section>

        <section className={styles.later} aria-labelledby="depois">
          <h2 id="depois" className={styles.h2}>
            Quando der
          </h2>
          <ul className={styles.laterList}>
            {reviewLesson && (
              <li>
                <span className={styles.laterKind}>Revisar</span>
                <button type="button" onClick={() => onLesson(reviewLesson.id)}>
                  {reviewLesson.title}
                </button>
                <span className={styles.muted}>Concluída há 3 semanas</span>
              </li>
            )}
            {next && (
              <li>
                <span className={styles.laterKind}>Depois desta</span>
                <button type="button" onClick={() => onLesson(next.id)}>
                  {next.title}
                </button>
                <span className={styles.muted}>{whereIs(next.id)}</span>
              </li>
            )}
            <li>
              <span className={styles.laterKind}>Domingo</span>
              <button type="button" onClick={() => go('a-praticar')}>
                Ensaio: 4 músicas
              </button>
              <span className={styles.muted}>Repertório do culto</span>
            </li>
          </ul>
          <button type="button" className={styles.weekLink} onClick={() => go('a-evolucao')}>
            {minutes} min nos últimos 7 dias <Icon name="arrow" size={14} />
          </button>
        </section>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Aprender: o sumário                                                 */
/* ------------------------------------------------------------------ */

const STATUS_TEXT: Readonly<Record<string, string>> = {
  completed: 'Concluído',
  review: 'Revisar',
  'in-progress': 'Em andamento',
  new: 'Disponível',
  advanced: 'Mais adiante',
  upcoming: 'Em preparação',
}

function Learn({ onLesson }: { readonly onLesson: (id: string) => void }) {
  const { studyMap, snapshot } = useProto()
  const currentModule = catalog.moduleByLesson.get(CURRENT_LESSON)
  const [courseId, setCourseId] = useState(currentModule?.course ?? catalog.courses[0]?.id ?? '')
  const [open, setOpen] = useState<string | null>(currentModule?.id ?? null)
  const course = catalog.courseById.get(courseId)

  return (
    <div className={styles.learn}>
      <aside className={styles.toc}>
        <h1 className={styles.pageTitle}>Aprender</h1>
        <ol className={styles.courses}>
          {catalog.courses.map((c, i) => {
            const states = c.modules.map((m) => studyMap.modules.get(m.id))
            const done = states.filter(
              (s) => s?.status === 'completed' || s?.status === 'review',
            ).length
            return (
              <li key={c.id}>
                <button
                  type="button"
                  data-active={c.id === courseId}
                  onClick={() => {
                    setCourseId(c.id)
                    setOpen(null)
                  }}
                >
                  <span className={styles.courseNumber}>{i + 1}</span>
                  <span className={styles.courseName}>{c.title}</span>
                  <span className={styles.courseCount}>
                    {done}/{c.modules.length}
                  </span>
                </button>
              </li>
            )
          })}
        </ol>
        <p className={styles.goal}>
          <Icon name="spark" size={14} />
          <span>
            Objetivo: <strong>Gospel contemporâneo</strong>
            <em>faltam 6 módulos</em>
          </span>
        </p>
      </aside>

      <section className={styles.modules} aria-label={course?.title ?? ''}>
        <header className={styles.courseHead}>
          <h2 className={styles.courseTitle}>{course?.title}</h2>
          <p className={styles.muted}>{course?.summary}</p>
        </header>
        <ol className={styles.moduleList}>
          {course?.modules.map((module, i) => {
            const state = studyMap.modules.get(module.id)
            const status = state?.status ?? 'new'
            const isOpen = open === module.id
            const missing = (state?.missingModules ?? [])
              .map((id) => catalog.moduleById.get(id)?.title)
              .filter(Boolean)
            return (
              <li
                key={module.id}
                className={styles.module}
                data-status={status}
                data-open={isOpen}
                data-here={module.id === currentModule?.id}
              >
                <button
                  type="button"
                  className={styles.moduleHead}
                  aria-expanded={isOpen}
                  onClick={() => setOpen(isOpen ? null : module.id)}
                >
                  <span className={styles.moduleNumber}>{i + 1}</span>
                  <span className={styles.moduleText}>
                    <strong>{module.title}</strong>
                    <span>{module.summary}</span>
                    {status === 'advanced' && missing.length > 0 && (
                      <em>Depois de {missing.join(', ')}</em>
                    )}
                  </span>
                  <span className={styles.moduleStatus}>
                    {module.id === currentModule?.id ? 'Você está aqui' : STATUS_TEXT[status]}
                  </span>
                </button>
                {isOpen && (
                  <ol className={styles.lessons}>
                    {module.lessons.map((id) => {
                      const parts = lessonParts(snapshot, id)
                      if (!parts) return null
                      return (
                        <li key={id}>
                          <div className={styles.lessonLine}>
                            <strong>{parts.lesson.title}</strong>
                            <span>{parts.lesson.summary}</span>
                          </div>
                          <Measures
                            done={parts.done}
                            total={parts.done.length}
                            current={parts.completed ? -1 : parts.current}
                            label="Partes"
                          />
                          <button
                            type="button"
                            className={
                              parts.done.some(Boolean) && !parts.completed
                                ? 'button primary sm'
                                : 'button sm'
                            }
                            onClick={() => onLesson(id)}
                          >
                            {parts.completed
                              ? 'Rever'
                              : parts.done.some(Boolean)
                                ? 'Continuar'
                                : 'Começar'}
                          </button>
                        </li>
                      )
                    })}
                    {module.lessons.length === 0 && (
                      <li className={styles.muted}>Em preparação.</li>
                    )}
                  </ol>
                )}
              </li>
            )
          })}
        </ol>
      </section>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Aula em modo foco                                                   */
/* ------------------------------------------------------------------ */

function LessonFocus({
  lessonId,
  go,
  onConcept,
  onConsult,
  onNext,
}: {
  readonly lessonId: string
  readonly go: Go
  readonly onConcept: (id: string) => void
  readonly onConsult: () => void
  readonly onNext: (id: string) => void
}) {
  const { snapshot, completeCheckpoint } = useProto()
  const parts = lessonParts(snapshot, lessonId)
  const [index, setIndex] = useState(() => parts?.current ?? 0)
  const [justDone, setJustDone] = useState(false)
  const [extras, setExtras] = useState(false)
  if (!parts) return null
  const { lesson } = parts
  const checkpoint = lesson.checkpoints[index]
  const isDone = parts.done[index] ?? false
  const nextLessonId = catalog.modules
    .flatMap((m) => m.lessons)
    .find((_, i, all) => all[i - 1] === lessonId)

  const goPart = (i: number) => {
    setIndex(i)
    setJustDone(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className={styles.focus}>
      <header className={styles.focusBar}>
        <button type="button" className={styles.exit} onClick={() => go('a-hoje')}>
          <Icon name="back" size={16} />
          <span>Sair</span>
        </button>
        <span className={styles.focusTitle}>{lesson.title}</span>
        <ol className={styles.steps} aria-label="Partes da aula">
          {lesson.checkpoints.map((c, i) => (
            <li key={c.id}>
              <button
                type="button"
                data-done={parts.done[i]}
                data-current={i === index}
                onClick={() => goPart(i)}
                title={c.title}
              >
                <i />
                <span>{STAGE_NAME[c.stage ?? ''] ?? `Parte ${i + 1}`}</span>
              </button>
            </li>
          ))}
        </ol>
        <div className={styles.focusTools}>
          <button type="button" className={styles.tool} onClick={() => setExtras(true)}>
            <Icon name="note" size={16} />
            <span>Ouvir e ler</span>
          </button>
          <button type="button" className={styles.tool} onClick={onConsult}>
            <Icon name="search" size={16} />
            <span>Consultar</span>
          </button>
        </div>
      </header>

      {parts.completed && justDone ? (
        <LessonDone
          title={lesson.title}
          nextId={nextLessonId ?? null}
          onNext={(id) => {
            onNext(id)
            goPart(0)
          }}
          go={go}
        />
      ) : (
        <article className={styles.reading}>
          <p className={styles.partKicker}>
            Parte {index + 1} de {lesson.checkpoints.length} ·{' '}
            {STAGE_NAME[checkpoint?.stage ?? ''] ?? ''}
            {isDone && <span className={styles.doneTag}>feita</span>}
          </p>
          <h1 className={styles.partTitle}>{checkpoint?.title}</h1>
          <PartBody lesson={lesson} index={index} onConcept={onConcept} />

          <footer className={styles.partFoot}>
            {justDone && !parts.completed ? (
              <div className={styles.nextCard}>
                <span className={styles.settled}>
                  <Icon name="check" size={18} /> Parte concluída
                </span>
                <button
                  type="button"
                  className="button primary"
                  onClick={() => goPart(parts.current)}
                >
                  {lesson.checkpoints[parts.current]?.title}
                  <Icon name="arrow" size={16} />
                </button>
              </div>
            ) : isDone ? (
              index + 1 < lesson.checkpoints.length && (
                <button type="button" className="button" onClick={() => goPart(index + 1)}>
                  Próxima parte <Icon name="arrow" size={16} />
                </button>
              )
            ) : (
              <button
                type="button"
                className="button primary lg"
                onClick={() => {
                  if (checkpoint) completeCheckpoint(lesson.id, checkpoint.id)
                  setJustDone(true)
                }}
              >
                Concluir esta parte <Icon name="check" size={16} />
              </button>
            )}
          </footer>
        </article>
      )}

      <Sheet open={extras} title="Ouvir e ler" onClose={() => setExtras(false)}>
        <div className={styles.extras}>
          <h3 className={styles.h3}>Músicas para tirar</h3>
          <ul className={styles.extraList}>
            {lesson.songs.map((song) => (
              <li key={song.title}>
                <strong>{song.title}</strong> · {song.artist}
                <span>{song.learn}</span>
              </li>
            ))}
          </ul>
          <h3 className={styles.h3}>Para aprofundar</h3>
          <ul className={styles.extraList}>
            {lesson.materials.map((m) => (
              <li key={m.url}>
                <a href={m.url} target="_blank" rel="noreferrer">
                  {m.title}
                </a>
                <span>
                  {m.source} ·{' '}
                  {m.language === 'pt' ? 'português' : m.language === 'en' ? 'inglês' : 'espanhol'}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </Sheet>
    </div>
  )
}

function LessonDone({
  title,
  nextId,
  onNext,
  go,
}: {
  readonly title: string
  readonly nextId: string | null
  readonly onNext: (id: string) => void
  readonly go: Go
}) {
  const next = nextId ? catalog.lessonById.get(nextId) : undefined
  return (
    <section className={styles.done}>
      <p className={styles.doneMark} aria-hidden="true">
        𝄂
      </p>
      <h1 className={styles.partTitle}>Aula concluída</h1>
      <p className={styles.doneLead}>
        <em>{title}</em> entrou no seu caderno. As competências dela agora contam para Harmonia —
        veja em Evolução quando quiser.
      </p>
      <div className={styles.doneActions}>
        <div className={styles.doneCard}>
          <span className={styles.kicker}>Fixar no teclado</span>
          <strong>5 min de desafio de acordes</strong>
          <button type="button" className="button" onClick={() => go('a-praticar')}>
            Praticar isto
          </button>
        </div>
        {next && (
          <div className={styles.doneCard}>
            <span className={styles.kicker}>Próxima aula</span>
            <strong>{next.title}</strong>
            <button type="button" className="button primary" onClick={() => onNext(next.id)}>
              Começar <Icon name="arrow" size={16} />
            </button>
          </div>
        )}
      </div>
      <button type="button" className={styles.weekLink} onClick={() => go('a-hoje')}>
        Parar por hoje
      </button>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* Praticar: a bancada                                                 */
/* ------------------------------------------------------------------ */

function Practice({
  session,
  onSession,
}: {
  readonly session: boolean
  readonly onSession: (on: boolean) => void
}) {
  return (
    <div className={styles.practice}>
      <Photo name="maos-de-cima" className={styles.practiceBand} position="center 40%">
        <div className={styles.practiceBandInner}>
          {session ? (
            <>
              <span className={styles.recDot} />
              <div>
                <p className={styles.bandKicker}>Sessão em andamento</p>
                <p className={styles.bandTitle}>
                  <Timer running={session} />
                </p>
              </div>
              <button type="button" className="button" onClick={() => onSession(false)}>
                Encerrar
              </button>
            </>
          ) : (
            <>
              <div>
                <p className={styles.bandKicker}>Praticar</p>
                <p className={styles.bandTitle}>A bancada</p>
              </div>
              <button type="button" className="button primary" onClick={() => onSession(true)}>
                <Icon name="play" size={14} /> Abrir sessão
              </button>
            </>
          )}
        </div>
      </Photo>

      {session && (
        <section className={styles.sessionPlan} aria-label="Programa da sessão">
          <h2 className={styles.h2}>Aquecer · 5 min</h2>
          <ChordChallenge count={5} />
        </section>
      )}

      <section aria-labelledby="ferramentas">
        <h2 id="ferramentas" className={styles.h2}>
          Treino
        </h2>
        <Bench />
      </section>

      <div className={styles.practiceCols}>
        <section aria-labelledby="repertorio">
          <h2 id="repertorio" className={styles.h2}>
            Repertório
          </h2>
          <Repertoire />
        </section>
        <section aria-labelledby="ensaios" className={styles.rehearsal}>
          <h2 id="ensaios" className={styles.h2}>
            Ensaios e cultos
          </h2>
          <div className={styles.setlist}>
            <span className={styles.kicker}>Domingo, 10h</span>
            <strong>Culto da manhã</strong>
            <ol>
              <li>Hallelujah · C</li>
              <li>Let It Be · C</li>
              <li>Garota de Ipanema · F</li>
            </ol>
            <button type="button" className="button sm">
              Modo palco
            </button>
          </div>
        </section>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Evolução                                                            */
/* ------------------------------------------------------------------ */

function Progress({ go }: { readonly go: Go }) {
  const { snapshot } = useProto()
  const [open, setOpen] = useState<string | null>(null)
  const tracks = catalog.tracks.filter((t) => catalog.competenciesByTrack.get(t.id)?.length)
  const leading = useMemo(
    () =>
      tracks
        .map((t) => ({ track: t, level: snapshot.tracks.get(t.id)?.level ?? 0 }))
        .sort((a, b) => b.level - a.level)[0],
    [tracks, snapshot],
  )
  const total = PRACTICE_DAYS.reduce((a, b) => a + b, 0)
  const days = PRACTICE_DAYS.filter(Boolean).length
  const current = lessonParts(snapshot, CURRENT_LESSON)
  const remaining = current ? current.done.filter((d) => !d).length : 0

  return (
    <div className={styles.progress}>
      <header className={styles.progressHead}>
        <h1 className={styles.pageTitle}>Evolução</h1>
        <p className={styles.progressLead}>
          Seu ponto mais forte é <strong>{leading?.track.name}</strong>
          {leading && leading.level > 0
            ? `, no nível ${levelName(leading.level as LevelNumber).toLowerCase()}`
            : ''}
          .{' '}
          {remaining > 0
            ? `Em Harmonia, ${remaining === 1 ? 'falta uma parte' : `faltam ${remaining} partes`} para fechar as tríades.`
            : 'Em Harmonia, as tríades estão fechadas.'}
        </p>
      </header>

      <div className={styles.progressGrid}>
        <section aria-labelledby="areas">
          <h2 id="areas" className={styles.h2}>
            Por área
          </h2>
          <ul className={styles.areas}>
            {tracks.map((track) => {
              const state = snapshot.tracks.get(track.id)
              const next = state?.next
              const fraction = next && next.total > 0 ? next.satisfied / next.total : 0
              const isOpen = open === track.id
              const competencies = catalog.competenciesByTrack.get(track.id) ?? []
              return (
                <li key={track.id} data-open={isOpen}>
                  <button
                    type="button"
                    className={styles.area}
                    aria-expanded={isOpen}
                    onClick={() => setOpen(isOpen ? null : track.id)}
                  >
                    <LevelMeter
                      level={state?.level ?? 0}
                      next={fraction}
                      size="md"
                      label=""
                      empty={emptyLevels(track.id)}
                    />
                    <span className={styles.areaText}>
                      <strong>{track.name}</strong>
                      <span>
                        {trackLevelLabel(state?.level ?? 0)}
                        {next && next.total > 0
                          ? ` · ${next.satisfied} de ${next.total} rumo ao ${levelName(next.level).toLowerCase()}`
                          : ''}
                      </span>
                    </span>
                    <Icon name="chevron" size={16} />
                  </button>
                  {isOpen && (
                    <ul className={styles.competencies}>
                      {competencies.slice(0, 8).map((c) => {
                        const cs = snapshot.competencies.get(c.id)
                        const lesson = catalog.lessonsByCompetency.get(c.id)?.[0]
                        return (
                          <li key={c.id} data-status={cs?.status ?? 'not-started'}>
                            <i />
                            <span>{c.title}</span>
                            {cs?.satisfied ? (
                              <em>Domina</em>
                            ) : lesson ? (
                              <button type="button" onClick={() => go('a-aprender')}>
                                Estudar
                              </button>
                            ) : null}
                          </li>
                        )
                      })}
                    </ul>
                  )}
                </li>
              )
            })}
          </ul>
          <button type="button" className={styles.knowButton}>
            <Icon name="checklist" size={16} /> Já sei algumas coisas — marcar
          </button>
        </section>

        <aside className={styles.side}>
          <section aria-labelledby="pauta">
            <h2 id="pauta" className={styles.h2}>
              Duas semanas
            </h2>
            <PracticeStaff days={PRACTICE_DAYS} />
            <p className={styles.muted}>
              {days} dias, {Math.floor(total / 60)} h {total % 60} min. Hoje à direita, em âmbar.
            </p>
          </section>
          <section aria-labelledby="diario">
            <h2 id="diario" className={styles.h2}>
              Diário
            </h2>
            <ul className={styles.journal}>
              {JOURNAL.map((entry) => (
                <li key={entry.when}>
                  <span className={styles.kicker}>
                    {entry.when} · {entry.minutes} min
                  </span>
                  <strong>{entry.did}</strong>
                  <p>{entry.note}</p>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </div>
  )
}
