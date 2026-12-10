import { isDuration, type Duration } from './program.ts'

/** A sessão guiada guarda duração e movimento no endereço: dá para sair e voltar. */
export function sessionPath(minutes: Duration, step: number): string {
  return `/sessao?min=${minutes}&passo=${step + 1}`
}

const KEY = 'keypath.sessao.minutos'

/** Última duração escolhida (só uma conveniência: sem armazenamento, volta a 30). */
export function rememberedDuration(): Duration {
  try {
    const value = Number(window.localStorage.getItem(KEY))
    return isDuration(value) ? value : 30
  } catch {
    return 30
  }
}

export function rememberDuration(minutes: Duration): void {
  try {
    window.localStorage.setItem(KEY, String(minutes))
  } catch {
    // Sem armazenamento: a escolha vale só para esta visita.
  }
}
