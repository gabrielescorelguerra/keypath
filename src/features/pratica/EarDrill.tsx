import { useEffect, useRef, useState } from 'react'
import { useAudio } from '@/audio'
import { DEFAULT_SETTINGS, useSettings } from '@/data'
import {
  chroma,
  formatPitchClass,
  matchesChord,
  prettyAccidentals,
  spellChroma,
} from '@/domain/music'
import {
  EAR_MODE_HINT,
  EAR_MODE_LABEL,
  earQuestion,
  type EarMode,
  type EarQuestion,
} from '@/domain/practice'
import { midiInput, useMidi } from '@/input'
import { Keyboard } from '@/ui/music/Keyboard'
import styles from './Treino.module.css'

const MODES = Object.keys(EAR_MODE_LABEL) as EarMode[]

/** Tirar de ouvido: o app toca, você responde tocando (MIDI) ou clicando na tela. */
export function EarDrill() {
  const naming = (useSettings() ?? DEFAULT_SETTINGS).noteNaming
  const { player } = useAudio()
  const midi = useMidi()
  const live = midi.status === 'ready'
  const [mode, setMode] = useState<EarMode>('interval')
  const [hard, setHard] = useState(false)
  const [question, setQuestion] = useState<EarQuestion | null>(null)
  const [step, setStep] = useState(0)
  const [misses, setMisses] = useState(0)
  const [revealed, setRevealed] = useState(false)
  const [feedback, setFeedback] = useState<string | null>(null)
  const [selected, setSelected] = useState<ReadonlySet<number>>(new Set())
  const [score, setScore] = useState({ right: 0, total: 0 })
  const armed = useRef(true)

  const current = question?.steps[step]
  const done = question !== null && step >= question.steps.length

  function listen(q: EarQuestion | null = question) {
    if (!q) return
    if (q.together) {
      player.playEvents([{ midis: q.audio[0] ?? [], at: 0, seconds: 1.8 }])
      return
    }
    const gap = q.mode === 'progression' ? 1.1 : 0.75
    player.playEvents(q.audio.map((midis, i) => ({ midis, at: i * gap, seconds: gap * 0.95 })))
  }

  function next() {
    const q = earQuestion(mode, hard)
    setQuestion(q)
    setStep(0)
    setMisses(0)
    setRevealed(false)
    setFeedback(null)
    setSelected(new Set())
    armed.current = true
    listen(q)
  }

  function advance(total: number) {
    const following = step + 1
    setStep(following)
    setSelected(new Set())
    setFeedback(null)
    if (following >= total) {
      setScore((s) => ({
        right: s.right + (misses === 0 && !revealed ? 1 : 0),
        total: s.total + 1,
      }))
      setFeedback(misses === 0 ? '✓ Certo de primeira!' : '✓ Certo!')
    }
  }

  function miss(text: string) {
    setMisses((m) => m + 1)
    setFeedback(text)
  }

  function answerNote(midiNote: number) {
    if (!question || !current || current.kind !== 'note' || done) return
    if (midiNote % 12 === current.pitchClass) advance(question.steps.length)
    else miss(`${formatPitchClass(spellChroma(midiNote % 12), naming)} não é. Ouça de novo.`)
  }

  // Notas do teclado MIDI.
  useEffect(
    () => midiInput.onNote((event) => event.on && answerNote(event.midi)),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reinscreve a cada passo
    [question, step, misses],
  )

  // Acordes do teclado MIDI: acertou, avança (só de novo depois de mudar as mãos).
  const hit = live && current?.kind === 'chord' && !done && matchesChord(midi.held, current.chord)
  useEffect(() => {
    if (!hit) {
      armed.current = true
      return
    }
    if (!armed.current || !question) return
    armed.current = false
    advance(question.steps.length)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- só reage ao acerto
  }, [hit])

  function checkChord() {
    if (!question || current?.kind !== 'chord') return
    if (matchesChord(selected, current.chord)) {
      advance(question.steps.length)
      return
    }
    const wanted = new Set(current.chord.notes.map(chroma))
    const played = new Set([...selected].map((m) => m % 12))
    const extra = [...played].filter((c) => !wanted.has(c)).length
    const missing = [...wanted].filter((c) => !played.has(c)).length
    miss(
      `Ainda não: ${missing ? `falta${missing > 1 ? 'm' : ''} ${missing} nota${missing > 1 ? 's' : ''}` : ''}${missing && extra ? ', ' : ''}${extra ? `sobra${extra > 1 ? 'm' : ''} ${extra}` : ''}.`,
    )
  }

  return (
    <section className={`panel ${styles.drill}`} aria-labelledby="tirar-de-ouvido">
      <h2 id="tirar-de-ouvido" className={styles.drillTitle}>
        Tirar de ouvido
      </h2>
      <p className="muted small">{EAR_MODE_HINT[mode]}</p>

      <div className={styles.setup}>
        <label>
          <span>O que ouvir</span>
          <select
            className="select"
            value={mode}
            onChange={(event) => {
              setMode(event.target.value as EarMode)
              setQuestion(null)
            }}
          >
            {MODES.map((m) => (
              <option key={m} value={m}>
                {EAR_MODE_LABEL[m]}
              </option>
            ))}
          </select>
        </label>
        <label className={styles.inline}>
          <input
            type="checkbox"
            checked={hard}
            onChange={(event) => setHard(event.target.checked)}
          />
          <span>Mais difícil</span>
        </label>
        <button type="button" className="button primary" onClick={next}>
          {question ? 'Próxima' : 'Começar'}
        </button>
        {score.total > 0 && (
          <span className="small muted num" aria-label="Placar">
            {score.right} de {score.total} de primeira
          </span>
        )}
      </div>

      {question && (
        <div className={styles.round}>
          <p className={styles.given}>{question.given}</p>
          <ol className={styles.route} aria-label="Resposta">
            {question.steps.map((s, i) => (
              <li key={i} data-state={i < step ? 'done' : i === step ? 'next' : 'todo'}>
                {i < step || revealed ? prettyAccidentals(s.label) : '?'}
              </li>
            ))}
          </ol>
          <Keyboard
            notes={[]}
            naming={naming}
            pressed={live ? undefined : selected}
            onPress={
              live || done
                ? undefined
                : (m) => {
                    if (current?.kind === 'note') {
                      answerNote(m)
                      return
                    }
                    setFeedback(null)
                    setSelected((s) => {
                      const nextSet = new Set(s)
                      if (nextSet.has(m)) nextSet.delete(m)
                      else nextSet.add(m)
                      return nextSet
                    })
                  }
            }
          />
          {feedback && (
            <p className={done ? styles.success : styles.feedback} role="status">
              {feedback}
            </p>
          )}
          <div className={styles.actions}>
            <button type="button" className="button ghost sm" onClick={() => listen()}>
              Ouvir de novo
            </button>
            {!live && current?.kind === 'chord' && !done && (
              <button
                type="button"
                className="button primary sm"
                disabled={selected.size === 0}
                onClick={checkChord}
              >
                Conferir
              </button>
            )}
            {!done && !revealed && (
              <button type="button" className="button ghost sm" onClick={() => setRevealed(true)}>
                Mostrar a resposta
              </button>
            )}
          </div>
          <p className="xsmall faint">
            {live
              ? 'Responda tocando no seu teclado.'
              : current?.kind === 'chord'
                ? 'Clique nas teclas para marcar o acorde e confira.'
                : 'Clique na tecla da nota que você ouviu.'}
          </p>
        </div>
      )}
    </section>
  )
}
