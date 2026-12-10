import { screen, within } from '@testing-library/react'
import { loadFacts } from '@/data'
import { resetDatabase } from '@/test/db.ts'
import { renderRoute } from '@/test/render.tsx'

beforeEach(resetDatabase)

describe('Sessão guiada', () => {
  it('percorre os movimentos, conclui uma parte da aula e termina no resumo', async () => {
    const { user } = renderRoute('/')
    await user.click(await screen.findByRole('radio', { name: '15 min' }))
    await user.click(screen.getByRole('link', { name: /Começar/ }))

    // I. Aquecer: sem menu, com o programa e o relógio.
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Mãos no teclado' }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: 'Principal' })).not.toBeInTheDocument()
    expect(await screen.findByRole('timer', { name: 'Tempo da sessão' })).toBeInTheDocument()
    const program = screen.getByRole('navigation', { name: 'Programa' })
    expect(within(program).getAllByRole('link')).toHaveLength(3)

    // II. Aprender: a parte da aula, com o verbete abrindo a consulta ao lado.
    await user.click(screen.getByRole('button', { name: /II\. Aprender/ }))
    await screen.findByText(/parte 1 de/)
    await user.click(screen.getByRole('button', { name: /Concluir esta parte/ }))
    expect(await screen.findByText('Parte concluída')).toBeInTheDocument()
    await vi.waitFor(async () => {
      const facts = await loadFacts()
      expect(facts.lessonProgress[0]?.lessonId).toBe('teoria.intervalos-no-teclado-e-de-ouvido')
    })

    // III. Fechar: como foi, uma linha e o resumo da sessão.
    await user.click(screen.getByRole('button', { name: /III\. Fechar/ }))
    await user.click(await screen.findByRole('radio', { name: 'No ponto' }))
    await user.type(screen.getByRole('textbox'), 'terças já saem de ouvido')
    await user.click(screen.getByRole('button', { name: /Encerrar a sessão/ }))
    expect(await screen.findByRole('heading', { level: 1, name: /Sessão de/ })).toBeInTheDocument()
    expect(screen.getByDisplayValue('No ponto. terças já saem de ouvido')).toBeInTheDocument()
  })
})
