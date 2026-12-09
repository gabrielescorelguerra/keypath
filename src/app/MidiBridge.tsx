import { useEffect, useRef } from 'react'
import { audioPlayer } from '@/audio'
import { DEFAULT_SETTINGS, useSettings } from '@/data'
import { midiInput } from '@/input'

/**
 * Liga o teclado MIDI ao app: reconecta ao abrir (se o usuário já conectou antes),
 * segue o teclado escolhido nas configurações e toca o som das notas recebidas,
 * respeitando o pedal de sustentação. Não desenha nada.
 */
export function MidiBridge() {
  const settings = useSettings()
  const loaded = settings !== undefined
  const { midiAutoConnect, midiDevice, midiSound, soundEnabled } = settings ?? DEFAULT_SETTINGS
  const audible = soundEnabled && midiSound
  const sustained = useRef(new Set<number>())

  useEffect(() => {
    if (loaded && midiAutoConnect) void midiInput.connect()
  }, [loaded, midiAutoConnect])

  useEffect(() => {
    if (midiInput.getState().deviceId !== midiDevice) midiInput.selectDevice(midiDevice)
  }, [midiDevice])

  useEffect(() => {
    if (!audible) return
    const pedal = sustained.current
    const offNote = midiInput.onNote((event) => {
      if (event.on) {
        pedal.delete(event.midi)
        audioPlayer.noteOn(event.midi, event.velocity)
      } else if (midiInput.getState().sustain) {
        pedal.add(event.midi)
      } else {
        audioPlayer.noteOff(event.midi)
      }
    })
    const offPedal = midiInput.onPedal((down) => {
      if (down) return
      for (const midi of pedal) audioPlayer.noteOff(midi)
      pedal.clear()
    })
    return () => {
      offNote()
      offPedal()
      for (const midi of midiInput.getState().held) audioPlayer.noteOff(midi)
      for (const midi of pedal) audioPlayer.noteOff(midi)
      pedal.clear()
    }
  }, [audible])

  return null
}
