import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { changeSetlistItems, deleteSetlist, updateSetlist, useSetlist, useSongs } from '@/data'
import { MAJOR_KEYS, MINOR_KEYS } from '@/domain/music'
import type { Setlist, SetlistItem, Song } from '@/domain/practice'
import { Icon } from '@/ui/Icon'
import { Loading, PageHeader } from '@/ui/Page'
import { useDocumentTitle } from '@/ui/useDocumentTitle'
import { NotFoundPage } from '../NotFoundPage.tsx'
import { keyLabel } from './keyLabel.ts'
import styles from './Pratica.module.css'
import { practicePaths } from './paths.ts'

const KEYS = [...MAJOR_KEYS, ...MINOR_KEYS.map((k) => `${k}m`)]

/** Campo de texto que salva ao sair. */
function Field({
  label,
  value,
  placeholder,
  multiline = false,
  onSave,
}: {
  readonly label: string
  readonly value: string
  readonly placeholder?: string
  readonly multiline?: boolean
  readonly onSave: (value: string) => void
}) {
  const [draft, setDraft] = useState(value)
  const props = {
    value: draft,
    placeholder,
    onChange: (event: { target: { value: string } }) => setDraft(event.target.value),
    onBlur: () => draft !== value && onSave(draft),
  }
  return (
    <label className={styles.field}>
      {label}
      {multiline ? (
        <textarea className="textarea" rows={2} {...props} />
      ) : (
        <input className="input" {...props} />
      )}
    </label>
  )
}

function ItemRow({
  item,
  index,
  total,
  song,
  onChange,
  onMove,
  onRemove,
}: {
  readonly item: SetlistItem
  readonly index: number
  readonly total: number
  readonly song: Song | undefined
  readonly onChange: (patch: Partial<SetlistItem>) => void
  readonly onMove: (delta: number) => void
  readonly onRemove: () => void
}) {
  return (
    <li className={styles.setlistItem}>
      <div className="row">
        <span>
          <span className={styles.setlistNumber}>{index + 1}</span>
          {song ? (
            <Link to={practicePaths.song(song.id)}>
              <strong>{song.title}</strong>
            </Link>
          ) : (
            <strong className="muted">Música removida do repertório</strong>
          )}
          {song?.chart ? '' : <span className="muted small"> · sem cifra</span>}
        </span>
        <span className={styles.setlistTools}>
          <button
            type="button"
            className="button ghost sm"
            aria-label={`Subir ${song?.title ?? ''}`}
            disabled={index === 0}
            onClick={() => onMove(-1)}
          >
            ↑
          </button>
          <button
            type="button"
            className="button ghost sm"
            aria-label={`Descer ${song?.title ?? ''}`}
            disabled={index === total - 1}
            onClick={() => onMove(1)}
          >
            ↓
          </button>
          <button
            type="button"
            className="button ghost sm"
            aria-label={`Tirar ${song?.title ?? ''} da lista`}
            onClick={onRemove}
          >
            <Icon name="trash" size={14} />
          </button>
        </span>
      </div>
      <div className={styles.setlistFields}>
        <label className={styles.field}>
          Tom hoje
          <select
            className="select"
            value={item.key ?? ''}
            onChange={(event) => onChange({ key: event.target.value || null })}
          >
            <option value="">{song?.key ? `Original (${keyLabel(song.key)})` : '—'}</option>
            {KEYS.map((k) => (
              <option key={k} value={k}>
                {keyLabel(k)}
              </option>
            ))}
          </select>
        </label>
        <Field
          label="Timbre"
          value={item.sound}
          placeholder="Pad + piano, registro 12…"
          onSave={(sound) => onChange({ sound })}
        />
        <Field
          label="Combinados e transição"
          value={item.note}
          placeholder="Começa só teclado; no fim, pad em Ré para a próxima…"
          multiline
          onSave={(note) => onChange({ note })}
        />
      </div>
    </li>
  )
}

