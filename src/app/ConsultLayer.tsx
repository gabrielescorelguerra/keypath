import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { QuickConsult } from '@/features/biblioteca/QuickConsult'
import { Sheet } from '@/ui/Sheet'
import { ConsultContext, type ConsultRequest } from './consult.ts'

interface State {
  readonly open: boolean
  readonly selected: string | null
  readonly suggestions: readonly string[]
}

const CLOSED: State = { open: false, selected: null, suggestions: [] }

/** A consulta rápida, disponível no app inteiro. A tecla "/" abre de qualquer lugar. */
export function ConsultLayer({ children }: { readonly children: ReactNode }) {
  const [state, setState] = useState<State>(CLOSED)
  const open = useCallback(
    (request: ConsultRequest = {}) =>
      setState({
        open: true,
        selected: request.concept ?? null,
        suggestions: request.suggestions ?? [],
      }),
    [],
  )
  const close = useCallback(() => setState((s) => ({ ...s, open: false })), [])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return
      const target = event.target as HTMLElement | null
      if (target?.closest('input, textarea, select, [contenteditable="true"]')) return
      event.preventDefault()
      open()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <ConsultContext.Provider value={open}>
      {children}
      <Sheet open={state.open} title="Consulta rápida" onClose={close}>
        <QuickConsult
          suggestions={state.suggestions}
          selected={state.selected}
          onSelect={(selected) => setState((s) => ({ ...s, selected }))}
          autoFocus={state.selected === null}
        />
      </Sheet>
    </ConsultContext.Provider>
  )
}
