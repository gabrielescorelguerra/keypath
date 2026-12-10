import { useState } from 'react'
import { updateSong } from '@/data'
import {
  chartChords,
  guessKey,
  parseChart,
  renderChart,
  transposeKey,
  type Song,
} from '@/domain/practice'
import styles from './Chart.module.css'
import { ChartView } from './ChartView.tsx'
import { keyLabel } from './keyLabel.ts'

const PLACEHOLDER = `Cole a cifra aqui. Dois formatos funcionam:

G           D/F#
Graça excelsa, quão doce o som

ou acordes no meio da letra: [G]Graça ex[D/F#]celsa`

/** Cifra da música: colar, ver transposta ou em graus, e fixar um novo tom. */
export function ChartPanel({ song }: { readonly song: Song }) {
  const chart = song.chart ?? ''
  const [editing, setEditing] = useState(chart === '')
  const [draft, setDraft] = useState(chart)
  const [semitones, setSemitones] = useState(0)
  const [degrees, setDegrees] = useState(false)

  const detected = chart ? guessKey(chartChords(parseChart(chart))) : null
  const sourceKey = song.key ?? detected

  function save() {
    const text = draft.trimEnd()
    const guess = !song.key && text ? guessKey(chartChords(parseChart(text))) : null
    void updateSong(song.id, guess ? { chart: text, key: guess } : { chart: text })
    setEditing(false)
    setSemitones(0)
  }

  function applyKey() {
    if (!sourceKey) return
    const text = renderChart(parseChart(chart), { key: sourceKey, semitones })
      .map((line) => line.text)
      .join('\n')
    void updateSong(song.id, { chart: text, key: transposeKey(sourceKey, semitones) })
    setDraft(text)
    setSemitones(0)
  }

  if (editing) {
    return (
      <div className="stack">
        <label className="visually-hidden" htmlFor="cifra">
          Texto da cifra
        </label>
        <textarea
          id="cifra"
          className={`textarea ${styles.editor}`}
          value={draft}
          placeholder={PLACEHOLDER}
          spellCheck={false}
          onChange={(event) => setDraft(event.target.value)}
        />
        <div className={styles.toolbar}>
          <button type="button" className="button primary" onClick={save}>
            Salvar cifra
          </button>
          {chart && (
            <button
              type="button"
              className="button ghost"
              onClick={() => {
                setDraft(chart)
                setEditing(false)
              }}
            >
              Cancelar
            </button>
          )}
        </div>
      </div>
    )
  }

  if (!sourceKey) {
    return (
      <div className="stack">
        <p className="muted small">
          Não consegui reconhecer acordes nesta cifra. Confira o formato ou escolha o tom da música
          ao lado.
        </p>
        <button type="button" className="button" onClick={() => setEditing(true)}>
          Editar cifra
        </button>
      </div>
    )
  }

  const target = transposeKey(sourceKey, semitones)
  return (
    <div>
      <div className={styles.toolbar}>
        <span className={styles.keyBox} role="group" aria-label="Transpor">
          <button
            type="button"
            className="button ghost sm"
            aria-label="Meio tom abaixo"
            onClick={() => setSemitones((s) => s - 1)}
          >
            −½
          </button>
          <span className={styles.keyValue} aria-live="polite">
            {keyLabel(target)}
          </span>
          <button
            type="button"
            className="button ghost sm"
            aria-label="Meio tom acima"
            onClick={() => setSemitones((s) => s + 1)}
          >
            +½
          </button>
        </span>
        <button
          type="button"
          className="button ghost sm"
          aria-pressed={degrees}
          onClick={() => setDegrees((d) => !d)}
        >
          Ver em graus
        </button>
        {semitones !== 0 && (
          <>
            <button type="button" className="button ghost sm" onClick={() => setSemitones(0)}>
              Voltar ao tom original ({keyLabel(sourceKey)})
            </button>
            <button type="button" className="button sm" onClick={applyKey}>
              Salvar neste tom
            </button>
          </>
        )}
        <button type="button" className="button ghost sm" onClick={() => setEditing(true)}>
          Editar
        </button>
      </div>
      {!song.key && detected && (
        <p className="xsmall faint">Tom reconhecido pelos acordes: {keyLabel(detected)}.</p>
      )}
      <ChartView text={chart} keyName={sourceKey} semitones={semitones} degrees={degrees} />
    </div>
  )
}
