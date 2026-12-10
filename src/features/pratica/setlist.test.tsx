import { fireEvent, screen, within } from '@testing-library/react'
import { createSong, db } from '@/data'
import { resetDatabase } from '@/test/db.ts'
import { renderRoute } from '@/test/render.tsx'

beforeEach(resetDatabase)

describe('Ensaios e cultos', () => {
  it('monta o repertório do dia e toca no modo palco, no tom escolhido', async () => {
    await createSong({ title: 'Graça', key: 'G', bpm: 70, chart: 'G        D/F#\nGraça excelsa' })
    await createSong({ title: 'Oceanos', key: 'D' })

    const { user } = renderRoute('/pratica/ensaios')
    await user.type(await screen.findByLabelText('Nome do ensaio ou culto'), 'Culto de domingo')
    await user.click(screen.getByRole('button', { name: 'Criar' }))
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Culto de domingo' }),
    ).toBeInTheDocument()

    const picker = screen.getByLabelText('Música do repertório')
    for (const title of ['Graça', 'Oceanos']) {
      const option = await within(picker).findByRole('option', { name: new RegExp(`^${title}`) })
      await user.selectOptions(picker, option)
      await user.click(screen.getByRole('button', { name: 'Adicionar' }))
    }
    await vi.waitFor(async () => expect((await db.setlists.toArray())[0]?.items).toHaveLength(2))

    // Graça hoje em Lá, com timbre e transição.
    const [first] = await screen.findAllByLabelText('Tom hoje')
    if (!first) throw new Error('sem campo de tom')
    await user.selectOptions(first, 'A')
    const [sound] = screen.getAllByLabelText('Timbre')
    if (!sound) throw new Error('sem campo de timbre')
    fireEvent.change(sound, { target: { value: 'Pad + piano' } })
    fireEvent.blur(sound)
    await vi.waitFor(async () =>
      expect((await db.setlists.toArray())[0]?.items[0]).toMatchObject({
        key: 'A',
        sound: 'Pad + piano',
      }),
    )

    await user.click(screen.getByRole('link', { name: /Modo palco/ }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Graça' })).toBeInTheDocument()
    expect(screen.getByText(/Tom A/)).toBeInTheDocument()
    expect(screen.getByText('Pad + piano')).toBeInTheDocument()
    expect(screen.getByLabelText('Cifra formatada')).toHaveTextContent('A E/G♯')
    expect(screen.getByText(/A seguir:/)).toHaveTextContent('Oceanos')

    await user.keyboard('{ArrowRight}')
    expect(await screen.findByRole('heading', { level: 1, name: 'Oceanos' })).toBeInTheDocument()
    expect(screen.getByText('Última música')).toBeInTheDocument()
  })
})
