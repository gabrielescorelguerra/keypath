/*
 * Service worker do KeyPath: deixa o app abrir e funcionar sem internet.
 *
 * - Páginas: rede primeiro (para receber atualizações); sem rede, a cópia guardada.
 * - Arquivos do app (JS, CSS, fontes, ícones): guardados na primeira visita; os
 *   nomes têm hash, então a cópia guardada nunca fica velha.
 * - Amostras do piano (servidas por outro site): guardadas na primeira vez que
 *   tocam e reaproveitadas depois, com ou sem internet.
 */
const VERSION = 'v2'
const APP_CACHE = `keypath-app-${VERSION}`
const SAMPLES_CACHE = 'keypath-samples'
const SAMPLE_HOSTS = ['smpldsnds.github.io']
// Preenchido no build (vite.config.ts): todos os arquivos do app, para guardar na instalação.
const PRECACHE = []

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(APP_CACHE)
      .then((cache) => cache.addAll(['./', './index.html', './manifest.webmanifest', ...PRECACHE]))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith('keypath-app-') && key !== APP_CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  )
})

// A página manda a lista do que carregou, para guardar já na primeira visita.
self.addEventListener('message', (event) => {
  const data = event.data
  if (!data || data.type !== 'cache-urls' || !Array.isArray(data.urls)) return
  event.waitUntil(
    caches
      .open(APP_CACHE)
      .then((cache) =>
        Promise.all(
          data.urls.map((url) =>
            cache
              .match(url, { ignoreVary: true })
              .then((hit) => hit || cache.add(url).catch(() => undefined)),
          ),
        ),
      ),
  )
})

async function networkFirst(request) {
  const cache = await caches.open(APP_CACHE)
  try {
    const response = await fetch(request)
    if (response.ok) cache.put('./index.html', response.clone())
    return response
  } catch {
    return (
      (await cache.match('./index.html', { ignoreVary: true })) ||
      (await cache.match('./', { ignoreVary: true })) ||
      Response.error()
    )
  }
}

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName)
  // ignoreVary: o servidor pode responder com "Vary: Origin", e o pedido de um módulo
  // JS leva cabeçalhos diferentes do pedido que guardou o arquivo.
  const hit = await cache.match(request, { ignoreVary: true, ignoreSearch: false })
  if (hit) return hit
  const response = await fetch(request)
  // Respostas "opaque" (outro site sem CORS) também podem ser guardadas e tocadas.
  if (response.ok || response.type === 'opaque') cache.put(request, response.clone())
  return response
}

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (request.mode === 'navigate' && url.origin === self.location.origin) {
    event.respondWith(networkFirst(request))
    return
  }
  if (url.origin === self.location.origin) {
    event.respondWith(cacheFirst(request, APP_CACHE))
    return
  }
  if (SAMPLE_HOSTS.includes(url.hostname)) {
    event.respondWith(cacheFirst(request, SAMPLES_CACHE))
  }
})
