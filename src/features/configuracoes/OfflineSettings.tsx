import { useEffect, useState } from 'react'
import { audioPlayer } from '@/audio'
import { promptInstall, useInstallState } from '@/app/offline'
import styles from './SettingsPage.module.css'

/** Há amostras de piano guardadas pelo service worker? */
async function pianoCached(): Promise<boolean> {
  try {
    if (typeof caches === 'undefined') return false
    const cache = await caches.open('keypath-samples')
    return (await cache.keys()).length > 0
  } catch {
    return false
  }
}

/** Usar sem internet: instalar o app e guardar o som de piano. */
export function OfflineSettings() {
  const install = useInstallState()
  const [piano, setPiano] = useState<'unknown' | 'cached' | 'loading' | 'failed'>('unknown')

  useEffect(() => {
    let cancelled = false
    void pianoCached().then((cached) => {
      if (!cancelled && cached) setPiano('cached')
    })
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <div className={`panel ${styles.controls}`}>
      <p className="small" style={{ margin: 0 }}>
        Depois da primeira visita, o KeyPath abre e funciona sem internet: aulas, exercícios,
        repertório, treino e modo palco. Seus dados já ficam neste aparelho. Vídeos do YouTube e
        links externos continuam precisando de internet.
      </p>

      <div className={styles.offlineRow}>
        <div>
          <strong>Som de piano</strong>
          <p className="small muted" style={{ margin: 0 }}>
            {piano === 'cached'
              ? 'Guardado neste aparelho — toca sem internet. ✓'
              : piano === 'failed'
                ? 'Não consegui baixar agora. Confira a internet e tente de novo.'
                : 'É baixado na primeira vez que toca. Baixe agora para ter sem internet.'}
          </p>
        </div>
        {piano !== 'cached' && (
          <button
            type="button"
            className="button sm"
            disabled={piano === 'loading'}
            onClick={() => {
              setPiano('loading')
              void audioPlayer.preload().then(async (ok) => {
                setPiano(ok || (await pianoCached()) ? 'cached' : 'failed')
              })
            }}
          >
            {piano === 'loading' ? 'Baixando…' : 'Baixar o som de piano'}
          </button>
        )}
      </div>

      <div className={styles.offlineRow}>
        <div>
          <strong>Instalar o app</strong>
          <p className="small muted" style={{ margin: 0 }}>
            {install === 'installed'
              ? 'O KeyPath está instalado neste aparelho. ✓'
              : install === 'available'
                ? 'Abre como um app, com ícone na tela inicial e sem a barra do navegador.'
                : 'No Chrome ou Edge: menu (⋮) → “Instalar KeyPath”. No iPhone e iPad (Safari): Compartilhar → “Adicionar à Tela de Início”.'}
          </p>
        </div>
        {install === 'available' && (
          <button type="button" className="button primary sm" onClick={() => void promptInstall()}>
            Instalar
          </button>
        )}
      </div>
    </div>
  )
}
