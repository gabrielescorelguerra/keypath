import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { catalog } from '@/content'
import { tryParseChord } from '@/domain/music'
import { Icon } from '@/ui/Icon'
import { Markdown } from '@/ui/markdown/Markdown'
import { ChordBlock } from '@/ui/music/MusicBlocks'
import { paths } from '@/ui/paths'
import styles from './QuickConsult.module.css'
import { conceptSearch } from './search.ts'

/**
 * Consulta rápida: verbetes da Biblioteca e cifras. Digitar um acorde ("Cmaj7", "F#m")
 * mostra o acorde no teclado, sem sair do que se está fazendo.
 */
export function QuickConsult({
  suggestions = [],
  selected,
  onSelect,
  autoFocus = false,
}: {
  readonly suggestions?: readonly string[]
  readonly selected: string | null
  readonly onSelect: (id: string | null) => void
  readonly autoFocus?: boolean
}) {
  const [query, setQuery] = useState('')
  const trimmed = query.trim()
  const chord = trimmed ? tryParseChord(trimmed) : null
  const results = useMemo(
    () => conceptSearch.search(trimmed).flatMap((id) => catalog.conceptById.get(id) ?? []),
    [trimmed],
  )

  if (selected) {
    return <ConceptView id={selected} onBack={() => onSelect(null)} onConcept={onSelect} />
  }

  const list = trimmed ? results : suggestions.flatMap((id) => catalog.conceptById.get(id) ?? [])

  return (
    <div className={styles.consult}>
      <label className={styles.search}>
        <Icon name="search" size={18} />
        <input
          type="search"
          value={query}
          placeholder="Verbete ou acorde: tríade, Cmaj7…"
          onChange={(event) => setQuery(event.target.value)}
          // oxlint-disable-next-line jsx-a11y/no-autofocus -- abrir a consulta é pedir para digitar
          autoFocus={autoFocus}
          aria-label="Buscar verbete ou acorde"
        />
      </label>
      {chord && (
        <div className={styles.chordLookup}>
          <p className={styles.consultHint}>Acorde</p>
          <ChordBlock symbol={chord.symbol} />
        </div>
      )}
      {!trimmed && suggestions.length > 0 && <p className={styles.consultHint}>Citados aqui</p>}
      {trimmed && results.length === 0 && !chord && (
        <p className={styles.consultHint}>Nada encontrado para “{trimmed}”.</p>
      )}
      <ul className={styles.results}>
        {list.map((concept) => (
          <li key={concept.id}>
            <button type="button" onClick={() => onSelect(concept.id)}>
              <strong>{concept.title}</strong>
              <span>{concept.summary}</span>
            </button>
          </li>
        ))}
      </ul>
      {!trimmed && (
        <>
          <p className={styles.consultHint}>Toda a Biblioteca</p>
          <ul className={styles.chips}>
            {catalog.concepts
              .filter((c) => !suggestions.includes(c.id))
              .map((concept) => (
                <li key={concept.id}>
                  <button type="button" onClick={() => onSelect(concept.id)}>
                    {concept.title}
                  </button>
                </li>
              ))}
          </ul>
        </>
      )}
    </div>
  )
}

/** Um verbete, compacto, para ler ao lado do que se está fazendo. */
export function ConceptView({
  id,
  onBack,
  onConcept,
}: {
  readonly id: string
  readonly onBack?: () => void
  readonly onConcept: (id: string) => void
}) {
  const concept = catalog.conceptById.get(id)
  if (!concept) return null
  return (
    <article className={styles.concept}>
      {onBack && (
        <button type="button" className={styles.back} onClick={onBack}>
          <Icon name="back" size={16} /> Consulta
        </button>
      )}
      <h3 className={styles.conceptTitle}>{concept.title}</h3>
      <p className={styles.conceptSummary}>{concept.summary}</p>
      <Markdown root={concept.body} />
      {concept.related.length > 0 && (
        <>
          <p className={styles.consultHint}>Relacionados</p>
          <ul className={styles.chips}>
            {concept.related.map((rid) => (
              <li key={rid}>
                <button type="button" onClick={() => onConcept(rid)}>
                  {catalog.conceptById.get(rid)?.title ?? rid}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      <Link to={paths.concept(id)} className={`small ${styles.pageLink}`}>
        Abrir a página do verbete
      </Link>
    </article>
  )
}

/** Verbete citado no texto: um marcador que abre a consulta ao lado, sem sair da página. */
export function ConceptMark({
  id,
  onOpen,
}: {
  readonly id: string
  readonly onOpen: (id: string) => void
}) {
  const concept = catalog.conceptById.get(id)
  if (!concept) return null
  return (
    <button type="button" className={styles.conceptMark} onClick={() => onOpen(id)}>
      <Icon name="library" size={16} />
      <span>
        <strong>{concept.title}</strong>
        <span>{concept.summary}</span>
      </span>
      <span className={styles.conceptOpen}>Consultar</span>
    </button>
  )
}
