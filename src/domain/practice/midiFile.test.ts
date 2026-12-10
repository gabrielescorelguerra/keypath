import { decodeMidiFile, encodeMidiFile, notesFromEvents, type RecordedNote } from './midiFile.ts'

const near = (notes: readonly RecordedNote[]) =>
  notes.map((n) => ({
    midi: n.midi,
    velocity: n.velocity,
    start: Math.round(n.start * 100) / 100,
    duration: Math.round(n.duration * 100) / 100,
  }))

describe('arquivo MIDI', () => {
  const notes: RecordedNote[] = [
    { midi: 60, velocity: 90, start: 0, duration: 0.5 },
    { midi: 64, velocity: 80, start: 0.5, duration: 0.5 },
    { midi: 67, velocity: 70, start: 1, duration: 1.25 },
    { midi: 60, velocity: 60, start: 1, duration: 1.25 },
  ]

  it('grava e lê de volta as mesmas notas, em qualquer andamento', () => {
    for (const bpm of [60, 90, 120]) {
      expect(near(decodeMidiFile(encodeMidiFile(notes, bpm)))).toEqual(
        near([...notes].sort((a, b) => a.start - b.start)),
      )
    }
  })

  it('começa com o cabeçalho MThd e rejeita o que não é MIDI', () => {
    const bytes = encodeMidiFile(notes)
    expect(String.fromCharCode(...bytes.subarray(0, 4))).toBe('MThd')
    expect(() => decodeMidiFile(new TextEncoder().encode('%PDF-1.4'))).toThrow(
      'Não é um arquivo MIDI.',
    )
  })

  it('lê "nota com velocidade zero" e running status', () => {
    // MThd formato 0, 1 trilha, 96 ppq; trilha: Dó on, (running) Dó vel 0 depois de 96 ticks.
    const bytes = new Uint8Array([
      0x4d, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 0, 0, 1, 0, 96, 0x4d, 0x54, 0x72, 0x6b, 0, 0, 0, 12,
      0x00, 0x90, 60, 100, 0x60, 60, 0, 0x00, 0xff, 0x2f, 0x00, 0x00,
    ])
    expect(near(decodeMidiFile(bytes))).toEqual([
      { midi: 60, velocity: 100, start: 0, duration: 0.5 },
    ])
  })
})

describe('notesFromEvents', () => {
  it('monta as notas e estende as soltas com o pedal abaixado', () => {
    const notes = notesFromEvents(
      [
        { type: 'note', midi: 60, velocity: 90, on: true, time: 1000 },
        { type: 'pedal', down: true, time: 1100 },
        { type: 'note', midi: 60, velocity: 0, on: false, time: 1500 },
        { type: 'note', midi: 64, velocity: 80, on: true, time: 1600 },
        { type: 'pedal', down: false, time: 2000 },
        { type: 'note', midi: 64, velocity: 0, on: false, time: 2200 },
      ],
      3000,
    )
    expect(near(notes)).toEqual([
      { midi: 60, velocity: 90, start: 0, duration: 1 },
      { midi: 64, velocity: 80, start: 0.6, duration: 0.6 },
    ])
  })
})
