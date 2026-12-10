import { splitMidiBytes } from './nativeMidi.ts'

describe('bytes MIDI do Android', () => {
  it('separa várias mensagens num só envio', () => {
    expect(splitMidiBytes([0x90, 60, 100, 0x80, 60, 0])).toEqual([
      [0x90, 60, 100],
      [0x80, 60, 0],
    ])
  })

  it('entende running status (o comando não é repetido)', () => {
    expect(splitMidiBytes([0x90, 60, 100, 64, 90, 67, 0])).toEqual([
      [0x90, 60, 100],
      [0x90, 64, 90],
      [0x90, 67, 0],
    ])
  })

  it('ignora relógio, sysex e mensagens incompletas', () => {
    expect(
      splitMidiBytes([0xf8, 0xb0, 64, 127, 0xf0, 1, 2, 0xf7, 5, 0xc0, 5, 0xfe, 3, 0x90, 60]),
    ).toEqual([
      [0xb0, 64, 127],
      [0xc0, 5],
      [0xc0, 3],
    ])
  })

  it('relógio no meio de uma nota não quebra o running status', () => {
    expect(splitMidiBytes([0x90, 60, 100, 0xf8, 62, 100])).toEqual([
      [0x90, 60, 100],
      [0x90, 62, 100],
    ])
  })
})
