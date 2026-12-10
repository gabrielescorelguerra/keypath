import { registerPlugin, type PluginListenerHandle } from '@capacitor/core'

/**
 * Teclado MIDI no app Android. O WebView não tem Web MIDI; o plugin nativo `KeyPathMidi`
 * (android/app/.../MidiPlugin.java) entrega os bytes crus, e aqui eles ganham a forma de um
 * `MIDIAccess` — assim o resto do app não sabe a diferença.
 */

interface NativeDevice {
  readonly id: string
  readonly name: string
  readonly manufacturer: string
}

interface KeyPathMidiPlugin {
  isAvailable(): Promise<{ available: boolean }>
  start(): Promise<{ devices: NativeDevice[] }>
  addListener(
    event: 'devices',
    listener: (event: { devices: NativeDevice[] }) => void,
  ): Promise<PluginListenerHandle>
  addListener(
    event: 'message',
    listener: (event: { id: string; data: number[] }) => void,
  ): Promise<PluginListenerHandle>
}

/** Bytes de dados de cada comando de canal (0x80–0xE0). */
const DATA_LENGTH: Record<number, number> = {
  0x80: 2,
  0x90: 2,
  0xa0: 2,
  0xb0: 2,
  0xc0: 1,
  0xd0: 1,
  0xe0: 2,
}

/**
 * Separa um pacote de bytes MIDI em mensagens. O Android pode juntar várias num envio e usar
 * "running status" (repetir o comando sem reenviar o byte de status). Mensagens de sistema
 * (relógio, sysex) são descartadas — o app só usa notas e pedal.
 */
export function splitMidiBytes(bytes: readonly number[]): number[][] {
  const messages: number[][] = []
  let status: number | null = null
  let i = 0
  while (i < bytes.length) {
    const byte = bytes[i] ?? 0
    if (byte >= 0xf0) {
      // Sysex vai até 0xF7; os demais comandos de sistema são de tempo real ou curtos.
      if (byte === 0xf0) {
        while (i < bytes.length && bytes[i] !== 0xf7) i++
      }
      if (byte < 0xf8) status = null
      i++
      continue
    }
    if (byte >= 0x80) {
      status = byte
      i++
    }
    if (status === null) {
      i++
      continue
    }
    const length = DATA_LENGTH[status & 0xf0] ?? 0
    const data = bytes.slice(i, i + length)
    if (data.length < length || data.some((b) => b >= 0x80)) {
      i += Math.max(
        1,
        data.findIndex((b) => b >= 0x80),
      )
      continue
    }
    messages.push([status, ...data])
    i += length
  }
  return messages
}

interface FakeInput {
  readonly id: string
  name: string
  manufacturer: string
  state: 'connected' | 'disconnected'
  onmidimessage: ((event: { data: Uint8Array; timeStamp: number }) => void) | null
}

/** Pedido de acesso MIDI pela ponte nativa, no formato da Web MIDI API. */
export async function requestNativeMidi(): Promise<MIDIAccess> {
  const plugin = registerPlugin<KeyPathMidiPlugin>('KeyPathMidi')
  const { available } = await plugin.isAvailable()
  if (!available) throw new Error('MIDI indisponível neste aparelho')

  const inputs = new Map<string, FakeInput>()
  const access: { inputs: Map<string, FakeInput>; onstatechange: (() => void) | null } = {
    inputs,
    onstatechange: null,
  }
  const sync = (devices: readonly NativeDevice[]) => {
    const present = new Set(devices.map((d) => d.id))
    for (const device of devices) {
      const input = inputs.get(device.id)
      if (input) {
        input.state = 'connected'
        input.name = device.name
        input.manufacturer = device.manufacturer
      } else {
        inputs.set(device.id, { ...device, state: 'connected', onmidimessage: null })
      }
    }
    for (const input of inputs.values()) {
      if (!present.has(input.id)) input.state = 'disconnected'
    }
    access.onstatechange?.()
  }

  await plugin.addListener('devices', ({ devices }) => sync(devices))
  await plugin.addListener('message', ({ id, data }) => {
    const input = inputs.get(id)
    if (!input?.onmidimessage) return
    for (const message of splitMidiBytes(data)) {
      input.onmidimessage({ data: Uint8Array.from(message), timeStamp: performance.now() })
    }
  })
  const { devices } = await plugin.start()
  sync(devices)
  return access as unknown as MIDIAccess
}
