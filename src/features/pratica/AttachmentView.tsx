import { useEffect, useState } from 'react'
import { deleteAttachment, getAttachmentBlob } from '@/data'
import { audioPlayer } from '@/audio'
import {
  decodeMidiFile,
  formatFileSize,
  parseYouTube,
  youTubeEmbedUrl,
  type Attachment,
  type RecordedNote,
} from '@/domain/practice'
import { Badge } from '@/ui/Badges'
import { Icon } from '@/ui/Icon'
import { isNativeApp } from '@/platform/native'
import { saveFile } from '@/platform/saveFile'
import { playNotes } from './playNotes.ts'
import styles from './Pratica.module.css'

const KIND_LABEL = { pdf: 'PDF', image: 'Imagem', midi: 'MIDI', youtube: 'YouTube' } as const
const KIND_ICON = { pdf: 'file', image: 'image', midi: 'note', youtube: 'video' } as const

/** URL temporária para o arquivo do anexo (liberada ao sair da tela). */
function useObjectUrl(attachment: Attachment): string | null {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    let created: string | null = null
    let cancelled = false
    void getAttachmentBlob(attachment).then((blob) => {
      if (cancelled || !blob || typeof URL.createObjectURL !== 'function') return
      created = URL.createObjectURL(blob)
      setUrl(created)
    })
    return () => {
      cancelled = true
      if (created) URL.revokeObjectURL(created)
    }
  }, [attachment])
  return url
}

/** Tocar um anexo MIDI (gravação ou arquivo importado) pelo som do app. */
function MidiPlayer({ attachment }: { readonly attachment: Attachment }) {
  const [notes, setNotes] = useState<readonly RecordedNote[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    void getAttachmentBlob(attachment).then(async (blob) => {
      if (!blob || cancelled) return
      try {
        const decoded = decodeMidiFile(new Uint8Array(await blob.arrayBuffer()))
        if (!cancelled) setNotes(decoded)
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Arquivo MIDI inválido.')
      }
    })
    return () => {
      cancelled = true
    }
  }, [attachment])

  if (error) return <p className="muted small">{error}</p>
  if (!notes) return null
  const seconds = notes.length ? Math.max(...notes.map((n) => n.start + n.duration)) : 0
  return (
    <span className="row" style={{ justifyContent: 'flex-start' }}>
      <button
        type="button"
        className="button sm"
        disabled={notes.length === 0}
        onClick={() => playNotes(notes)}
      >
        ▶ Ouvir
      </button>
      <button type="button" className="button ghost sm" onClick={() => audioPlayer.stop()}>
        Parar
      </button>
      <span className="muted small">
        {notes.length} notas · {Math.floor(seconds / 60)}:
        {String(Math.floor(seconds % 60)).padStart(2, '0')}
      </span>
    </span>
  )
}

function FileContent({ attachment }: { readonly attachment: Attachment }) {
  const url = useObjectUrl(attachment)
  if (!url) return null
  return (
    <>
      {attachment.kind === 'image' && (
        <img src={url} alt={attachment.name} className={styles.image} />
      )}
      {attachment.kind === 'pdf' && (
        <object
          data={url}
          type="application/pdf"
          className={styles.viewer}
          aria-label={attachment.name}
        >
          <p className="muted small">
            Não foi possível mostrar o PDF aqui. Use “Abrir em outra aba”.
          </p>
        </object>
      )}
      {attachment.kind === 'midi' && <MidiPlayer attachment={attachment} />}
      {isNativeApp ? (
        // No app Android não há abas nem downloads: o arquivo sai pelo "Compartilhar".
        <button
          type="button"
          className="button sm"
          onClick={() =>
            void getAttachmentBlob(attachment).then(
              (blob) => blob && saveFile(blob, attachment.name),
            )
          }
        >
          <Icon name="download" size={14} /> Salvar ou abrir em outro app
        </button>
      ) : (
        <span className="row" style={{ justifyContent: 'flex-start' }}>
          <a href={url} target="_blank" rel="noopener noreferrer" className="arrow-link xsmall">
            <Icon name="external" size={14} />
            Abrir em outra aba
          </a>
          <a href={url} download={attachment.name} className="arrow-link xsmall">
            <Icon name="download" size={14} />
            Baixar
          </a>
        </span>
      )}
    </>
  )
}

export function AttachmentView({ attachment }: { readonly attachment: Attachment }) {
  const video =
    attachment.kind === 'youtube' && attachment.url ? parseYouTube(attachment.url) : null

  return (
    <li className={styles.attachment}>
      <div className="row">
        <span className={styles.attachmentName}>
          <Icon name={KIND_ICON[attachment.kind]} size={16} />
          <Badge>{KIND_LABEL[attachment.kind]}</Badge> <strong>{attachment.name}</strong>
          {attachment.size !== null && (
            <span className="muted small"> · {formatFileSize(attachment.size)}</span>
          )}
        </span>
        <button
          type="button"
          className="button ghost sm"
          onClick={() => {
            if (window.confirm(`Remover o anexo "${attachment.name}"?`)) {
              void deleteAttachment(attachment.id)
            }
          }}
        >
          Remover
        </button>
      </div>
      {video ? (
        // O player é de outra origem (youtube-nocookie.com), então scripts + same-origin
        // não dão acesso ao app; o player do YouTube precisa dos dois.
        <iframe
          className={styles.video}
          src={youTubeEmbedUrl(video.videoId, attachment.startSeconds ?? video.startSeconds)}
          title={attachment.name}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          // oxlint-disable-next-line react/iframe-missing-sandbox
          sandbox="allow-scripts allow-same-origin allow-presentation allow-popups"
          loading="lazy"
        />
      ) : (
        attachment.kind !== 'youtube' && <FileContent attachment={attachment} />
      )}
    </li>
  )
}
