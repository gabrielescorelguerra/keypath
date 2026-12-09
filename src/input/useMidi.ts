import { useSyncExternalStore } from 'react'
import { midiInput, type MidiState } from './midi.ts'

/** Estado da entrada MIDI (status, teclados, teclas pressionadas), sempre atualizado. */
export function useMidi(): MidiState {
  return useSyncExternalStore(midiInput.subscribe, midiInput.getState, midiInput.getState)
}
