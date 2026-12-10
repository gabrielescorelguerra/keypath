import { useEffect, useState } from 'react'
import { BrandMark, Icon } from '@/ui/Icon'
import { DirectionA } from './a/DirectionA.tsx'
import { DirectionB } from './b/DirectionB.tsx'
import { DirectionC } from './c/DirectionC.tsx'
import { Overview } from './Overview.tsx'
import { PROPOSALS, type DirectionId } from './proposals.ts'
import { useProto } from './progress.ts'
import { Sheet } from './shared/Pieces.tsx'
import { ProposalText } from './ProposalText.tsx'
import styles from './proto.module.css'

/** Tela atual, guardada no endereço (#a-aula) para poder recarregar e compartilhar. */
const read = () => window.location.hash.replace(/^#/, '') || 'visao'

function useScreen(): [string, (screen: string) => void] {
  const [screen, setScreen] = useState(read)
  useEffect(() => {
    const onHash = () => setScreen(read())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  const go = (next: string) => {
    if (next === screen) return
    window.location.hash = next
    window.scrollTo({ top: 0 })
  }
  return [screen, go]
}

export function Prototypes() {
  const [screen, go] = useScreen()
  const [about, setAbout] = useState(false)
  const { reset } = useProto()
  const direction = (['a', 'b', 'c'] as const).find((d) => screen.startsWith(`${d}-`)) ?? null

  return (
    <>
      {direction === null && <Overview go={go} />}
      {direction === 'a' && <DirectionA screen={screen} go={go} />}
      {direction === 'b' && <DirectionB screen={screen} go={go} />}
      {direction === 'c' && <DirectionC screen={screen} go={go} />}

      <nav className={styles.switcher} aria-label="Protótipos">
        <button
          type="button"
          className={styles.switchHome}
          data-active={direction === null}
          onClick={() => go('visao')}
          title="Visão geral das propostas"
        >
          <BrandMark size={16} />
          <span className={styles.switchLabel}>Propostas</span>
        </button>
        {PROPOSALS.map((p) => (
          <button
            key={p.id}
            type="button"
            className={styles.switchItem}
            data-active={direction === p.id}
            onClick={() => go(p.start)}
            title={p.name}
          >
            {p.letter}
          </button>
        ))}
        {direction && (
          <>
            <span className={styles.switchSep} aria-hidden="true" />
            <button type="button" className={styles.switchText} onClick={() => setAbout(true)}>
              Sobre {direction.toUpperCase()}
            </button>
            <button
              type="button"
              className={styles.switchText}
              onClick={reset}
              title="Volta o aluno de exemplo ao estado inicial"
            >
              <Icon name="back" size={14} />
              <span className={styles.switchLabel}>Reiniciar</span>
            </button>
          </>
        )}
      </nav>

      <Sheet
        open={about && direction !== null}
        title={direction ? `Direção ${direction.toUpperCase()}` : ''}
        onClose={() => setAbout(false)}
        wide
      >
        {direction && (
          <ProposalText
            id={direction satisfies DirectionId}
            onTour={(next) => {
              setAbout(false)
              go(next)
            }}
          />
        )}
      </Sheet>
    </>
  )
}
