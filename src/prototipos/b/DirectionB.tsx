import { useState, type ReactNode } from 'react'
import { catalog } from '@/content'
import { LevelMeter } from '@/ui/Badges'
import { BrandMark, Icon } from '@/ui/Icon'
import { emptyLevels, trackLevelLabel } from '@/ui/labels'
import { ChordsBlock } from '@/ui/music/MusicBlocks'
import { CURRENT_LESSON, JOURNAL, PRACTICE_DAYS, REPERTOIRE } from '../mock.ts'
import { lessonParts, STAGE_NAME, useProto, whereIs } from '../progress.ts'
import { Bench, EarMini, Repertoire } from '../shared/Bench.tsx'
import {
  ChordChallenge,
  Consult,
  PartBody,
  Photo,
  PracticeStaff,
  Sheet,
  Timer,
} from '../shared/Pieces.tsx'
import styles from './b.module.css'

type Go = (screen: string) => void
type Kind = 'aquecer' | 'aprender' | 'aplicar' | 'ouvir' | 'fechar'

interface Movement {
  readonly kind: Kind
  readonly minutes: number
  readonly title: string
  readonly detail: string
}

const ROMAN = ['I', 'II', 'III', 'IV', 'V']
const DURATIONS = [15, 30, 60] as const
type Duration = (typeof DURATIONS)[number]

/** O programa da sessão: cabe no tempo escolhido e parte do que você está estudando. */
function program(minutes: Duration, partTitle: string): readonly Movement[] {
  const song = REPERTOIRE[0]
  const warm: Movement = {
    kind: 'aquecer',
    minutes: minutes === 15 ? 3 : minutes === 30 ? 5 : 8,
    title: 'Aquecer',
    detail: 'Desafio de acordes maiores e menores',
  }
  const learn: Movement = {
    kind: 'aprender',
    minutes: minutes === 15 ? 10 : minutes === 30 ? 15 : 25,
    title: 'Aprender',
    detail: partTitle,
  }
  const apply: Movement = {
    kind: 'aplicar',
    minutes: minutes === 30 ? 8 : 15,
    title: 'Aplicar',
    detail: `${song?.title ?? ''} em graus, no tom de ${song?.key ?? ''}`,
  }
  const ear: Movement = {
    kind: 'ouvir',
    minutes: 10,
    title: 'Ouvir',
    detail: 'Terças e quintas de ouvido',
  }
  const close: Movement = {
    kind: 'fechar',
    minutes: 2,
    title: 'Fechar',
    detail: 'Uma linha sobre como foi',
  }
  if (minutes === 15) return [warm, learn, close]
  if (minutes === 30) return [warm, learn, apply, close]
  return [warm, learn, apply, ear, close]
}

export function DirectionB({ screen, go }: { readonly screen: string; readonly go: Go }) {
  const { snapshot } = useProto()
  const [minutes, setMinutes] = useState<Duration>(30)
  const [step, setStep] = useState(0)
  const [note, setNote] = useState('')
  const [feeling, setFeeling] = useState<string | null>(null)
  const [partsBefore, setPartsBefore] = useState(0)
  const parts = lessonParts(snapshot, CURRENT_LESSON)
  const partTitle = parts?.lesson.checkpoints[parts.current]?.title ?? ''
  const plan = program(minutes, partTitle)

  const start = () => {
    setStep(0)
    setNote('')
    setFeeling(null)
    setPartsBefore(parts?.done.filter(Boolean).length ?? 0)
    go('b-sessao')
  }

  return (
    <div className={styles.b}>
      {screen === 'b-inicio' && (
        <Start minutes={minutes} onMinutes={setMinutes} plan={plan} onStart={start} go={go} />
      )}
      {screen === 'b-sessao' && (
        <Session
          plan={plan}
          step={step}
          onStep={setStep}
          note={note}
          onNote={setNote}
          feeling={feeling}
          onFeeling={setFeeling}
          go={go}
        />
      )}
      {screen === 'b-fim' && (
        <End
          plan={plan}
          minutes={minutes}
          note={note}
          feeling={feeling}
          partsBefore={partsBefore}
          go={go}
        />
      )}
      {screen === 'b-estante' && <Shelf go={go} />}
    </div>
  )
}

