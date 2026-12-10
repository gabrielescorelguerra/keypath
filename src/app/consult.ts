import { createContext, useContext } from 'react'

export interface ConsultRequest {
  /** Verbete para abrir direto; sem ele, abre a busca. */
  readonly concept?: string | null
  /** Verbetes citados no que se está fazendo, sugeridos no topo da busca. */
  readonly suggestions?: readonly string[]
}

export const ConsultContext = createContext<(request?: ConsultRequest) => void>(() => {})

/** Abre a consulta rápida (verbetes e acordes) por cima de qualquer página. */
export function useConsult(): (request?: ConsultRequest) => void {
  return useContext(ConsultContext)
}
