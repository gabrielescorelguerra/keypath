/**
 * Entrada de teclado MIDI (Web MIDI API) — a fonte `NoteInput` prevista na
 * arquitetura (docs/arquitetura.md, seção 8). Funciona no Chrome, no Edge e no
 * Firefox; no Safari e no iOS o navegador não oferece Web MIDI e o estado fica
 * "unsupported". No app Android, as notas chegam pela ponte nativa (nativeMidi.ts).
 */

import { isNativeApp } from '@/platform/native'
import { requestNativeMidi } from './nativeMidi.ts'

/** Um evento de nota: tecla pressionada (on) ou solta (off). */
export interface NoteInputEvent {
  readonly midi: number
  /** 1–127 ao pressionar; 0 ao soltar. */
  readonly velocity: number
  readonly on: boolean
  /** performance.now() do evento. */
  readonly time: number
}

export type MidiStatus = 'unsupported' | 'idle' | 'requesting' | 'denied' | 'ready'

export interface MidiDevice {
  readonly id: string
  readonly name: string
  readonly manufacturer: string
}

export interface MidiState {
  readonly status: MidiStatus
  /** Teclados (entradas MIDI) conectados agora. */
  readonly devices: readonly MidiDevice[]
  /** Entrada ouvida; `null` = todas. */
  readonly deviceId: string | null
  /** Teclas pressionadas neste momento. */
  readonly held: ReadonlySet<number>
  /** Pedal de sustentação (CC 64) abaixado. */
  readonly sustain: boolean
}

type RequestAccess = (options?: MIDIOptions) => Promise<MIDIAccess>
type Listener = () => void
type NoteListener = (event: NoteInputEvent) => void
type PedalListener = (down: boolean) => void

/** Interpreta uma mensagem MIDI crua; só notas e pedal de sustentação interessam. */
export function parseMidiMessage(data: Uint8Array | readonly number[]):
  | {
      readonly kind: 'note'
      readonly midi: number
      readonly velocity: number
      readonly on: boolean
    }
  | { readonly kind: 'sustain'; readonly down: boolean }
  | null {
  const status = data[0]
  if (status === undefined || status >= 0xf0) return null // relógio, active sensing, sysex
  const command = status & 0xf0
  const a = data[1] ?? 0
  const b = data[2] ?? 0
  if (command === 0x90) return { kind: 'note', midi: a, velocity: b, on: b > 0 }
  if (command === 0x80) return { kind: 'note', midi: a, velocity: 0, on: false }
  if (command === 0xb0 && a === 64) return { kind: 'sustain', down: b >= 64 }
  return null
}

export class MidiInput {
  private access: MIDIAccess | null = null
  private state: MidiState
  private listeners = new Set<Listener>()
  private noteListeners = new Set<NoteListener>()
  private pedalListeners = new Set<PedalListener>()

  private readonly requestAccess: RequestAccess | null

  constructor(requestAccess: RequestAccess | null) {
    this.requestAccess = requestAccess
    this.state = {
      status: requestAccess ? 'idle' : 'unsupported',
      devices: [],
      deviceId: null,
      held: new Set(),
      sustain: false,
    }
  }

  getState = (): MidiState => this.state

  subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  /** Recebe cada nota tocada (pressionada ou solta). */
  onNote(listener: NoteListener): () => void {
    this.noteListeners.add(listener)
    return () => this.noteListeners.delete(listener)
  }

  onPedal(listener: PedalListener): () => void {
    this.pedalListeners.add(listener)
    return () => this.pedalListeners.delete(listener)
  }

  private set(patch: Partial<MidiState>) {
    this.state = { ...this.state, ...patch }
    for (const listener of this.listeners) listener()
  }

  /** Pede acesso ao MIDI (o navegador pode perguntar ao usuário) e começa a ouvir. */
  async connect(): Promise<MidiStatus> {
    if (!this.requestAccess) return 'unsupported'
    if (this.access) return this.state.status
    this.set({ status: 'requesting' })
    try {
      const access = await this.requestAccess({ sysex: false })
      this.access = access
      access.onstatechange = () => this.refresh()
      this.refresh()
      this.set({ status: 'ready' })
    } catch {
      this.set({ status: 'denied' })
    }
    return this.state.status
  }

  /** Para de ouvir e esquece o acesso. */
  disconnect() {
    if (this.access) {
      for (const input of this.access.inputs.values()) input.onmidimessage = null
      this.access.onstatechange = null
    }
    this.access = null
    this.set({
      status: this.requestAccess ? 'idle' : 'unsupported',
      devices: [],
      held: new Set(),
      sustain: false,
    })
  }

  /** Escolhe de qual teclado ouvir (`null` = todos). */
  selectDevice(deviceId: string | null) {
    this.set({ deviceId, held: new Set() })
    this.refresh()
  }

  private refresh() {
    const access = this.access
    if (!access) return
    const devices: MidiDevice[] = []
    for (const input of access.inputs.values()) {
      const connected = input.state !== 'disconnected'
      if (connected) {
        devices.push({
          id: input.id,
          name: input.name ?? 'Teclado MIDI',
          manufacturer: input.manufacturer ?? '',
        })
      }
      const listening =
        connected && (this.state.deviceId === null || input.id === this.state.deviceId)
      input.onmidimessage = listening ? (event) => this.receive(event) : null
    }
    this.set({ devices })
  }

  private receive(event: MIDIMessageEvent) {
    if (!event.data) return
    const message = parseMidiMessage(event.data)
    if (!message) return
    if (message.kind === 'sustain') {
      if (message.down !== this.state.sustain) {
        this.set({ sustain: message.down })
        for (const listener of this.pedalListeners) listener(message.down)
      }
      return
    }
    this.emit({
      midi: message.midi,
      velocity: message.velocity,
      on: message.on,
      time: event.timeStamp,
    })
  }

  /** Injeta um evento de nota (usado também pelos testes). */
  emit(event: NoteInputEvent) {
    const held = new Set(this.state.held)
    if (event.on) held.add(event.midi)
    else held.delete(event.midi)
    this.set({ held })
    for (const listener of this.noteListeners) listener(event)
  }
}

const browserRequest: RequestAccess | null =
  typeof navigator !== 'undefined' && typeof navigator.requestMIDIAccess === 'function'
    ? (options) => navigator.requestMIDIAccess(options)
    : null

/** A entrada MIDI do app (uma só, compartilhada): Web MIDI ou, no app Android, a ponte nativa. */
export const midiInput = new MidiInput(
  browserRequest ?? (isNativeApp ? () => requestNativeMidi() : null),
)
