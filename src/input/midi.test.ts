import { MidiInput, parseMidiMessage } from './midi.ts'

/** Um MIDIAccess falso, com entradas que recebem mensagens pelo teste. */
function fakeAccess(names: readonly string[]) {
  const inputs = new Map(
    names.map((name, i) => [
      `in-${i}`,
      {
        id: `in-${i}`,
        name,
        manufacturer: 'Teste',
        state: 'connected',
        onmidimessage: null as ((event: { data: Uint8Array; timeStamp: number }) => void) | null,
      },
    ]),
  )
  const access = { inputs, onstatechange: null }
  const send = (id: string, ...bytes: number[]) =>
    inputs.get(id)?.onmidimessage?.({ data: new Uint8Array(bytes), timeStamp: 1 })
  return { access: access as unknown as MIDIAccess, send }
}

describe('parseMidiMessage', () => {
  it('lê notas, nota com velocidade zero e pedal', () => {
    expect(parseMidiMessage([0x90, 60, 100])).toEqual({
      kind: 'note',
      midi: 60,
      velocity: 100,
      on: true,
    })
    expect(parseMidiMessage([0x91, 60, 0])).toEqual({
      kind: 'note',
      midi: 60,
      velocity: 0,
      on: false,
    })
    expect(parseMidiMessage([0x80, 60, 64])).toEqual({
      kind: 'note',
      midi: 60,
      velocity: 0,
      on: false,
    })
    expect(parseMidiMessage([0xb0, 64, 127])).toEqual({ kind: 'sustain', down: true })
    expect(parseMidiMessage([0xb0, 7, 100])).toBeNull()
    expect(parseMidiMessage([0xf8])).toBeNull()
  })
})

describe('MidiInput', () => {
  it('sem Web MIDI, fica "unsupported"', async () => {
    const input = new MidiInput(null)
    expect(input.getState().status).toBe('unsupported')
    expect(await input.connect()).toBe('unsupported')
  })

  it('acesso recusado vira "denied"', async () => {
    const input = new MidiInput(() => Promise.reject(new Error('não')))
    expect(await input.connect()).toBe('denied')
  })

  it('conecta, lista teclados e acompanha as teclas e o pedal', async () => {
    const { access, send } = fakeAccess(['Teclado A'])
    const input = new MidiInput(() => Promise.resolve(access))
    const notes: string[] = []
    input.onNote((e) => notes.push(`${e.on ? 'on' : 'off'} ${e.midi}`))
    const pedal: boolean[] = []
    input.onPedal((down) => pedal.push(down))

    expect(await input.connect()).toBe('ready')
    expect(input.getState().devices.map((d) => d.name)).toEqual(['Teclado A'])

    send('in-0', 0x90, 60, 90)
    send('in-0', 0x90, 64, 90)
    expect([...input.getState().held]).toEqual([60, 64])
    send('in-0', 0x90, 60, 0)
    expect([...input.getState().held]).toEqual([64])
    send('in-0', 0xb0, 64, 127)
    expect(input.getState().sustain).toBe(true)
    send('in-0', 0xb0, 64, 0)

    expect(notes).toEqual(['on 60', 'on 64', 'off 60'])
    expect(pedal).toEqual([true, false])
  })

  it('com um teclado escolhido, ignora os outros', async () => {
    const { access, send } = fakeAccess(['A', 'B'])
    const input = new MidiInput(() => Promise.resolve(access))
    await input.connect()
    input.selectDevice('in-1')
    send('in-0', 0x90, 60, 90)
    send('in-1', 0x90, 62, 90)
    expect([...input.getState().held]).toEqual([62])
  })

  it('desconectar limpa o estado', async () => {
    const { access, send } = fakeAccess(['A'])
    const input = new MidiInput(() => Promise.resolve(access))
    await input.connect()
    send('in-0', 0x90, 60, 90)
    input.disconnect()
    expect(input.getState()).toMatchObject({ status: 'idle', devices: [] })
    expect(input.getState().held.size).toBe(0)
  })
})
