import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createMemoryRouter, RouterProvider } from 'react-router'
import '@fontsource-variable/fraunces/opsz.css'
import '@fontsource-variable/ibm-plex-sans/wght.css'
import '@fontsource/ibm-plex-mono/400.css'
import '@fontsource/ibm-plex-mono/500.css'
import '@/styles/global.css'
import { Prototypes } from './Prototypes.tsx'
import { ProtoProvider } from './ProtoProvider.tsx'

/**
 * Protótipos do redesign (docs/redesign.md). Entrada separada do app: não usa as rotas,
 * o banco nem o service worker do KeyPath. O roteador em memória só existe porque alguns
 * componentes reais (ex.: o botão de ouvir) têm links.
 */
const root = document.getElementById('root')
if (!root) throw new Error('Elemento #root não encontrado')

const router = createMemoryRouter([
  {
    path: '*',
    element: (
      <ProtoProvider>
        <Prototypes />
      </ProtoProvider>
    ),
  },
])

createRoot(root).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
)
