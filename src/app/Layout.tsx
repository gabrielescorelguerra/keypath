import { NavLink, Outlet, ScrollRestoration, useLocation } from 'react-router'
import { useActiveSession } from '@/data'
import { useMidi } from '@/input'
import { BrandMark, Icon, type IconName } from '@/ui/Icon'
import { useConsult } from './consult.ts'
import { ConsultLayer } from './ConsultLayer.tsx'
import styles from './Layout.module.css'
import { MidiBridge } from './MidiBridge.tsx'
import { ProgressProvider } from './ProgressProvider.tsx'

const NAV: readonly { to: string; label: string; icon: IconName; end: boolean }[] = [
  { to: '/', label: 'Hoje', icon: 'home', end: true },
  { to: '/atlas', label: 'Atlas', icon: 'book', end: false },
  { to: '/pratica', label: 'Estúdio', icon: 'practice', end: false },
  { to: '/biblioteca', label: 'Consultar', icon: 'library', end: false },
  { to: '/configuracoes', label: 'Ajustes', icon: 'settings', end: false },
]

const navClass = ({ isActive }: { isActive: boolean }) =>
  isActive ? `${styles.link} ${styles.active}` : styles.link

function Sidebar() {
  const activeSession = useActiveSession()
  const midi = useMidi()
  const consult = useConsult()

  return (
    <aside className={styles.sidebar}>
      <NavLink to="/" className={styles.brand ?? ''} aria-label="KeyPath — início">
        <BrandMark />
        <span className={styles.brandName}>KeyPath</span>
      </NavLink>

      <nav aria-label="Principal" className={styles.nav}>
        {NAV.map((item) => (
          <NavLink key={item.to} to={item.to} end={item.end} className={navClass}>
            <Icon name={item.icon} className={styles.icon} />
            <span>{item.label}</span>
            {item.to === '/pratica' && activeSession && (
              <span className={styles.rec} title="Sessão em andamento">
                <span className="visually-hidden">(sessão em andamento)</span>
              </span>
            )}
          </NavLink>
        ))}
      </nav>

      {midi.status === 'ready' && (
        <NavLink to="/configuracoes" className={styles.midi ?? ''} title="Teclado MIDI">
          <span className={styles.midiDot} aria-hidden="true" />
          <span>
            {midi.devices.length > 0
              ? `MIDI: ${midi.devices[0]?.name ?? ''}`
              : 'MIDI: nenhum teclado'}
          </span>
        </NavLink>
      )}

      <button type="button" className={styles.quick} onClick={() => consult()}>
        <Icon name="search" className={styles.icon} />
        <span>Consulta rápida</span>
        <kbd className={styles.kbd}>/</kbd>
      </button>
    </aside>
  )
}

/** Conteúdo com animação de entrada a cada troca de página. */
function Main({ focus }: { readonly focus: boolean }) {
  const location = useLocation()
  return (
    <main className={styles.main} data-focus={focus}>
      <div key={location.pathname} className={`${styles.content} page-enter`}>
        <Outlet />
      </div>
    </main>
  )
}

export function Layout() {
  // A sessão guiada ocupa a tela toda: sem menu, só o programa e o relógio.
  const focus = useLocation().pathname === '/sessao'
  return (
    <ProgressProvider>
      <ConsultLayer>
        <MidiBridge />
        <div className={styles.shell} data-focus={focus}>
          {!focus && <Sidebar />}
          <Main focus={focus} />
        </div>
        <ScrollRestoration />
      </ConsultLayer>
    </ProgressProvider>
  )
}
