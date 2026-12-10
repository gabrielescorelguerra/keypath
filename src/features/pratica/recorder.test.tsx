import { screen, within } from '@testing-library/react'
import { act } from 'react'
import { createSong, db } from '@/data'
import type { MidiInput } from '@/input'
import { resetDatabase } from '@/test/db.ts'
import { renderRoute } from '@/test/render.tsx'

// Teclado MIDI "conectado", controlado pelo teste.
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

const note = (midi: number, on: boolean, time: number) =>
  act(() => fake.input.emit({ midi, velocity: on ? 90 : 0, on, time }))

describe('Gravar a si mesmo', () => {
  it('grava pelo MIDI, salva como anexo da música e toca de volta', async () => {
    const song = await createSong({ title: 'Oceanos', bpm: 70 })
    const { user } = renderRoute(`/pratica/repertorio/${song.id}`)
    const panel = await screen.findByRole('region', { name: 'Gravar' })

    await user.click(within(panel).getByRole('button', { name: /Gravar/ }))
    note(60, true, 1000)
    note(64, true, 1200)
    note(60, false, 1600)
    note(64, false, 1700)
    await user.click(within(panel).getByRole('button', { name: /Parar/ }))
    expect(within(panel).getByText(/^2 notas/)).toBeInTheDocument()

    await user.click(within(panel).getByRole('button', { name: 'Salvar na música' }))
    expect(await within(panel).findByText(/Salva como “Gravação/)).toBeInTheDocument()

    const [attachment] = await db.attachments.toArray()
    expect(attachment).toMatchObject({ songId: song.id, kind: 'midi', mimeType: 'audio/midi' })
    const anexos = screen.getByRole('region', { name: 'Anexos' })
    expect(await within(anexos).findByText(/^2 notas/)).toBeInTheDocument()
    expect(within(anexos).getByRole('button', { name: '▶ Ouvir' })).toBeEnabled()
  })
})
