import { screen, within } from '@testing-library/react'
import { resetDatabase } from '@/test/db.ts'
import { renderRoute } from '@/test/render.tsx'

beforeEach(resetDatabase)
afterEach(() => vi.restoreAllMocks())

const key = (container: HTMLElement, midi: number) => {
  const element = container.querySelector(`[data-midi="${midi}"]`)
  if (!element) throw new Error(`tecla ${midi} não encontrada`)
  return element
}

describe('Treino no teclado (sem MIDI, clicando na tela)', () => {
  it('desafio de acordes: confere, aponta o que falta e avança', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0) // primeiro acorde: Dó maior
    const { user } = renderRoute('/pratica/treino')
    expect(await screen.findByText(/Este navegador não oferece MIDI/)).toBeInTheDocument()

    const drill = screen.getByRole('region', { name: 'Desafio de acordes' })
    await user.click(within(drill).getByRole('button', { name: 'Começar' }))
    expect(within(drill).getByText('1 de 10')).toBeInTheDocument()

    await user.click(key(drill, 60))
    await user.click(key(drill, 64))
    await user.click(within(drill).getByRole('button', { name: 'Conferir' }))
    expect(within(drill).getByRole('alert')).toHaveTextContent('Falta: Sol')

    await user.click(key(drill, 67))
    await user.click(within(drill).getByRole('button', { name: 'Conferir' }))
    expect(within(drill).getByText('2 de 10')).toBeInTheDocument()
  })

  it('escala nota a nota: conta erros e avança na nota certa', async () => {
    const { user } = renderRoute('/pratica/treino')
    const drill = await screen.findByRole('region', { name: 'Escalas nota a nota' })
    await user.click(within(drill).getByRole('button', { name: 'Começar' }))

    await user.click(key(drill, 60))
    await user.click(key(drill, 63)) // Mi♭: errado em Dó maior
    expect(within(drill).getByRole('alert')).toHaveTextContent('não é a próxima nota')
    await user.click(key(drill, 62))
    const route = within(drill).getByRole('list', { name: 'Notas da escala' })
    expect(
      within(route)
        .getAllByRole('listitem')
        .filter((li) => li.dataset.state === 'done'),
    ).toHaveLength(2)
  })
})
