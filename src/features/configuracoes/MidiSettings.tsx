import { useState } from 'react'
import { Link } from 'react-router'
import { updateSettings, type Settings } from '@/data'
import { midiInput, useMidi } from '@/input'
import { MidiMonitor } from '@/ui/music/MidiMonitor'
import styles from './SettingsPage.module.css'

const STATUS_TEXT = {
  unsupported: 'Este navegador não oferece MIDI.',
  idle: 'Desconectado.',
  requesting: 'Pedindo permissão ao navegador…',
  denied: 'O navegador recusou o acesso ao MIDI.',
  ready: 'Conectado.',
} as const

/** Configurações do teclado MIDI: conectar, escolher o teclado, som e teste ao vivo. */
export function MidiSettings({ settings }: { readonly settings: Settings }) {
  const midi = useMidi()
  const [busy, setBusy] = useState(false)

  async function connect() {
    setBusy(true)
    const status = await midiInput.connect()
    setBusy(false)
    if (status === 'ready') await updateSettings({ midiAutoConnect: true })
  }

  function disconnect() {
    midiInput.disconnect()
    void updateSettings({ midiAutoConnect: false })
  }

  return (
    <div className={`panel ${styles.controls}`}>
      <p className={styles.midiStatus} data-status={midi.status}>
        <span className={styles.midiDot} aria-hidden="true" />
        {STATUS_TEXT[midi.status]}
        {midi.status === 'ready' &&
          (midi.devices.length === 0
            ? ' Nenhum teclado encontrado — ligue o cabo e o teclado.'
            : ` ${midi.devices.length === 1 ? 'Teclado' : 'Teclados'}: ${midi.devices.map((d) => d.name).join(', ')}.`)}
      </p>

      {midi.status === 'unsupported' && (
        <p className="small muted">
          Use o Chrome ou o Edge no computador, ou o Chrome no Android (com adaptador OTG). Safari,
          iPhone e iPad não oferecem MIDI no navegador.
        </p>
      )}

      {midi.status === 'denied' && (
        <p className="small muted">
          Libere o acesso clicando no ícone à esquerda do endereço do site (cadeado ou ajustes), em
          “Dispositivos MIDI”, e tente de novo.
        </p>
      )}

      {(midi.status === 'idle' || midi.status === 'denied' || midi.status === 'requesting') && (
        <div>
          <button
            type="button"
            className="button primary"
            disabled={busy || midi.status === 'requesting'}
            onClick={() => void connect()}
          >
            Conectar teclado MIDI
          </button>
        </div>
      )}

      {midi.status === 'ready' && (
        <>
          {midi.devices.length > 1 && (
            <label className={styles.volume}>
              <span>Ouvir</span>
              <select
                className="select"
                value={settings.midiDevice ?? ''}
                onChange={(event) =>
                  void updateSettings({ midiDevice: event.target.value || null })
                }
              >
                <option value="">Todos os teclados</option>
                {midi.devices.map((device) => (
                  <option key={device.id} value={device.id}>
                    {device.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label className={styles.switchRow}>
            <input
              type="checkbox"
              checked={settings.midiSound}
              onChange={(event) => void updateSettings({ midiSound: event.target.checked })}
            />
            <span>
              Tocar o som do app quando eu tocar
              <span className={`xsmall faint ${styles.switchHint}`}>
                Desligue se o seu teclado tem som próprio, para não ouvir em dobro.
              </span>
            </span>
          </label>
          <MidiMonitor />
          <p className="small">
            Para treinar acordes e escalas conferidos pelo app, vá ao{' '}
            <Link to="/pratica/treino">Treino no teclado</Link>.
          </p>
          <div>
            <button type="button" className="button ghost sm" onClick={disconnect}>
              Desconectar
            </button>
          </div>
        </>
      )}

      <details className={styles.midiHelp}>
        <summary>Como ligar o teclado no computador ou no celular</summary>
        <ol>
          <li>
            <strong>Teclado com USB</strong> (porta “USB to Host”, quadrada ou USB-C): um cabo USB
            direto no computador basta. Não precisa de driver na maioria dos modelos.
          </li>
          <li>
            <strong>Teclado só com MIDI OUT</strong> (conector redondo de 5 pinos): use uma
            interface USB-MIDI, ligando o MIDI OUT do teclado à entrada (IN) da interface.
          </li>
          <li>
            <strong>Android:</strong> um adaptador OTG (USB-C ou micro-USB para USB) entre o celular
            e o cabo do teclado, no Chrome.
          </li>
          <li>
            Ligue o teclado <strong>antes</strong> de abrir esta página; se ele não aparecer,
            desconecte e conecte o cabo de novo.
          </li>
        </ol>
      </details>
    </div>
  )
}
