import { screen, within } from '@testing-library/react'
import { resetDatabase } from '@/test/db.ts'
import { renderRoute } from '@/test/render.tsx'

beforeEach(resetDatabase)

describe('Sem internet e no celular', () => {
  it('oferece baixar o som de piano e explica como instalar', async () => {
    renderRoute('/configuracoes')
    const section = await screen.findByRole('region', { name: 'Sem internet e no celular' })
    expect(
      within(section).getByRole('button', { name: 'Baixar o som de piano' }),
    ).toBeInTheDocument()
    expect(within(section).getByText(/Adicionar à Tela de Início/)).toBeInTheDocument()
  })
})
