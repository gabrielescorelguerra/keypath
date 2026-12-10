/**
 * Repertório e sessões de prática — dados do usuário (D14): ficam no dispositivo,
 * entram no backup e nunca vão para o Git. Campos ausentes usam `null`.
 */

export type SongStatus = 'wishlist' | 'learning' | 'ready' | 'repertoire'

export const SONG_STATUSES: readonly SongStatus[] = ['learning', 'wishlist', 'ready', 'repertoire']

export const SONG_STATUS_LABEL: Readonly<Record<SongStatus, string>> = {
  wishlist: 'Quero aprender',
  learning: 'Estudando',
  ready: 'Pronta',
  repertoire: 'No repertório',
}

export interface Song {
  readonly id: string
  readonly title: string
  readonly artist: string | null
  /** Tom na notação canônica ("G", "Em"). */
  readonly key: string | null
  readonly bpm: number | null
  readonly styles: readonly string[]
  /** Competências que a música exige. */
  readonly competencies: readonly string[]
  readonly status: SongStatus
  readonly notes: string
  /** Cifra em texto (acordes acima da letra ou [C] no meio da letra). Ausente em músicas antigas. */
  readonly chart?: string
  readonly createdAt: string
  readonly updatedAt: string
}

export type AttachmentKind = 'pdf' | 'image' | 'midi' | 'youtube'

export interface Attachment {
  readonly id: string
  readonly songId: string
  readonly kind: AttachmentKind
  readonly name: string
  /** Arquivo guardado no banco (pdf, imagem, midi). */
  readonly blobId: string | null
  readonly mimeType: string | null
  readonly size: number | null
  /** Link (YouTube). */
  readonly url: string | null
  /** Segundo inicial do vídeo. */
  readonly startSeconds: number | null
  readonly createdAt: string
}

export interface SessionSong {
  readonly songId: string
  readonly minutes: number
  readonly note: string
}

export interface PracticeSession {
  readonly id: string
  readonly startedAt: string
  /** null enquanto a sessão está em andamento. */
  readonly endedAt: string | null
  readonly focus: string | null
  readonly songs: readonly SessionSong[]
  readonly notes: string
}

/** Uma música no repertório do dia (ensaio ou culto). */
export interface SetlistItem {
  readonly songId: string
  /** Tom em que será tocada hoje; `null` = o tom da música. */
  readonly key: string | null
  /** Timbre ou registro do teclado ("Pad + piano, registro 12"). */
  readonly sound: string
  /** Combinados e transição para a próxima ("pad em Ré, entra o líder"). */
  readonly note: string
}

/** Repertório do dia: a lista de músicas de um ensaio ou culto, em ordem. */
export interface Setlist {
  readonly id: string
  readonly title: string
  /** Data (AAAA-MM-DD) ou `null`. */
  readonly date: string | null
  readonly items: readonly SetlistItem[]
  readonly notes: string
  readonly createdAt: string
  readonly updatedAt: string
}
