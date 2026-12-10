import { fireEvent, screen, within } from '@testing-library/react'
import { createSong, db } from '@/data'
import { resetDatabase } from '@/test/db.ts'
import { renderRoute } from '@/test/render.tsx'

beforeEach(resetDatabase)

describe('Cifra da música', () => {
  it('cola a cifra, reconhece o tom, transpõe, mostra em graus e salva no novo tom', async () => {
    const song = await createSong({ title: 'Graça' })
    const { user } = renderRoute(`/pratica/repertorio/${song.id}`)
    const area = await screen.findByLabelText('Texto da cifra')
    fireEvent.change(area, { target: { value: 'G        D/F#\nGraça excelsa\nEm  C  G' } })
    await user.click(screen.getByRole('button', { name: 'Salvar cifra' }))

    const chart = await screen.findByLabelText('Cifra formatada')
    expect(chart).toHaveTextContent('G D/F♯')
    expect(chart).toHaveTextContent('Graça excelsa')
    await vi.waitFor(async () => expect((await db.songs.get(song.id))?.key).toBe('G'))

    const transpose = screen.getByRole('group', { name: 'Transpor' })
    await user.click(within(transpose).getByRole('button', { name: 'Meio tom acima' }))
    await user.click(within(transpose).getByRole('button', { name: 'Meio tom acima' }))
    expect(within(transpose).getByText('A')).toBeInTheDocument()
    expect(screen.getByLabelText('Cifra formatada')).toHaveTextContent('A E/G♯')

    await user.click(screen.getByRole('button', { name: 'Ver em graus' }))
    expect(screen.getByLabelText('Cifra formatada')).toHaveTextContent('I V/VII')
    await user.click(screen.getByRole('button', { name: 'Ver em graus' }))

    await user.click(screen.getByRole('button', { name: 'Salvar neste tom' }))
    await vi.waitFor(async () => {
      const saved = await db.songs.get(song.id)
      expect(saved?.key).toBe('A')
      expect(saved?.chart).toContain('E/G♯')
    })
  })
})