/* ------------------------------------------------------------------ */

function TopBar({ go, children }: { readonly go: Go; readonly children?: ReactNode }) {
  return (
    <header className={styles.top}>
      <button type="button" className={styles.brand} onClick={() => go('b-inicio')}>
        <BrandMark size={20} /> KeyPath
      </button>
      {children}
      <button type="button" className={styles.shelfButton} onClick={() => go('b-estante')}>
        <Icon name="library" size={18} />
        <span>Estante</span>
      </button>
    </header>
  )
}

function Start({
  minutes,
  onMinutes,
  plan,
  onStart,
  go,
}: {
  readonly minutes: Duration
  readonly onMinutes: (m: Duration) => void
  readonly plan: readonly Movement[]
  readonly onStart: () => void
  readonly go: Go
}) {
  const [hello] = useState(() => {
    const hour = new Date().getHours()
    return hour < 12 ? 'Bom dia' : hour < 18 ? 'Boa tarde' : 'Boa noite'
  })
  return (
    <div className={styles.start}>
      <Photo name="estudio" className={styles.startPhoto} position="35% center">
        <p className={styles.photoCaption}>
          Última sessão: ontem, 30 min.
          <br />
          “As diminutas ainda demoram.”
        </p>
      </Photo>
      <div className={styles.startPanel}>
        <TopBar go={go} />
        <div className={styles.startBody}>
          <p className={styles.hello}>{hello}.</p>
          <h1 className={styles.question}>Quanto tempo você tem hoje?</h1>
          <div className={styles.durations} role="radiogroup" aria-label="Tempo de estudo">
            {DURATIONS.map((d) => (
              <button
                key={d}
                type="button"
                role="radio"
                aria-checked={minutes === d}
                data-active={minutes === d}
                onClick={() => onMinutes(d)}
              >
                {d} min
              </button>
            ))}
          </div>

          <ol className={styles.program} key={minutes}>
            {plan.map((m, i) => (
              <li key={m.kind} style={{ animationDelay: `${i * 50}ms` }}>
                <span className={styles.roman}>{ROMAN[i]}</span>
                <span className={styles.movement}>
                  <strong>{m.title}</strong>
                  <span>{m.detail}</span>
                </span>
                <span className={styles.min}>{m.minutes} min</span>
              </li>
            ))}
          </ol>

          <button type="button" className="button primary lg" onClick={onStart}>
            Começar <Icon name="arrow" size={16} />
          </button>

          <p className={styles.or}>
            Ou, sem programa:{' '}
            <button type="button" onClick={() => go('b-estante')}>
              explorar os cursos
            </button>
            ,{' '}
            <button type="button" onClick={() => go('b-estante')}>
              tocar livre
            </button>{' '}
            ou{' '}
            <button type="button" onClick={() => go('b-estante')}>
              ver sua evolução
            </button>
            .
          </p>
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */

function Session({
  plan,
  step,
  onStep,
  note,
  onNote,
  feeling,
  onFeeling,
  go,
}: {
  readonly plan: readonly Movement[]
  readonly step: number
  readonly onStep: (step: number) => void
  readonly note: string
  readonly onNote: (note: string) => void
  readonly feeling: string | null
  readonly onFeeling: (feeling: string) => void
  readonly go: Go
}) {
  const { snapshot, completeCheckpoint } = useProto()
  const [paused, setPaused] = useState(false)
  const [consult, setConsult] = useState<{ open: boolean; selected: string | null }>({
    open: false,
    selected: null,
  })
  const [partDone, setPartDone] = useState(false)
  const movement = plan[step]
  const parts = lessonParts(snapshot, CURRENT_LESSON)
  const last = step === plan.length - 1
  const next = () => {
    setPartDone(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
    if (last) go('b-fim')
    else onStep(step + 1)
  }

  return (
    <div className={styles.session}>
      <header className={styles.sessionBar}>
        <button type="button" className={styles.quiet} onClick={() => go('b-inicio')}>
          <Icon name="back" size={16} /> <span>Sair</span>
        </button>
        <ol className={styles.movements} aria-label="Programa">
          {plan.map((m, i) => (
            <li key={m.kind} data-state={i < step ? 'done' : i === step ? 'now' : 'later'}>
              <button type="button" onClick={() => onStep(i)}>
                <span className={styles.roman}>{ROMAN[i]}</span>
                <span className={styles.movLabel}>{m.title}</span>
              </button>
            </li>
          ))}
        </ol>
        <span className={styles.clock}>
          <Timer running={!paused} />
          <button
            type="button"
            className={styles.quiet}
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? 'Retomar' : 'Pausar'}
          >
            {paused ? 'Retomar' : 'Pausar'}
          </button>
        </span>
      </header>

      {movement && (
        <main key={step} className={styles.stage}>
          <p className={styles.movKicker}>
            {ROMAN[step]}. {movement.title} · {movement.minutes} min
          </p>

          {movement.kind === 'aquecer' && (
            <>
              <h1 className={styles.movTitle}>Mãos no teclado</h1>
              <p className={styles.lead}>
                Cinco acordes. Toque cada um no teclado (ou clique na tela). Sem pressa: o tempo é
                só para você comparar com a última vez.
              </p>
              <div className={styles.panel}>
                <ChordChallenge count={5} />
              </div>
            </>
          )}

          {movement.kind === 'aprender' && parts && (
            <>
              <h1 className={styles.movTitle}>{parts.lesson.checkpoints[parts.current]?.title}</h1>
              <p className={styles.where}>
                {parts.lesson.title} · parte {parts.current + 1} de {parts.done.length} ·{' '}
                {STAGE_NAME[parts.lesson.checkpoints[parts.current]?.stage ?? ''] ?? ''}
              </p>
              <PartBody
                lesson={parts.lesson}
                index={parts.current}
                onConcept={(id) => setConsult({ open: true, selected: id })}
              />
              {!partDone && !parts.completed && (
                <button
                  type="button"
                  className="button primary"
                  onClick={() => {
                    const checkpoint = parts.lesson.checkpoints[parts.current]
                    if (checkpoint) completeCheckpoint(parts.lesson.id, checkpoint.id)
                    setPartDone(true)
                  }}
                >
                  Entendi esta parte <Icon name="check" size={16} />
                </button>
              )}
            </>
          )}

          {movement.kind === 'aplicar' && (
            <>
              <h1 className={styles.movTitle}>Agora numa música</h1>
              <p className={styles.lead}>
                {REPERTOIRE[0]?.title} usa só acordes do campo de Dó maior. Leia os graus embaixo de
                cada cifra e toque pensando neles. Depois, tente a mesma sequência em Ré.
              </p>
              <div className={styles.panel}>
                <ChordsBlock
                  symbols={REPERTOIRE[0]?.chords ?? ''}
                  keyName={REPERTOIRE[0]?.key ?? 'C'}
                />
              </div>
            </>
          )}

          {movement.kind === 'ouvir' && (
            <>
              <h1 className={styles.movTitle}>De ouvido</h1>
              <p className={styles.lead}>Ouça dois sons e diga a distância entre eles.</p>
              <div className={styles.panel}>
                <EarMini />
              </div>
            </>
          )}

          {movement.kind === 'fechar' && (
            <>
              <h1 className={styles.movTitle}>Como foi?</h1>
              <div className={styles.feelings}>
                {['Leve', 'No ponto', 'Puxado'].map((f) => (
                  <button
                    key={f}
                    type="button"
                    data-active={feeling === f}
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
          )}

          <footer className={styles.stageFoot}>
            {partDone && <span className={styles.settled}>Parte concluída</span>}
            <button type="button" className="button primary lg" onClick={next}>
              {last ? 'Encerrar a sessão' : `${ROMAN[step + 1]}. ${plan[step + 1]?.title ?? ''}`}
              <Icon name="arrow" size={16} />
            </button>
          </footer>
        </main>
      )}

      <button
        type="button"
        className={styles.ask}
        onClick={() => setConsult({ open: true, selected: null })}
        aria-label="Consultar um verbete ou acorde"
        title="Consultar"
      >
        ?
      </button>
      <Sheet
        open={consult.open}
        title="Consultar"
        onClose={() => setConsult((c) => ({ ...c, open: false }))}
        side="bottom"
      >
        <Consult
          suggestions={['triade', 'campo-harmonico', 'graus-e-analise']}
          selected={consult.selected}
          onSelect={(selected) => setConsult({ open: true, selected })}
        />
      </Sheet>
    </div>
  )
}

/* ------------------------------------------------------------------ */

function End({
  plan,
  minutes,
  note,
  feeling,
  partsBefore,
  go,
}: {
  readonly plan: readonly Movement[]
  readonly minutes: Duration
  readonly note: string
  readonly feeling: string | null
  readonly partsBefore: number
  readonly go: Go
}) {
  const { snapshot } = useProto()
  const parts = lessonParts(snapshot, CURRENT_LESSON)
  const doneNow = parts?.done.filter(Boolean).length ?? 0
  const nextPart = parts && !parts.completed ? parts.lesson.checkpoints[parts.current] : undefined
  return (
    <div className={styles.end}>
      <TopBar go={go} />
      <div className={styles.endBody}>
        <p className={styles.movKicker}>Sessão encerrada · {minutes} min</p>
        <h1 className={styles.question}>Uma página a mais no caderno.</h1>

        <div className={styles.endGrid}>
          <section>
            <h2 className={styles.h2}>O que você fez</h2>
            <ol className={styles.doneList}>
              {plan.map((m, i) => (
                <li key={m.kind}>
                  <span className={styles.roman}>{ROMAN[i]}</span>
                  <span>
                    <strong>{m.title}</strong> — {m.detail}
                  </span>
                  <Icon name="check" size={16} />
                </li>
              ))}
            </ol>
          </section>

          <section className={styles.changed}>
            <h2 className={styles.h2}>O que mudou</h2>
            {parts && (
              <p>
                <strong>{parts.lesson.title}</strong>: {partsBefore} → {doneNow} de{' '}
                {parts.done.length} partes.
              </p>
            )}
            <p>
              Desafio de acordes: 5 em 31 s. <em>Na sexta, 38 s.</em>
            </p>
            {(note || feeling) && (
              <blockquote className={styles.quote}>
                {feeling && <span>{feeling}. </span>}
                {note}
              </blockquote>
            )}
          </section>
        </div>

        <section className={styles.tomorrow}>
          <span className={styles.movKicker}>Amanhã</span>
          <p>
            {nextPart
              ? `Parte ${(parts?.current ?? 0) + 1}: ${nextPart.title}, e Hallelujah em Ré.`
              : 'Uma aula nova de Tétrades — você fechou as tríades.'}
          </p>
          <button type="button" className="button" onClick={() => go('b-inicio')}>
            Voltar ao início
          </button>
        </section>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */

type ShelfTab = 'explorar' | 'consultar' | 'livre' | 'evolucao'

function Shelf({ go }: { readonly go: Go }) {
  const { studyMap, snapshot } = useProto()
  const [tab, setTab] = useState<ShelfTab>('explorar')
  const [selected, setSelected] = useState<string | null>(null)
  const [queued, setQueued] = useState<string | null>(null)
  const tracks = catalog.tracks.filter((t) => catalog.competenciesByTrack.get(t.id)?.length)

  return (
    <div className={styles.shelf}>
      <TopBar go={go}>
        <nav className={styles.tabs} aria-label="Estante">
          {(
            [
              ['explorar', 'Explorar'],
              ['consultar', 'Consultar'],
              ['livre', 'Prática livre'],
              ['evolucao', 'Evolução'],
            ] as const
          ).map(([id, label]) => (
            <button key={id} type="button" data-active={tab === id} onClick={() => setTab(id)}>
              {label}
            </button>
          ))}
        </nav>
      </TopBar>

      <div className={styles.shelfBody} key={tab}>
        {tab === 'explorar' && (
          <div className={styles.shelves}>
            {queued && (
              <p className={styles.queued}>
                <Icon name="check" size={16} /> “{catalog.moduleById.get(queued)?.title}” entra no
                programa da próxima sessão.{' '}
                <button type="button" onClick={() => go('b-inicio')}>
                  Ver programa
                </button>
              </p>
            )}
            {catalog.courses.map((course) => (
              <section key={course.id} className={styles.course}>
                <h2 className={styles.h2}>{course.title}</h2>
                <ul className={styles.spines}>
                  {course.modules.map((module) => {
                    const status = studyMap.modules.get(module.id)?.status ?? 'new'
                    return (
                      <li key={module.id}>
                        <button
                          type="button"
                          className={styles.spine}
                          data-status={status}
                          onClick={() => setQueued(module.id)}
                          title="Pôr no programa da próxima sessão"
                        >
                          <span className={styles.spineLevel}>{module.level}</span>
                          <span className={styles.spineTitle}>{module.title}</span>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </section>
            ))}
            <p className={styles.legend}>
              <i data-status="completed" /> concluído <i data-status="in-progress" /> em andamento{' '}
              <i data-status="new" /> disponível <i data-status="advanced" /> mais adiante
            </p>
          </div>
        )}
        {tab === 'consultar' && (
          <div className={styles.narrow}>
            <Consult
              suggestions={['triade', 'campo-harmonico', 'intervalo', 'escala-maior']}
              selected={selected}
              onSelect={setSelected}
              autoFocus
            />
          </div>
        )}
        {tab === 'livre' && (
          <div className={styles.free}>
            <Bench />
            <h2 className={styles.h2}>Repertório</h2>
            <Repertoire />
          </div>
        )}
        {tab === 'evolucao' && (
          <div className={styles.evolution}>
            <section>
              <h2 className={styles.h2}>Diário</h2>
              <ul className={styles.journal}>
                {JOURNAL.map((entry) => (
                  <li key={entry.when}>
                    <span className={styles.movKicker}>
                      {entry.when} · {entry.minutes} min
                    </span>
                    <strong>{entry.did}</strong>
                    <p>{entry.note}</p>
                  </li>
                ))}
              </ul>
            </section>
            <section>
              <h2 className={styles.h2}>Duas semanas</h2>
              <PracticeStaff days={PRACTICE_DAYS} />
              <h2 className={styles.h2} style={{ marginTop: 'var(--space-6)' }}>
                Por área
              </h2>
              <ul className={styles.areas}>
                {tracks.map((track) => {
                  const state = snapshot.tracks.get(track.id)
                  const next = state?.next
                  return (
                    <li key={track.id}>
                      <LevelMeter
                        level={state?.level ?? 0}
                        next={next && next.total > 0 ? next.satisfied / next.total : 0}
                        size="sm"
                        label=""
                        empty={emptyLevels(track.id)}
                      />
                      <span>
                        <strong>{track.name}</strong> · {trackLevelLabel(state?.level ?? 0)}
                      </span>
                    </li>
                  )
                })}
              </ul>
              <p className={styles.where}>{whereIs(CURRENT_LESSON)}</p>
            </section>
          </div>
        )}
      </div>
    </div>
  )
}
