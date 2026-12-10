import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { createSetlist, useSetlists } from '@/data'
import { formatDate } from '@/ui/labels'
import { Loading, PageHeader } from '@/ui/Page'
import { useDocumentTitle } from '@/ui/useDocumentTitle'
import styles from './Pratica.module.css'
import { practicePaths } from './paths.ts'

const today = () => new Date().toISOString().slice(0, 10)

/** Ensaios e cultos: os repertórios do dia. */
export function SetlistsPage() {
  useDocumentTitle('Ensaios e cultos')
  const setlists = useSetlists()
  const navigate = useNavigate()
  const [title, setTitle] = useState('')
  const [date, setDate] = useState(today)
  if (!setlists) return <Loading />

  return (
    <>
      <PageHeader
        title="Ensaios e cultos"
        crumbs={[{ label: 'Prática', to: practicePaths.home }]}
        subtitle="Monte a lista de músicas do dia, com o tom, o timbre e a transição de cada uma, e toque no modo palco."
      />
      <form
        className={styles.addForm}
        onSubmit={(event) => {
          event.preventDefault()
          void createSetlist({ title: title || 'Culto', date: date || null }).then((created) =>
            navigate(practicePaths.setlist(created.id)),
          )
        }}
      >
        <label className="visually-hidden" htmlFor="novo-ensaio">
          Nome do ensaio ou culto
        </label>
        <input
          id="novo-ensaio"
          className="input"
          placeholder="Novo: Culto de domingo, Ensaio de quinta…"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
        />
        <label className="visually-hidden" htmlFor="data-ensaio">
          Data
        </label>
        <input
          id="data-ensaio"
          className="input"
          type="date"
          value={date}
          onChange={(event) => setDate(event.target.value)}
        />
        <button type="submit" className="button primary">
          Criar
        </button>
      </form>

      {setlists.length === 0 ? (
        <p className="muted">Nenhum repertório ainda. Crie o primeiro acima.</p>
      ) : (
        <ul className="list" aria-label="Repertórios do dia">
          {setlists.map((setlist) => (
            <li key={setlist.id} className="row link-row">
              <Link to={practicePaths.setlist(setlist.id)} className="plain">
                <strong>{setlist.title}</strong>
              </Link>
              <span className="muted small">
                {setlist.date ? formatDate(`${setlist.date}T12:00:00`) : 'sem data'} ·{' '}
                {setlist.items.length} {setlist.items.length === 1 ? 'música' : 'músicas'}
              </span>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
