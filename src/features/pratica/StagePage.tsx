import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useParams } from 'react-router'
import { useSetlist, useSongs } from '@/data'
import { chroma, parseKey } from '@/domain/music'
import { chartChords, guessKey, parseChart, type Song } from '@/domain/practice'
import { Loading } from '@/ui/Page'
import { MetronomeControl } from '@/ui/music/MetronomeControl'
import { useDocumentTitle } from '@/ui/useDocumentTitle'
import { NotFoundPage } from '../NotFoundPage.tsx'
import { ChartView } from './ChartView.tsx'
import { keyLabel } from './keyLabel.ts'
import { practicePaths } from './paths.ts'
import styles from './Stage.module.css'

const SIZES = ['md', 'lg', 'xl'] as const

/** Tom de origem da cifra: o da música ou o reconhecido pelos acordes. */
function sourceKey(song: Song): string | null {
  if (song.key) return song.key
  return song.chart ? guessKey(chartChords(parseChart(song.chart))) : null
}

/** Semitons do tom de origem até o tom de hoje, pelo caminho mais curto (−5 a +6). */
function semitonesBetween(from: string, to: string): number {
  const diff = (chroma(parseKey(to).tonic) - chroma(parseKey(from).tonic) + 12) % 12
  return diff > 6 ? diff - 12 : diff
}

/** Mantém a tela acesa enquanto o modo palco está aberto (onde o navegador permite). */
function useWakeLock() {
  useEffect(() => {
    let lock: { release: () => Promise<void> } | null = null
    let cancelled = false
    const request = () => {
      const nav = navigator as Navigator & {
        wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> }
      }
      nav.wakeLock?.request('screen').then(
        (l) => {
          if (cancelled) void l.release()
          else lock = l
        },
        () => {},
      )
    }
    request()
    const onVisible = () => document.visibilityState === 'visible' && request()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', onVisible)
      void lock?.release().catch(() => {})
    }
  }, [])
}

/** Modo palco: uma música por tela, no tom do dia, com timbre e transição à vista. */
export function StagePage() {
  const { setlistId = '' } = useParams()
  const setlist = useSetlist(setlistId)
  const songs = useSongs()
  const [index, setIndex] = useState(0)
  const [size, setSize] = useState<(typeof SIZES)[number]>('lg')
  const [degrees, setDegrees] = useState(false)
  const [metronome, setMetronome] = useState(false)
  const stage = useRef<HTMLDivElement>(null)
  useDocumentTitle(setlist ? `Palco · ${setlist.title}` : 'Palco')
  useWakeLock()

  const total = setlist?.items.length ?? 0
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return
      // Pedais de virar página costumam enviar setas ou Page Up/Down.
      if (['ArrowRight', 'PageDown', ' '].includes(event.key)) {
        event.preventDefault()
        setIndex((i) => Math.min(total - 1, i + 1))
      } else if (['ArrowLeft', 'PageUp'].includes(event.key)) {
        event.preventDefault()
        setIndex((i) => Math.max(0, i - 1))
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [total])

  if (setlist === undefined || songs === undefined) return <Loading />
  if (setlist === null) return <NotFoundPage />

  const byId = new Map(songs.map((s) => [s.id, s]))
  const item = setlist.items[index]
  const song = item ? byId.get(item.songId) : undefined
  const nextItem = setlist.items[index + 1]
  const nextSong = nextItem ? byId.get(nextItem.songId) : undefined
  const from = song ? sourceKey(song) : null
  const today = item?.key ?? song?.key ?? from
  const semitones = from && today ? semitonesBetween(from, today) : 0

  // No corpo do documento: a animação de entrada das páginas prenderia o `position: fixed`.
  return createPortal(
    <div ref={stage} className={styles.stage}>
      <header className={styles.bar}>
        <Link to={practicePaths.setlist(setlist.id)} className={styles.exit}>
          ← Sair
        </Link>
        <span className={styles.position} aria-label="Posição">
          {total === 0 ? '0' : index + 1} / {total}
        </span>
        <span className={styles.tools}>
          <button
            type="button"
            className="button ghost sm"
            aria-label="Diminuir letra"
            disabled={size === SIZES[0]}
            onClick={() => setSize(SIZES[Math.max(0, SIZES.indexOf(size) - 1)] ?? 'md')}
          >
            A−
          </button>
          <button
            type="button"
            className="button ghost sm"
            aria-label="Aumentar letra"
            disabled={size === SIZES[SIZES.length - 1]}
            onClick={() =>
              setSize(SIZES[Math.min(SIZES.length - 1, SIZES.indexOf(size) + 1)] ?? 'xl')
            }
          >
            A+
          </button>
          <button
            type="button"
            className="button ghost sm"
            aria-pressed={degrees}
            onClick={() => setDegrees((d) => !d)}
          >
            Graus
          </button>
          <button
            type="button"
            className="button ghost sm"
            aria-pressed={metronome}
            onClick={() => setMetronome((m) => !m)}
          >
            Metrônomo
          </button>
          <button
            type="button"
            className="button ghost sm"
            onClick={() => {
              if (document.fullscreenElement) void document.exitFullscreen()
              else void stage.current?.requestFullscreen?.().catch(() => {})
            }}
          >
            Tela cheia
          </button>
        </span>
      </header>

      {!item ? (
        <p className={styles.empty}>Esta lista ainda não tem músicas.</p>
      ) : (
        <main className={styles.body}>
          <div className={styles.titleRow}>
            <h1 className={styles.title}>{song?.title ?? 'Música removida do repertório'}</h1>
            {today && (
              <span className={styles.key}>
                Tom {keyLabel(today)}
                {from && today !== from && (
                  <span className={styles.keyFrom}> (original {keyLabel(from)})</span>
                )}
              </span>
            )}
            {song?.bpm && <span className={styles.bpm}>{song.bpm} bpm</span>}
          </div>

          {(item.sound || item.note) && (
            <div className={styles.cues}>
              {item.sound && (
                <p>
                  <span className={styles.cueLabel}>Timbre</span> {item.sound}
                </p>
              )}
              {item.note && (
                <p>
                  <span className={styles.cueLabel}>Combinados</span> {item.note}
                </p>
              )}
            </div>
          )}

          {metronome && (
            <div className={styles.metronome}>
              <MetronomeControl key={song?.id} initialBpm={song?.bpm ?? 80} />
            </div>
          )}

          {song?.chart && from ? (
            <ChartView
              text={song.chart}
              keyName={from}
              semitones={semitones}
              degrees={degrees}
              size={size}
            />
          ) : (
            <p className={styles.empty}>
              Sem cifra.{' '}
              {song && (
                <Link to={practicePaths.song(song.id)}>Cole a cifra na página da música.</Link>
              )}
            </p>
          )}
          {song?.notes && <p className={styles.songNotes}>{song.notes}</p>}
        </main>
      )}

      <footer className={styles.footer}>
        <button
          type="button"
          className="button"
          disabled={index === 0}
          onClick={() => setIndex((i) => i - 1)}
        >
          ← Anterior
        </button>
        <span className={styles.next} aria-live="polite">
          {nextItem ? (
            <>
              A seguir: <strong>{nextSong?.title ?? '—'}</strong>
              {(nextItem.key ?? nextSong?.key) &&
                ` · ${keyLabel(nextItem.key ?? nextSong?.key ?? '')}`}
            </>
          ) : (
            'Última música'
          )}
        </span>
        <button
          type="button"
          className="button primary"
          disabled={index >= total - 1}
          onClick={() => setIndex((i) => i + 1)}
        >
          Próxima →
        </button>
      </footer>
    </div>,
    document.body,
  )
}
