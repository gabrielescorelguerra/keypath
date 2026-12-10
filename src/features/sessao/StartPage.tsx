import { useState } from 'react'
import { Link } from 'react-router'
import { useProgress } from '@/app/progress'
import {
  backupReminder,
  lastActivity,
  useActiveSession,
  useLastBackupAt,
  usePastSessions,
  useSongs,
} from '@/data'
import { weeklyPractice } from '@/domain/practice'
import { Icon } from '@/ui/Icon'
import { formatDateTime, plural } from '@/ui/labels'
import { Loading } from '@/ui/Page'
import { paths } from '@/ui/paths'
import { useDocumentTitle } from '@/ui/useDocumentTitle'
import { practicePaths } from '../pratica/paths.ts'
import { DURATIONS, ROMAN, type Duration } from './program.ts'
import { sessionPath, rememberDuration, rememberedDuration } from './sessionPath.ts'
import styles from './Sessao.module.css'
import { describeMovement, usePlan } from './usePlan.ts'

function greeting(): string {
  const hour = new Date().getHours()
  return hour < 12 ? 'Bom dia' : hour < 18 ? 'Boa tarde' : 'Boa noite'
}

/** A última sessão encerrada, numa linha: quando, quanto tempo e a anotação. */
function LastSession() {
  const sessions = usePastSessions()
  const last = sessions?.find((s) => s.endedAt !== null)
  if (!last?.endedAt) {
    return <p className={styles.caption}>Sua primeira sessão começa aqui.</p>
  }
  const minutes = Math.round((Date.parse(last.endedAt) - Date.parse(last.startedAt)) / 60_000)
  const note = last.notes.split('\n')[0]?.trim()
  return (
    <p className={styles.caption}>
      Última sessão: {formatDateTime(last.startedAt)}, {plural(minutes, 'minuto', 'minutos')}.
      {note && (
        <>
          <br />“{note}”
        </>
      )}
    </p>
  )
}

/** Início: quanto tempo você tem hoje? O KeyPath monta a sessão a partir disso. */
export function StartPage() {
  useDocumentTitle('Hoje')
  const progress = useProgress()
  const songs = useSongs()
  const active = useActiveSession()
  const pastSessions = usePastSessions()
  const lastBackupAt = useLastBackupAt()
  const [minutes, setMinutes] = useState<Duration>(rememberedDuration)
  const [hello] = useState(greeting)
  const plan = usePlan(minutes)
  if (!progress || !plan) return <Loading />

  const { facts } = progress
  const isNew =
    facts.attempts.length + facts.declarations.length + facts.lessonProgress.length === 0
  const reminder =
    lastBackupAt === undefined
      ? 'none'
      : backupReminder({ lastBackupAt, lastActivityAt: lastActivity(facts) })
  const week = weeklyPractice(pastSessions ?? [])

  return (
    <div className={styles.start}>
      <aside className={styles.room} aria-label="Sua última sessão">
        <LastSession />
        <p className={styles.week}>
          <span className={styles.weekFigure}>{week.minutes}</span> min nos últimos 7 dias
          {week.days > 0 && ` · ${plural(week.days, 'dia', 'dias')}`}
        </p>
      </aside>

      <section className={styles.startPanel} aria-labelledby="quanto-tempo">
        {(active || reminder !== 'none') && (
          <div className={styles.notes}>
            {active && (
              <p className="banner info" role="status">
                Sessão em andamento.{' '}
                <Link to={sessionPath(rememberedDuration(), 0)}>Voltar para a sessão</Link>
              </p>
            )}
            {reminder !== 'none' && (
              <p className="banner" role="status">
                {reminder === 'never'
                  ? 'Você ainda não fez backup dos seus dados.'
                  : 'Seu último backup tem mais de uma semana.'}{' '}
                <Link to={paths.settings}>Fazer backup agora</Link>
              </p>
            )}
          </div>
        )}

        <p className={styles.hello}>{hello}.</p>
        <h1 id="quanto-tempo" className={styles.question}>
          Quanto tempo você tem hoje?
        </h1>
        <div className={styles.durations} role="radiogroup" aria-label="Tempo de estudo">
          {DURATIONS.map((d) => (
            <button
              key={d}
              type="button"
              role="radio"
              aria-checked={minutes === d}
              onClick={() => {
                setMinutes(d)
                rememberDuration(d)
              }}
            >
              {d} min
            </button>
          ))}
        </div>

        <ol className={styles.program} key={minutes} aria-label="Programa da sessão">
          {plan.map((movement, i) => {
            const { title, detail } = describeMovement(movement, songs)
            return (
              <li key={movement.kind} style={{ animationDelay: `${i * 50}ms` }}>
                <span className={styles.roman} aria-hidden="true">
                  {ROMAN[i]}
                </span>
                <span className={styles.movement}>
                  <strong>{title}</strong>
                  <span>{detail}</span>
                </span>
                <span className={styles.min}>{movement.minutes} min</span>
              </li>
            )
          })}
        </ol>

        <Link to={sessionPath(minutes, 0)} className="button primary lg">
          {active ? 'Continuar a sessão' : 'Começar'} <Icon name="arrow" size={16} />
        </Link>

        <p className={styles.or}>
          Ou, sem programa: <Link to={paths.learn}>explorar o Atlas</Link>,{' '}
          <Link to={practicePaths.home}>tocar livre no Estúdio</Link> ou{' '}
          <Link to={paths.library}>consultar</Link>.
        </p>
        {isNew && (
          <p className={styles.or}>
            Já sabe parte disso? <Link to={paths.diagnosis}>Fazer o diagnóstico</Link>
          </p>
        )}
      </section>
    </div>
  )
}
