import { useState } from 'react'
import { audioPlayer } from '@/audio'
import { Icon, type IconName } from '@/ui/Icon'
import { ChordsBlock, ScaleBlock } from '@/ui/music/MusicBlocks'
import { REPERTOIRE } from '../mock.ts'
import { ChordChallenge } from './Pieces.tsx'
import styles from './bench.module.css'

type ToolId = 'acordes' | 'ouvido' | 'escalas' | 'gravar'

const TOOLS: readonly {
  readonly id: ToolId
  readonly icon: IconName
  readonly title: string
  readonly hint: string
  readonly last: string
}[] = [
  {
    id: 'acordes',
    icon: 'practice',
    title: 'Desafio de acordes',
    hint: 'Aparece a cifra, você toca.',
    last: 'Último: 10 em 41 s',
  },
  {
    id: 'ouvido',
    icon: 'note',
    title: 'Tirar de ouvido',
    hint: 'Ouça dois sons e diga o intervalo.',
    last: 'Último: 7 de 10',
  },
  {
    id: 'escalas',
    icon: 'track',
    title: 'Escalas nota a nota',
    hint: 'Suba e desça; o app confere.',
    last: 'Último: Ré maior, 0 erros',
  },
  {
    id: 'gravar',
    icon: 'dot',
    title: 'Gravar a si mesmo',
    hint: 'Toque, ouça de volta, guarde.',
    last: '3 gravações',
  },
]

const INTERVALS = [
  { name: 'Terça menor', semitones: 3 },
  { name: 'Terça maior', semitones: 4 },
  { name: 'Quarta justa', semitones: 5 },
  { name: 'Quinta justa', semitones: 7 },
] as const

export function EarMini() {
  const [target, setTarget] = useState(() => Math.floor(Math.random() * INTERVALS.length))
  const [picked, setPicked] = useState<number | null>(null)
  const [score, setScore] = useState({ right: 0, total: 0 })
  const interval = INTERVALS[target] ?? INTERVALS[0]
  const play = () => audioPlayer.playSequence([[60], [60 + interval.semitones]], 0.7)
  return (
    <div className={styles.ear}>
      <div className={styles.earHead}>
        <button type="button" className="button primary" onClick={play}>
          <Icon name="play" size={16} /> Ouvir
        </button>
        <span className={styles.muted}>
          {score.right} de {score.total} nesta rodada
        </span>
      </div>
      <div className={styles.earOptions}>
        {INTERVALS.map((option, i) => (
          <button
            key={option.name}
            type="button"
            disabled={picked !== null}
            data-state={
              picked === null
                ? undefined
                : i === target
                  ? 'right'
                  : i === picked
                    ? 'wrong'
                    : undefined
            }
            onClick={() => {
              setPicked(i)
              setScore((s) => ({ right: s.right + (i === target ? 1 : 0), total: s.total + 1 }))
            }}
          >
            {option.name}
          </button>
        ))}
      </div>
      {picked !== null && (
        <button
          type="button"
          className="button sm"
          onClick={() => {
            setPicked(null)
            setTarget(Math.floor(Math.random() * INTERVALS.length))
          }}
        >
          Próximo
        </button>
      )}
    </div>
  )
}

function RecorderMini() {
  const [recording, setRecording] = useState(false)
  return (
    <div className={styles.recorder}>
      <button
        type="button"
        className={styles.recButton}
        data-on={recording}
        onClick={() => setRecording((r) => !r)}
      >
        <span />
        {recording ? 'Parar' : 'Gravar'}
      </button>
      <div className={styles.wave} data-on={recording} aria-hidden="true">
        {Array.from({ length: 48 }, (_, i) => (
          <span key={i} style={{ animationDelay: `${(i % 12) * 70}ms` }} />
        ))}
      </div>
      <p className={styles.muted}>
        No app real, grava as notas do teclado MIDI e salva na música do repertório.
      </p>
    </div>
  )
}

/** A bancada: as ferramentas de treino lado a lado; a escolhida abre na largura toda. */
export function Bench() {
  const [open, setOpen] = useState<ToolId | null>(null)
  const tool = TOOLS.find((t) => t.id === open)
  return (
    <div className={styles.bench}>
      <ul className={styles.tools}>
        {TOOLS.map((t) => (
          <li key={t.id}>
            <button
              type="button"
              className={styles.tool}
              data-active={open === t.id}
              aria-expanded={open === t.id}
              onClick={() => setOpen(open === t.id ? null : t.id)}
            >
              <Icon name={t.icon} size={20} />
              <strong>{t.title}</strong>
              <span>{t.hint}</span>
              <em>{t.last}</em>
            </button>
          </li>
        ))}
      </ul>
      {tool && (
        <section className={styles.toolPanel} aria-label={tool.title}>
          {tool.id === 'acordes' && <ChordChallenge count={5} />}
          {tool.id === 'ouvido' && <EarMini />}
          {tool.id === 'escalas' && <ScaleBlock root="D" type="major" />}
          {tool.id === 'gravar' && <RecorderMini />}
        </section>
      )}
    </div>
  )
}

const STATUS_LABEL = { aprendendo: 'Aprendendo', polindo: 'Polindo', pronta: 'Pronta' } as const

/** Repertório: cada música abre a cifra com os graus, sem trocar de página. */
export function Repertoire({ compact = false }: { readonly compact?: boolean }) {
  const [open, setOpen] = useState<string | null>(null)
  return (
    <ul className={styles.songs} data-compact={compact}>
      {REPERTOIRE.map((song) => (
        <li key={song.title} className={styles.song} data-open={open === song.title}>
          <button
            type="button"
            className={styles.songHead}
            aria-expanded={open === song.title}
            onClick={() => setOpen(open === song.title ? null : song.title)}
          >
            <span className={styles.songTitle}>
              <strong>{song.title}</strong>
              <span>{song.artist}</span>
            </span>
            <span className={styles.songKey}>Tom {song.key}</span>
            <span className={styles.songStatus} data-status={song.status}>
              {STATUS_LABEL[song.status]}
            </span>
          </button>
          {open === song.title && (
            <div className={styles.songBody}>
              <ChordsBlock symbols={song.chords} keyName={song.key} />
              <div className={styles.songActions}>
                <button type="button" className="button sm">
                  Transpor
                </button>
                <button type="button" className="button sm">
                  Modo palco
                </button>
                <button type="button" className="button sm ghost">
                  Gravar esta música
                </button>
              </div>
            </div>
          )}
        </li>
      ))}
    </ul>
  )
}
