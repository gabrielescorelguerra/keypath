/**
 * Arquivo MIDI padrão (SMF): grava as notas tocadas num .mid de formato 0 e lê
 * arquivos de formato 0 ou 1 (notas e mudanças de andamento) para tocar de volta.
 */

/** Uma nota gravada, em segundos a partir do início. */
export interface RecordedNote {
  readonly midi: number
  readonly velocity: number
  readonly start: number
  readonly duration: number
}

const PPQ = 480

function varLength(value: number): number[] {
  let v = Math.max(0, Math.round(value))
  const bytes = [v & 0x7f]
  v >>= 7
  while (v > 0) {
    bytes.unshift((v & 0x7f) | 0x80)
    v >>= 7
  }
  return bytes
}

const u32 = (n: number) => [(n >>> 24) & 0xff, (n >>> 16) & 0xff, (n >>> 8) & 0xff, n & 0xff]
const u16 = (n: number) => [(n >>> 8) & 0xff, n & 0xff]
const ascii = (text: string) => [...text].map((c) => c.charCodeAt(0))

/** Gera um .mid (formato 0, um canal) com as notas; `bpm` só define a grade de compassos. */
export function encodeMidiFile(notes: readonly RecordedNote[], bpm = 120): Uint8Array<ArrayBuffer> {
  const ticksPerSecond = (PPQ * bpm) / 60
  const events = notes
    .flatMap((n) => [
      {
        tick: Math.round(n.start * ticksPerSecond),
        order: 1,
        bytes: [0x90, n.midi, Math.max(1, Math.min(127, n.velocity))],
      },
      {
        tick: Math.round((n.start + n.duration) * ticksPerSecond),
        order: 0,
        bytes: [0x80, n.midi, 0],
      },
    ])
    .sort((a, b) => a.tick - b.tick || a.order - b.order)
  const tempo = Math.round(60_000_000 / bpm)
  const track: number[] = [
    0,
    0xff,
    0x51,
    0x03,
    (tempo >> 16) & 0xff,
    (tempo >> 8) & 0xff,
    tempo & 0xff,
  ]
  let last = 0
  for (const event of events) {
    track.push(...varLength(event.tick - last), ...event.bytes)
    last = event.tick
  }
  track.push(0, 0xff, 0x2f, 0x00)
  return new Uint8Array([
    ...ascii('MThd'),
    ...u32(6),
    ...u16(0),
    ...u16(1),
    ...u16(PPQ),
    ...ascii('MTrk'),
    ...u32(track.length),
    ...track,
  ])
}

