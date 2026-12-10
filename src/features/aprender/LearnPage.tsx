import { Link, useSearchParams } from 'react-router'
import { useProgress } from '@/app/progress'
import { catalog } from '@/content'
import { DEFAULT_SETTINGS, updateSettings, useSettings } from '@/data'
import {
  learningOverview,
  pathToGoal,
  type ProgressSnapshot,
  type StudyMap,
} from '@/domain/progress'
import { LevelMeter } from '@/ui/Badges'
import { Icon } from '@/ui/Icon'
import { emptyLevels, formatMinutes, levelName, trackLevelLabel } from '@/ui/labels'
import { KeyRule, Measures } from '@/ui/Notation'
import { Loading } from '@/ui/Page'
import { paths } from '@/ui/paths'
import { useDocumentTitle } from '@/ui/useDocumentTitle'
import atlasStyles from './Atlas.module.css'
import { AtlasMap, type Lens } from './AtlasMap.tsx'
import styles from './Learn.module.css'

const LENSES: readonly (readonly [Lens, string])[] = [
  ['percurso', 'Percurso'],
  ['dominio', 'Domínio'],
]

/** Lente Domínio: o quanto você já domina em cada área, e o atalho para o diagnóstico. */
function TrackLevels({ snapshot }: { readonly snapshot: ProgressSnapshot }) {
  const tracks = catalog.tracks.filter((t) => catalog.competenciesByTrack.get(t.id)?.length)
  return (
    <section aria-labelledby="nivel-por-area">
      <h3 id="nivel-por-area" className="visually-hidden">
        Seu nível por área
      </h3>
      <ul className={atlasStyles.areas}>
        {tracks.map((track) => {
          const state = snapshot.tracks.get(track.id)
          const next = state?.next
          const fraction = next && next.total > 0 ? next.satisfied / next.total : 0
          return (
            <li key={track.id}>
              <Link to={paths.track(track.id)} className={`plain ${atlasStyles.area}`}>
                <LevelMeter
                  level={state?.level ?? 0}
                  next={fraction}
                  size="sm"
                  label={`Nível ${state?.level ?? 0} de 5 em ${track.name}`}
                  empty={emptyLevels(track.id)}
                />
                <span className={atlasStyles.areaText}>
                  <strong>{track.name}</strong>
                  <span>
                    {trackLevelLabel(state?.level ?? 0)}
                    {next && next.total > 0
                      ? ` · ${next.satisfied} de ${next.total} rumo ao ${levelName(next.level).toLowerCase()}`
                      : ''}
                  </span>
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
      <p className={atlasStyles.legend}>
        Já sabe parte do conteúdo? <Link to={paths.diagnosis}>Marcar o que já sei</Link>
      </p>
    </section>
  )
}

function Goals({ map }: { readonly map: StudyMap }) {
  const settings = useSettings() ?? DEFAULT_SETTINGS
  const goals = settings.goals.filter((id) => catalog.moduleById.has(id))
  const options = catalog.modules.filter((m) => !goals.includes(m.id))

  return (
    <section className={styles.goals} aria-labelledby="objetivos">
      <h2 id="objetivos" className={styles.columnTitle}>
        Objetivos de estudo
      </h2>
      {goals.length === 0 && (
        <p className={styles.quiet}>
          Escolha um módulo que você quer alcançar. O KeyPath mostra o caminho até ele.
        </p>
      )}
      <ul className={styles.goalList}>
        {goals.map((goalId) => {
          const goal = catalog.moduleById.get(goalId)
          const path = pathToGoal(catalog, map, goalId)
          return (
            <li key={goalId}>
              <div className={styles.goalHead}>
                <Link to={paths.module(goalId)} className={`plain ${styles.goalTitle}`}>
                  {goal?.title}
                </Link>
                <button
                  type="button"
                  className={styles.remove}
                  aria-label={`Remover o objetivo ${goal?.title}`}
                  onClick={() => void updateSettings({ goals: goals.filter((g) => g !== goalId) })}
                >
                  Remover
                </button>
              </div>
              {path.length === 0 ? (
                <p className={styles.quiet}>Objetivo alcançado.</p>
              ) : (
                <ol className={styles.chain} aria-label="Caminho até o objetivo">
                  {path.map((id) => (
                    <li key={id} data-status={map.modules.get(id)?.status}>
                      <Link to={paths.module(id)}>{catalog.moduleById.get(id)?.title}</Link>
                    </li>
                  ))}
                </ol>
              )}
            </li>
          )
        })}
      </ul>
      {options.length > 0 && (
        <label className={styles.addGoal}>
          <span className="visually-hidden">Adicionar objetivo</span>
          <select
            className="select"
            value=""
            onChange={(event) => {
              if (event.target.value) void updateSettings({ goals: [...goals, event.target.value] })
            }}
          >
            <option value="">Adicionar objetivo…</option>
            {catalog.courses.map((course) => (
              <optgroup key={course.id} label={course.title}>
                {course.modules
                  .filter((m) => !goals.includes(m.id))
                  .map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.title}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        </label>
      )}
    </section>
  )
}

export function LearnPage() {
  useDocumentTitle('Atlas')
  const progress = useProgress()
  const [params, setParams] = useSearchParams()
  if (!progress) return <Loading />

  const { studyMap: map, snapshot } = progress
  const overview = learningOverview(map)
  const currentModule = overview.currentModule
    ? catalog.moduleById.get(overview.currentModule)
    : undefined
  const currentCourse = currentModule ? catalog.courseById.get(currentModule.course) : undefined
  const nextLesson = overview.nextLesson ? catalog.lessonById.get(overview.nextLesson) : undefined
  const nextState = nextLesson ? snapshot.lessons.get(nextLesson.id) : undefined
  const moduleState = currentModule ? map.modules.get(currentModule.id) : undefined
  const lens: Lens = params.get('lente') === 'dominio' ? 'dominio' : 'percurso'
  const toReview = [...map.lessons].filter(([, s]) => s === 'review').map(([id]) => id)

  return (
    <div className={styles.page}>
      <h1 className="visually-hidden">Atlas</h1>

      {currentModule && currentCourse && (
        <section className={styles.masthead} aria-labelledby="onde-estou">
          <div className={styles.headline}>
            <p className={styles.kicker}>
              Você está em <Link to={paths.course(currentCourse.id)}>{currentCourse.title}</Link>
            </p>
            <h2 id="onde-estou" className={styles.heroTitle}>
              <Link to={paths.module(currentModule.id)} className="plain">
                {currentModule.title}
              </Link>
            </h2>
            <p className={styles.lead}>{currentModule.summary}</p>
          </div>
          {nextLesson && (
            <div className={styles.cue}>
              <span className={styles.cueLabel}>
                {nextState?.status === 'in-progress' ? 'Continuar a aula' : 'Próxima aula'}
              </span>
              <span className={styles.cueTitle}>{nextLesson.title}</span>
              {moduleState && moduleState.lessonsTotal > 1 && (
                <Measures
                  done={currentModule.lessons.map(
                    (id) => snapshot.lessons.get(id)?.status === 'completed',
                  )}
                  total={moduleState.lessonsTotal}
                  current={currentModule.lessons.indexOf(nextLesson.id)}
                  label="Aulas concluídas no módulo"
                />
              )}
              <Link to={paths.lesson(nextLesson.id)} className="button primary lg">
                {nextState?.status === 'in-progress' ? 'Continuar' : 'Começar'}
                <Icon name="arrow" size={18} />
              </Link>
              {nextLesson.estimatedMinutes && (
                <span className={styles.quiet}>
                  cerca de {formatMinutes(nextLesson.estimatedMinutes)}
                </span>
              )}
            </div>
          )}
        </section>
      )}

      <KeyRule />

      <section aria-labelledby="atlas">
        <div className={atlasStyles.head}>
          <div>
            <h2 id="atlas" className={atlasStyles.title}>
              Atlas
            </h2>
            <p className={atlasStyles.hint}>
              Cada cartão é um módulo, com suas aulas, verbetes, prática e músicas. As linhas
              mostram o que abre o quê. Clique num cartão para abrir o módulo.
            </p>
          </div>
          <div className={atlasStyles.lens} role="radiogroup" aria-label="Lente do mapa">
            {LENSES.map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={lens === id}
                onClick={() =>
                  setParams(
                    (current) => {
                      const next = new URLSearchParams(current)
                      if (id === 'dominio') next.set('lente', id)
                      else next.delete('lente')
                      return next
                    },
                    { replace: true },
                  )
                }
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <AtlasMap
          map={map}
          snapshot={snapshot}
          lens={lens}
          here={currentModule?.id ?? null}
          highlight={params.get('curso')}
        />
        {lens === 'percurso' ? (
          <p className={atlasStyles.legend}>
            <i data-k="done" /> concluído <i data-k="now" /> em andamento <i /> disponível{' '}
            <i data-k="far" /> pede outro módulo antes
          </p>
        ) : (
          <>
            <p className={atlasStyles.legend}>
              <i data-k="bar" /> a parte verde é o quanto você já domina das competências de cada
              módulo.
            </p>
            <TrackLevels snapshot={snapshot} />
          </>
        )}
      </section>

      <div className={styles.columns}>
        <section className={styles.journey} aria-labelledby="percurso">
          <h2 id="percurso" className={styles.columnTitle}>
            Seu percurso
          </h2>
          <p className={styles.bigNumber}>
            <span className="num">{overview.lessonsCompleted}</span>
            <span className={styles.bigOf}>de {overview.lessonsTotal} aulas</span>
          </p>
          <p className={styles.quiet}>
            {overview.modulesCompleted} de {overview.modulesAvailable} módulos concluídos.
          </p>
        </section>

        <Goals map={map} />

        <section className={styles.review} aria-labelledby="revisar">
          <h2 id="revisar" className={styles.columnTitle}>
            Para revisar
          </h2>
          {toReview.length === 0 ? (
            <p className={styles.quiet}>
              Nada por enquanto. Aulas concluídas há mais de 30 dias aparecem aqui.
            </p>
          ) : (
            <ul className={styles.reviewList}>
              {toReview.map((id) => (
                <li key={id}>
                  <Link to={paths.lesson(id)}>{catalog.lessonById.get(id)?.title}</Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}