function SetlistEditor({ setlist }: { readonly setlist: Setlist }) {
  const songs = useSongs()
  const navigate = useNavigate()
  const [adding, setAdding] = useState('')
  const save = (patch: Partial<Setlist>) => void updateSetlist(setlist.id, patch)
  const change = (fn: (items: readonly SetlistItem[]) => readonly SetlistItem[]) =>
    void changeSetlistItems(setlist.id, fn)
  const byId = new Map(songs?.map((s) => [s.id, s]))

  return (
    <>
      <PageHeader
        title={setlist.title}
        crumbs={[
          { label: 'Estúdio', to: practicePaths.home },
          { label: 'Ensaios e cultos', to: practicePaths.setlists },
        ]}
        aside={
          <Link
            to={practicePaths.stage(setlist.id)}
            className={`button primary ${setlist.items.length === 0 ? 'disabled' : ''}`}
            aria-disabled={setlist.items.length === 0}
          >
            <Icon name="arrow" size={16} />
            Modo palco
          </Link>
        }
      />

      <div className="split">
        <section aria-labelledby="musicas-do-dia" className="stack">
          <h2 id="musicas-do-dia" className="section-title">
            Músicas, na ordem
          </h2>
          {setlist.items.length === 0 && (
            <p className="muted">Adicione as músicas do repertório abaixo.</p>
          )}
          <ol className={styles.setlist}>
            {setlist.items.map((item, index) => (
              <ItemRow
                key={`${item.songId}-${index}`}
                item={item}
                index={index}
                total={setlist.items.length}
                song={byId.get(item.songId)}
                onChange={(patch) =>
                  change((items) => items.map((it, i) => (i === index ? { ...it, ...patch } : it)))
                }
                onMove={(delta) =>
                  change((items) => {
                    const next = [...items]
                    const [moved] = next.splice(index, 1)
                    if (moved) next.splice(index + delta, 0, moved)
                    return next
                  })
                }
                onRemove={() => change((items) => items.filter((_, i) => i !== index))}
              />
            ))}
          </ol>
          <form
            className={styles.addForm}
            onSubmit={(event) => {
              event.preventDefault()
              if (!adding) return
              const songId = adding
              change((items) => [...items, { songId, key: null, sound: '', note: '' }])
              setAdding('')
            }}
          >
            <label className="visually-hidden" htmlFor="adicionar-musica">
              Música do repertório
            </label>
            <select
              id="adicionar-musica"
              className="select"
              value={adding}
              onChange={(event) => setAdding(event.target.value)}
            >
              <option value="">Escolher música do repertório…</option>
              {songs?.map((song) => (
                <option key={song.id} value={song.id}>
                  {song.title}
                  {song.key ? ` (${keyLabel(song.key)})` : ''}
                </option>
              ))}
            </select>
            <button type="submit" className="button" disabled={!adding}>
              Adicionar
            </button>
          </form>
          {songs?.length === 0 && (
            <p className="small muted">
              Seu repertório está vazio. <Link to={practicePaths.repertoire}>Adicione músicas</Link>{' '}
              primeiro.
            </p>
          )}
        </section>

        <aside className="aside">
          <section className={`panel ${styles.details}`} aria-label="Dados do ensaio">
            <Field
              key={`t-${setlist.title}`}
              label="Nome"
              value={setlist.title}
              onSave={(title) => title.trim() && save({ title: title.trim() })}
            />
            <label className={styles.field}>
              Data
              <input
                className="input"
                type="date"
                value={setlist.date ?? ''}
                onChange={(event) => save({ date: event.target.value || null })}
              />
            </label>
            <Field
              label="Anotações gerais"
              value={setlist.notes}
              placeholder="Formação da banda, horário da passagem de som…"
              multiline
              onSave={(notes) => save({ notes })}
            />
          </section>
          <button
            type="button"
            className={`button ghost sm ${styles.danger}`}
            onClick={() => {
              if (
                window.confirm(`Apagar "${setlist.title}"? As músicas continuam no repertório.`)
              ) {
                void deleteSetlist(setlist.id).then(() => navigate(practicePaths.setlists))
              }
            }}
          >
            <Icon name="trash" size={16} />
            Apagar lista
          </button>
        </aside>
      </div>
    </>
  )
}

export function SetlistPage() {
  const { setlistId = '' } = useParams()
  const setlist = useSetlist(setlistId)
  useDocumentTitle(setlist?.title ?? 'Ensaio')
  if (setlist === undefined) return <Loading />
  if (setlist === null) return <NotFoundPage />
  return <SetlistEditor key={setlist.id} setlist={setlist} />
}
