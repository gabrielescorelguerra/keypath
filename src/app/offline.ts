import { useSyncExternalStore } from 'react'

/**
 * Funcionar sem internet e instalar no aparelho: registra o service worker
 * (só no build de produção), entrega a ele a lista do que a página carregou (para
 * guardar já na primeira visita) e guarda o convite de instalação do navegador.
 */

interface InstallPrompt extends Event {
  prompt(): Promise<void>
  readonly userChoice: Promise<{ readonly outcome: 'accepted' | 'dismissed' }>
}

let installPrompt: InstallPrompt | null = null
let installed = false
const listeners = new Set<() => void>()
const notify = () => {
  for (const listener of listeners) listener()
}

function sendLoadedResources(worker: ServiceWorker | null) {
  if (!worker) return
  const urls = performance
    .getEntriesByType('resource')
    .map((entry) => entry.name)
    .filter((url) => url.startsWith(location.origin))
  worker.postMessage({ type: 'cache-urls', urls })
}

export function setupOffline() {
  if (typeof window === 'undefined') return
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    installPrompt = event as InstallPrompt
    notify()
  })
  window.addEventListener('appinstalled', () => {
    installed = true
    installPrompt = null
    notify()
  })
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js', { scope: './' }).then(
      async () => {
        const ready = await navigator.serviceWorker.ready
        sendLoadedResources(ready.active)
      },
      () => {},
    )
  })
}

export type InstallState = 'installed' | 'available' | 'unavailable'

function getInstallState(): InstallState {
  if (installed || window.matchMedia?.('(display-mode: standalone)').matches) return 'installed'
  return installPrompt ? 'available' : 'unavailable'
}

/** Se dá para instalar o app agora (o navegador ofereceu), ou se já está instalado. */
export function useInstallState(): InstallState {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    getInstallState,
    () => 'unavailable',
  )
}

/** Abre o convite de instalação do navegador. */
export async function promptInstall(): Promise<boolean> {
  if (!installPrompt) return false
  await installPrompt.prompt()
  const { outcome } = await installPrompt.userChoice
  installPrompt = null
  notify()
  return outcome === 'accepted'
}
