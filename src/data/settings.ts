import type { NoteNaming } from '@/domain/music'

export interface Settings {
  /** Como exibir nomes de notas: "Dó", "C" ou "Dó (C)". */
  readonly noteNaming: NoteNaming
  readonly soundEnabled: boolean
  /** Volume de 0 a 1. */
  readonly volume: number
  /** Objetivos de estudo: módulos que o aluno quer alcançar ("<curso>.<módulo>"). */
  readonly goals: readonly string[]
  /** Teclado MIDI: tocar o som do app nas notas recebidas (desligue se o teclado tem som próprio). */
  readonly midiSound: boolean
  /** Reconectar o teclado MIDI ao abrir o app (ligado depois da primeira conexão). */
  readonly midiAutoConnect: boolean
  /** Entrada MIDI escolhida; `null` = todas. */
  readonly midiDevice: string | null
}

export const DEFAULT_SETTINGS: Settings = {
  noteNaming: 'both',
  soundEnabled: true,
  volume: 0.8,
  goals: [],
  midiSound: true,
  midiAutoConnect: false,
  midiDevice: null,
}
