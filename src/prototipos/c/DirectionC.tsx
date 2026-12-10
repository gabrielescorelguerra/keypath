import { useLayoutEffect, useRef, useState } from 'react'
import { catalog } from '@/content'
import type { Module } from '@/domain/catalog'
import { BrandMark, Icon } from '@/ui/Icon'
import { Measures } from '@/ui/Notation'
import { CURRENT_LESSON, JOURNAL } from '../mock.ts'
import { lessonParts, STAGE_NAME, useProto } from '../progress.ts'
import { Bench, Repertoire } from '../shared/Bench.tsx'
import {
  ChordChallenge,
  ConceptView,
  Consult,
  ExerciseCard,
  PartBody,
  Photo,
  Sheet,
  Timer,
} from '../shared/Pieces.tsx'
import styles from './c.module.css'

type Go = (screen: string) => void
type Lens = 'aulas' | 'dominio'

export function DirectionC({ screen, go }: { readonly screen: string; readonly go: Go }) {
  const [topic, setTopic] = useState(
    () => catalog.moduleByLesson.get(CURRENT_LESSON)?.id ?? catalog.modules[0]?.id ?? '',
  )
  const [search, setSearch] = useState<{ open: boolean; selected: string | null }>({
    open: false,
    selected: null,
  })
  const openTopic = (id: string) => {
    setTopic(id)
    go('c-topico')
  }

  return (
    <div className={styles.c}>
      <header className={styles.top}>
        <button type="button" className={styles.brand} onClick={() => go('c-atlas')}>
          <BrandMark size={20} /> KeyPath
        </button>
        <nav className={styles.nav} aria-label="Principal">
          <button
            type="button"
            data-active={screen === 'c-atlas' || screen === 'c-dominio' || screen === 'c-topico'}
            onClick={() => go('c-atlas')}
          >
            Atlas
          </button>
          <button
            type="button"
            data-active={screen === 'c-estudio'}
            onClick={() => go('c-estudio')}
          >
            Estúdio
          </button>
        </nav>
        <button
          type="button"
          className={styles.searchButton}
          onClick={() => setSearch({ open: true, selected: null })}
        >
          <Icon name="search" size={16} />
          <span>Buscar no atlas</span>
        </button>
      </header>

      <div key={screen} className="page-enter">
        {(screen === 'c-atlas' || screen === 'c-dominio') && (
          <Atlas
            lens={screen === 'c-dominio' ? 'dominio' : 'aulas'}
            onLens={(lens) => go(lens === 'dominio' ? 'c-dominio' : 'c-atlas')}
            onTopic={openTopic}
          />
        )}
        {screen === 'c-topico' && <Topic id={topic} go={go} onTopic={openTopic} />}
        {screen === 'c-estudio' && <Studio />}
      </div>

      <Sheet
        open={search.open}
        title="Buscar"
        onClose={() => setSearch((s) => ({ ...s, open: false }))}
      >
        <Consult
          suggestions={['triade', 'campo-harmonico', 'emprestimo-modal']}
          selected={search.selected}
          onSelect={(selected) => setSearch({ open: true, selected })}
          autoFocus={search.open && search.selected === null}
        />
      </Sheet>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Atlas                                                               */
/* ------------------------------------------------------------------ */

const LEVELS = [1, 2, 3, 4] as const

/** Fração das competências do módulo já dominadas. */
function mastery(module: Module, satisfied: (id: string) => boolean): number {
  const ids = new Set(
    module.lessons.flatMap((id) => catalog.lessonById.get(id)?.competencies ?? []),
  )
  if (ids.size === 0) return 0
  return [...ids].filter(satisfied).length / ids.size
}

function Atlas({
  lens,
  onLens,
  onTopic,
}: {
  readonly lens: Lens
  readonly onLens: (lens: Lens) => void
  readonly onTopic: (id: string) => void
}) {
  const { studyMap, snapshot } = useProto()
  const [preview, setPreview] = useState<string | null>(null)
  const mapRef = useRef<HTMLDivElement>(null)
  const [edges, setEdges] = useState<readonly { d: string; active: boolean }[]>([])
  const currentModule = catalog.moduleByLesson.get(CURRENT_LESSON)
  const satisfied = (id: string) => snapshot.competencies.get(id)?.satisfied === true

  // Linhas de pré-requisito, desenhadas depois de os nós ocuparem seu lugar.
  useLayoutEffect(() => {
    const map = mapRef.current
    if (!map) return
    const draw = () => {
      const box = map.getBoundingClientRect()
      const rect = (id: string) =>
        map.querySelector<HTMLElement>(`[data-node="${id}"]`)?.getBoundingClientRect()
      const next: { d: string; active: boolean }[] = []
      for (const module of catalog.modules) {
        const to = rect(module.id)
        if (!to) continue
        for (const pre of module.prerequisites) {
          const from = rect(pre)
          if (!from) continue
          const x1 = from.right - box.left
          const y1 = from.top + from.height / 2 - box.top
          const x2 = to.left - box.left
          const y2 = to.top + to.height / 2 - box.top
          const mid = (x1 + x2) / 2
          const preStatus = studyMap.modules.get(pre)?.status
          next.push({
            d:
              x2 > x1
                ? `M${x1} ${y1} C ${mid} ${y1}, ${mid} ${y2}, ${x2} ${y2}`
                : `M${from.left - box.left + from.width / 2} ${from.bottom - box.top} L ${to.left - box.left + to.width / 2} ${to.top - box.top}`,
            active: preStatus === 'completed' || preStatus === 'review',
          })
        }
      }
      setEdges(next)
    }
    draw()
    const observer = new ResizeObserver(draw)
    observer.observe(map)
    return () => observer.disconnect()
  }, [studyMap])

  const previewModule = preview ? catalog.moduleById.get(preview) : undefined
  const resume = lessonParts(snapshot, CURRENT_LESSON)

  return (
    <div className={styles.atlas}>
      <section className={styles.atlasHead}>
        <div>
          <h1 className={styles.title}>Atlas</h1>
          <p className={styles.muted}>
            Cada cartão é um tópico: aula, verbete, prática e músicas num lugar só. As linhas
            mostram o que abre o quê.
          </p>
        </div>
        {resume && !resume.completed && currentModule && (
          <button type="button" className={styles.resume} onClick={() => onTopic(currentModule.id)}>
            <span className={styles.kicker}>Continuar</span>
            <strong>{currentModule.title}</strong>
            <Measures
              done={resume.done}
              total={resume.done.length}
              current={resume.current}
              label="Partes"
            />
          </button>
        )}
        <div className={styles.lens} role="radiogroup" aria-label="Lente">
          <button
            type="button"
            role="radio"
            aria-checked={lens === 'aulas'}
            data-active={lens === 'aulas'}
            onClick={() => onLens('aulas')}
          >
            Percurso
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={lens === 'dominio'}
            data-active={lens === 'dominio'}
            onClick={() => onLens('dominio')}
          >
            Domínio
          </button>
        </div>
      </section>

      <div className={styles.mapScroll}>
        <div className={styles.map} ref={mapRef} data-lens={lens}>
          <svg className={styles.edges} aria-hidden="true">
            {edges.map((edge, i) => (
              <path key={i} d={edge.d} data-active={edge.active} />
            ))}
          </svg>
          <div className={styles.levelHead}>
            <span />
            {LEVELS.map((level) => (
              <span key={level}>Nível {level}</span>
            ))}
          </div>
          {catalog.courses.map((course) => (
            <div key={course.id} className={styles.lane}>
              <span className={styles.laneName}>{course.title}</span>
              {LEVELS.map((level) => (
                <div key={level} className={styles.cell}>
                  {course.modules
                    .filter((m) => m.level === level)
                    .map((module) => {
                      const status = studyMap.modules.get(module.id)?.status ?? 'new'
                      const fraction = mastery(module, satisfied)
                      return (
                        <button
                          key={module.id}
                          type="button"
                          data-node={module.id}
                          className={styles.node}
                          data-status={status}
                          data-here={module.id === currentModule?.id}
                          data-selected={preview === module.id}
                          style={{ ['--mastery' as string]: `${Math.round(fraction * 100)}%` }}
                          onClick={() => setPreview(preview === module.id ? null : module.id)}
                        >
                          {module.id === currentModule?.id && (
                            <span className={styles.here}>você está aqui</span>
                          )}
                          {module.title}
                          {lens === 'dominio' && (
                            <span className={styles.masteryBar} aria-hidden="true" />
                          )}
                        </button>
                      )
                    })}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>

      <p className={styles.legend}>
        {lens === 'aulas' ? (
          <>
            <i data-k="done" /> concluído <i data-k="now" /> em andamento <i data-k="open" />{' '}
            disponível <i data-k="far" /> depende de outro tópico
          </>
        ) : (
          <>
            <i data-k="bar" /> parte verde = competências que você domina no tópico. É a sua
            evolução, desenhada no mapa.
          </>
        )}
      </p>

      {lens === 'dominio' && (
        <section className={styles.journalStrip}>
          {JOURNAL.map((entry) => (
            <p key={entry.when}>
              <span className={styles.kicker}>{entry.when}</span> {entry.note}
            </p>
          ))}
        </section>
      )}

      <Sheet open={previewModule !== undefined} title="Tópico" onClose={() => setPreview(null)}>
        {previewModule && (
          <TopicPreview module={previewModule} onOpen={() => onTopic(previewModule.id)} />
        )}
      </Sheet>
    </div>
  )
}

function TopicPreview({
  module,
  onOpen,
}: {
  readonly module: Module
  readonly onOpen: () => void
}) {
  const { studyMap } = useProto()
  const state = studyMap.modules.get(module.id)
  const course = catalog.courseById.get(module.course)
  const requires = module.prerequisites.map((id) => catalog.moduleById.get(id)?.title ?? id)
  const opens = catalog.modules.filter((m) => m.prerequisites.includes(module.id))
  return (
    <div className={styles.preview}>
      <p className={styles.kicker}>
        {course?.title} · nível {module.level}
      </p>
      <h2 className={styles.previewTitle}>{module.title}</h2>
      <p>{module.summary}</p>
      <dl className={styles.facts}>
        <dt>Aulas</dt>
        <dd>
          {state?.lessonsCompleted ?? 0} de {module.lessons.length}
        </dd>
        <dt>Pede antes</dt>
        <dd>{requires.length ? requires.join(', ') : 'Nada'}</dd>
        <dt>Abre caminho para</dt>
        <dd>{opens.length ? opens.map((m) => m.title).join(', ') : '—'}</dd>
      </dl>
      <button type="button" className="button primary" onClick={onOpen}>
        Abrir o tópico <Icon name="arrow" size={16} />
      </button>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Tópico: quatro faces do mesmo assunto                               */
/* ------------------------------------------------------------------ */

type Face = 'entender' | 'consultar' | 'tocar' | 'ouvir'

function Topic({
  id,
  go,
  onTopic,
}: {
  readonly id: string
  readonly go: Go
  readonly onTopic: (id: string) => void
}) {
  const { snapshot, studyMap, completeCheckpoint } = useProto()
  const module = catalog.moduleById.get(id)
  const [face, setFace] = useState<Face>('entender')
  const lessonId = module?.lessons[0] ?? ''
  const parts = lessonParts(snapshot, lessonId)
  const [index, setIndex] = useState(() => parts?.current ?? 0)
  const [concept, setConcept] = useState<string | null>(null)
  const [settled, setSettled] = useState(false)
  if (!module) return null
  const lesson = parts?.lesson
  const competencies = [...new Set(lesson?.competencies ?? [])].flatMap(
    (c) => catalog.competencyById.get(c) ?? [],
  )
  const concepts = [...new Set(competencies.flatMap((c) => c.concepts))]
  const exercises = [
    ...new Set(competencies.flatMap((c) => c.mastery.map((m) => m.exercise))),
  ].flatMap((e) => catalog.exerciseById.get(e) ?? [])
  const status = studyMap.modules.get(module.id)?.status
  const opens = catalog.modules.filter((m) => m.prerequisites.includes(module.id))

  const faces: readonly { id: Face; label: string; count?: number }[] = [
    { id: 'entender', label: 'Entender' },
    { id: 'consultar', label: 'Consultar', count: concepts.length },
    { id: 'tocar', label: 'Tocar', count: exercises.length },
    { id: 'ouvir', label: 'Ouvir', count: lesson?.songs.length ?? 0 },
  ]

  return (
    <div className={styles.topic}>
      <button type="button" className={styles.backLink} onClick={() => go('c-atlas')}>
        <Icon name="back" size={16} /> Atlas
      </button>
      <header className={styles.topicHead}>
        <div>
          <p className={styles.kicker}>
            {catalog.courseById.get(module.course)?.title} · nível {module.level}
          </p>
          <h1 className={styles.title}>{module.title}</h1>
          <p className={styles.muted}>{module.summary}</p>
        </div>
        <aside className={styles.mastery}>
          <span className={styles.kicker}>Você domina</span>
          <ul>
            {competencies.map((c) => (
              <li key={c.id} data-ok={snapshot.competencies.get(c.id)?.satisfied === true}>
                <i /> {c.title}
              </li>
            ))}
          </ul>
        </aside>
      </header>

      <nav className={styles.faces} aria-label="Faces do tópico">
        {faces.map((f) => (
          <button
            key={f.id}
            type="button"
            data-active={face === f.id}
            onClick={() => {
              setFace(f.id)
              setConcept(null)
            }}
          >
            {f.label}
            {f.count !== undefined && <span>{f.count}</span>}
          </button>
        ))}
      </nav>

      {face === 'entender' && lesson && parts && (
        <div className={styles.lessonLayout}>
          <ol className={styles.partList} aria-label="Partes">
            {lesson.checkpoints.map((c, i) => (
              <li key={c.id}>
                <button
                  type="button"
                  data-done={parts.done[i]}
                  data-current={i === index}
                  onClick={() => {
                    setIndex(i)
                    setSettled(false)
                  }}
                >
                  <i />
                  <span>
                    <em>{STAGE_NAME[c.stage ?? ''] ?? ''}</em>
                    {c.title}
                  </span>
                </button>
              </li>
            ))}
          </ol>
          <article className={styles.reading} key={index}>
            <h2 className={styles.partTitle}>{lesson.checkpoints[index]?.title}</h2>
            <PartBody
              lesson={lesson}
              index={index}
              onConcept={(cid) => {
                setFace('consultar')
                setConcept(cid)
              }}
            />
            <footer className={styles.partFoot}>
              {settled && (
                <span className={styles.settled}>
                  <Icon name="check" size={16} /> Concluída — o cartão no Atlas já mudou.
                </span>
              )}
              {parts.done[index] ? (
                index + 1 < lesson.checkpoints.length && (
                  <button
                    type="button"
                    className="button primary"
                    onClick={() => {
                      setIndex(index + 1)
                      setSettled(false)
                      window.scrollTo({ top: 0, behavior: 'smooth' })
                    }}
                  >
                    Próxima parte <Icon name="arrow" size={16} />
                  </button>
                )
              ) : (
                <button
                  type="button"
                  className="button primary"
                  onClick={() => {
                    const checkpoint = lesson.checkpoints[index]
                    if (checkpoint) completeCheckpoint(lesson.id, checkpoint.id)
                    setSettled(true)
                  }}
                >
                  Concluir esta parte <Icon name="check" size={16} />
                </button>
              )}
            </footer>
            {status !== 'advanced' && opens.length > 0 && (
              <p className={styles.opens}>
                Este tópico abre caminho para{' '}
                {opens.map((m, i) => (
                  <span key={m.id}>
                    {i > 0 && ', '}
                    <button type="button" onClick={() => onTopic(m.id)}>
                      {m.title}
                    </button>
                  </span>
                ))}
                .
              </p>
            )}
          </article>
        </div>
      )}

      {face === 'consultar' && (
        <div className={styles.consultFace}>
          <ul className={styles.conceptTabs}>
            {concepts.map((cid) => (
              <li key={cid}>
                <button
                  type="button"
                  data-active={(concept ?? concepts[0]) === cid}
                  onClick={() => setConcept(cid)}
                >
                  {catalog.conceptById.get(cid)?.title}
                </button>
              </li>
            ))}
          </ul>
          <div className={styles.reading}>
            {(concept ?? concepts[0]) && (
              <ConceptView id={concept ?? concepts[0] ?? ''} onConcept={setConcept} />
            )}
          </div>
        </div>
      )}

      {face === 'tocar' && (
        <div className={styles.playFace}>
          <section className={styles.playCard}>
            <h2 className={styles.h2}>Aquecimento rápido</h2>
            <ChordChallenge count={5} />
          </section>
          {exercises.slice(0, 3).map((exercise) => (
            <ExerciseCard key={exercise.id} exercise={exercise} />
          ))}
        </div>
      )}

      {face === 'ouvir' && lesson && (
        <ul className={styles.songs}>
          {lesson.songs.map((song) => (
            <li key={song.title}>
              <strong>{song.title}</strong>
              <span className={styles.muted}>
                {song.artist}
                {song.key ? ` · tom de ${song.key}` : ''}
              </span>
              <p>{song.learn}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */

function Studio() {
  const [running, setRunning] = useState(false)
  return (
    <div className={styles.studio}>
      <Photo name="maos-de-cima" className={styles.studioPhoto} position="center 40%">
        <div className={styles.studioBand}>
          <h1 className={styles.title}>Estúdio</h1>
          <span className={styles.studioTimer}>
            {running && <Timer running={running} />}
            <button
              type="button"
              className={running ? 'button' : 'button primary'}
              onClick={() => setRunning((r) => !r)}
            >
              {running ? 'Encerrar sessão' : 'Abrir sessão'}
            </button>
          </span>
        </div>
      </Photo>
      <Bench />
      <h2 className={styles.h2}>Repertório</h2>
      <Repertoire />
    </div>
  )
}