/** Lê um .mid e devolve as notas em segundos. Lança erro se o arquivo não for MIDI. */
export function decodeMidiFile(data: Uint8Array): readonly RecordedNote[] {
  let pos = 0
  const read = (n: number) => {
    const slice = data.subarray(pos, pos + n)
    pos += n
    return slice
  }
  const text = (n: number) => String.fromCharCode(...read(n))
  const num = (n: number) => read(n).reduce((v, b) => v * 256 + b, 0)
  const vlq = () => {
    let value = 0
    for (let i = 0; i < 4; i++) {
      const byte = data[pos++] ?? 0
      value = (value << 7) | (byte & 0x7f)
      if (!(byte & 0x80)) break
    }
    return value
  }

  if (text(4) !== 'MThd') throw new Error('Não é um arquivo MIDI.')
  const headerLength = num(4)
  num(2) // formato
  const tracks = num(2)
  const division = num(2)
  pos += headerLength - 6
  if (division & 0x8000) throw new Error('Arquivo MIDI com tempo em SMPTE não é suportado.')

  type Raw = {
    tick: number
    kind: 'on' | 'off' | 'tempo'
    midi: number
    velocity: number
    tempo: number
  }
  const raw: Raw[] = []
  for (let t = 0; t < tracks && pos < data.length; t++) {
    if (text(4) !== 'MTrk') throw new Error('Trilha MIDI inválida.')
    const end = pos + num(4)
    let tick = 0
    let status = 0
    while (pos < end) {
      tick += vlq()
      let byte = data[pos] ?? 0
      if (byte & 0x80) {
        status = byte
        pos++
      } else {
        byte = status // running status
      }
      if (status === 0xff) {
        const type = data[pos++] ?? 0
        const length = vlq()
        if (type === 0x51 && length === 3) {
          raw.push({ tick, kind: 'tempo', midi: 0, velocity: 0, tempo: num(3) })
        } else {
          pos += length
        }
      } else if (status === 0xf0 || status === 0xf7) {
        pos += vlq()
      } else {
        const command = status & 0xf0
        const a = data[pos++] ?? 0
        const b = command === 0xc0 || command === 0xd0 ? 0 : (data[pos++] ?? 0)
        if (command === 0x90 && b > 0)
          raw.push({ tick, kind: 'on', midi: a, velocity: b, tempo: 0 })
        else if (command === 0x80 || (command === 0x90 && b === 0)) {
          raw.push({ tick, kind: 'off', midi: a, velocity: 0, tempo: 0 })
        }
      }
    }
    pos = end
  }

  raw.sort((a, b) => a.tick - b.tick || (a.kind === 'tempo' ? -1 : 0))
  let tempo = 500_000 // 120 bpm
  let lastTick = 0
  let seconds = 0
  const open = new Map<number, { start: number; velocity: number }[]>()
  const notes: RecordedNote[] = []
  for (const event of raw) {
    seconds += ((event.tick - lastTick) * tempo) / (division * 1_000_000)
    lastTick = event.tick
    if (event.kind === 'tempo') {
      tempo = event.tempo
    } else if (event.kind === 'on') {
      const stack = open.get(event.midi) ?? []
      stack.push({ start: seconds, velocity: event.velocity })
      open.set(event.midi, stack)
    } else {
      const started = open.get(event.midi)?.shift()
      if (started) {
        notes.push({
          midi: event.midi,
          velocity: started.velocity,
          start: started.start,
          duration: Math.max(0.05, seconds - started.start),
        })
      }
    }
  }
  return notes.sort((a, b) => a.start - b.start)
}

/**
 * Monta as notas a partir dos eventos gravados (tempo em ms do relógio do
 * navegador), aplicando o pedal: uma nota solta com o pedal abaixado continua até
 * o pedal subir.
 */
export function notesFromEvents(
  events: readonly (
    | {
        readonly type: 'note'
        readonly midi: number
        readonly velocity: number
        readonly on: boolean
        readonly time: number
      }
    | { readonly type: 'pedal'; readonly down: boolean; readonly time: number }
  )[],
  endTime: number,
): readonly RecordedNote[] {
  if (events.length === 0) return []
  const origin = events[0]?.time ?? 0
  const open = new Map<number, { start: number; velocity: number }>()
  const waiting = new Set<number>()
  const notes: RecordedNote[] = []
  let pedal = false
  const close = (midi: number, time: number) => {
    const started = open.get(midi)
    if (!started) return
    open.delete(midi)
    notes.push({
      midi,
      velocity: started.velocity,
      start: (started.start - origin) / 1000,
      duration: Math.max(0.05, (time - started.start) / 1000),
    })
  }
  for (const event of events) {
    if (event.type === 'pedal') {
      pedal = event.down
      if (!pedal) {
        for (const midi of waiting) close(midi, event.time)
        waiting.clear()
      }
      continue
    }
    if (event.on) {
      close(event.midi, event.time) // nota repetida sem soltar
      waiting.delete(event.midi)
      open.set(event.midi, { start: event.time, velocity: event.velocity })
    } else if (pedal) {
      waiting.add(event.midi)
    } else {
      close(event.midi, event.time)
    }
  }
  for (const midi of [...open.keys()]) close(midi, endTime)
  return notes.sort((a, b) => a.start - b.start)
}
