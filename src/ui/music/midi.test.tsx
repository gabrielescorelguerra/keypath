import { render, screen, within } from '@testing-library/react'
import { act } from 'react'
import { MidiInput } from '@/input'
import { resetDatabase } from '@/test/db.ts'
import { ChordBlock, ChordsBlock } from './MusicBlocks.tsx'

// Uma entrada MIDI "conectada", controlada pelo teste.
const fake = vi.hoisted(() => ({ input: null as unknown as MidiInput }))
vi.mock('@/input', async (importOriginal) => {
  const real = await importOriginal<typeof import('@/input')>()
  fake.input = new real.MidiInput(() =>
    Promise.resolve({ inputs: new Map(), onstatechange: null } as unknown as MIDIAccess),
  )
  const { useSyncExternalStore } = await import('react')
  return {
    ...real,
    midiInput: fake.input,
    useMidi: () => useSyncExternalStore(fake.input.subscribe, fake.input.getState),
  }
})

beforeEach(async () => {
  await resetDatabase()
  await fake.input.connect()
})
afterEach(() => act(() => fake.input.disconnect()))

const press = (...midis: number[]) =>
  act(() => {
    for (const midi of midis) fake.input.emit({ midi, velocity: 90, on: true, time: 0 })
  })
const release = (...midis: number[]) =>
  act(() => {
    for (const midi of midis) fake.input.emit({ midi, velocity: 0, on: false, time: 0 })
  })

describe('teclado MIDI nos blocos de acorde', () => {
  it('mostra as teclas tocadas e confere o acorde em qualquer inversão', () => {
    const { container } = render(<ChordBlock symbol="C" />)
    expect(screen.getByText(/Toque este acorde no seu teclado/)).toBeInTheDocument()
    press(64, 67)
    expect(screen.getByRole('status')).toHaveTextContent('Falta: Dó')
    expect(container.querySelector('[data-midi="64"]')).toHaveAttribute('data-pressed', 'true')
    press(72)
    expect(screen.getByRole('status')).toHaveTextContent('Isso! Acorde certo.')
    release(64, 67, 72)
  })

  it('na sequência, acertar o acorde seleciona o próximo', async () => {
    vi.useFakeTimers()
    render(<ChordsBlock symbols="C F" />)
    const chips = screen.getByRole('group', { name: 'Acordes' })
    expect(within(chips).getByRole('button', { name: /C/ })).toHaveAttribute('aria-pressed', 'true')
    press(60, 64, 67)
    await act(() => vi.advanceTimersByTimeAsync(400))
    expect(within(chips).getByRole('button', { name: /F/ })).toHaveAttribute('aria-pressed', 'true')
    release(60, 64, 67)
    vi.useRealTimers()
  })
})
