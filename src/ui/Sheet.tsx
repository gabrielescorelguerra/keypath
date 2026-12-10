import { useEffect, type ReactNode } from 'react'
import styles from './Sheet.module.css'

/** Painel que desliza sobre a página (consulta rápida, detalhes). Esc ou clicar fora fecha. */
export function Sheet({
  open,
  title,
  onClose,
  children,
  side = 'right',
  wide = false,
}: {
  readonly open: boolean
  readonly title: string
  readonly onClose: () => void
  readonly children: ReactNode
  readonly side?: 'right' | 'bottom'
  readonly wide?: boolean
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])
  return (
    <>
      <div className={styles.scrim} data-open={open} onClick={onClose} aria-hidden="true" />
      <aside
        className={styles.sheet}
        data-open={open}
        data-side={side}
        data-wide={wide}
        aria-label={title}
        aria-hidden={!open}
        inert={!open}
      >
        <header className={styles.sheetHead}>
          <span>{title}</span>
          <button type="button" className={styles.close} onClick={onClose} aria-label="Fechar">
            ×
          </button>
        </header>
        <div className={styles.sheetBody}>{open && children}</div>
      </aside>
    </>
  )
}
