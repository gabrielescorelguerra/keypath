import { useMemo } from 'react'
import { parseChart, renderChart } from '@/domain/practice'
import styles from './Chart.module.css'

/**
 * Cifra renderizada: transposta (`semitones`) ou em graus (`degrees`). As linhas
 * de acordes ficam destacadas e em fonte de largura fixa, para os acordes
 * continuarem acima das sílabas.
 */
export function ChartView({
  text,
  keyName,
  semitones = 0,
  degrees = false,
  size = 'md',
}: {
  readonly text: string
  readonly keyName: string
  readonly semitones?: number
  readonly degrees?: boolean
  readonly size?: 'md' | 'lg' | 'xl'
}) {
  const lines = useMemo(
    () => renderChart(parseChart(text), { key: keyName, semitones, degrees }),
    [text, keyName, semitones, degrees],
  )
  return (
    <pre className={styles.chart} data-size={size} aria-label="Cifra formatada">
      {lines.map((line, i) => (
        <span key={i} className={line.chords ? styles.chordLine : styles.lyricLine}>
          {line.chords ? line.text : highlightInline(line.text)}
          {'\n'}
        </span>
      ))}
    </pre>
  )
}

/** Destaca os acordes entre colchetes no meio da letra. */
function highlightInline(text: string) {
  return text.split(/(\[[^\]]+\])/g).map((part, i) =>
    part.startsWith('[') && part.endsWith(']') ? (
      <b key={i} className={styles.inlineChord}>
        {part.slice(1, -1)}
      </b>
    ) : (
      part
    ),
  )
}
