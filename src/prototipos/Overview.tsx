import { useState } from 'react'
import { BrandMark, Icon } from '@/ui/Icon'
import { AUDIT, MOODBOARD_NOTES, PROPOSALS, RECOMMENDATION, type DirectionId } from './proposals.ts'
import { ProposalText } from './ProposalText.tsx'
import styles from './proto.module.css'

/** Esboço da estrutura de cada direção (não é a tela: é a planta). */
function Plan({ id }: { readonly id: DirectionId }) {
  const ink = 'var(--color-text-3)'
  const wood = 'var(--console-bg)'
  const amber = 'var(--color-accent)'
  const olive = 'var(--color-olive)'
  const paper = 'var(--color-surface)'
  if (id === 'a') {
    return (
      <svg viewBox="0 0 240 150" className={styles.plan} aria-hidden="true">
        <rect x="1" y="1" width="238" height="148" rx="8" fill={paper} stroke={ink} />
        <rect x="1" y="1" width="26" height="148" rx="8" fill={wood} />
        {[22, 42, 62, 82].map((y, i) => (
          <circle key={y} cx="14" cy={y} r="4" fill={i === 0 ? amber : 'var(--console-text-3)'} />
        ))}
        <circle cx="14" cy="128" r="4" fill="none" stroke="var(--console-text-3)" />
        <rect x="40" y="18" width="120" height="10" rx="2" fill={ink} opacity=".5" />
        <rect x="40" y="36" width="120" height="56" rx="6" fill="none" stroke={amber} />
        <rect x="48" y="74" width="40" height="10" rx="3" fill={amber} />
        <rect x="170" y="36" width="58" height="56" rx="6" fill="none" stroke={ink} />
        <rect x="40" y="104" width="188" height="6" rx="2" fill={ink} opacity=".3" />
        <rect x="40" y="116" width="150" height="6" rx="2" fill={ink} opacity=".3" />
        <rect x="196" y="1" width="43" height="148" fill={olive} opacity=".14" />
        <text x="217" y="78" fontSize="9" fill={ink} textAnchor="middle">
          estante
        </text>
      </svg>
    )
  }
  if (id === 'b') {
    return (
      <svg viewBox="0 0 240 150" className={styles.plan} aria-hidden="true">
        <rect x="1" y="1" width="238" height="148" rx="8" fill={paper} stroke={ink} />
        <text x="120" y="30" fontSize="12" fill={ink} textAnchor="middle" fontFamily="serif">
          Quanto tempo você tem?
        </text>
        {[80, 120, 160].map((x, i) => (
          <rect
            key={x}
            x={x - 16}
            y="40"
            width="32"
            height="16"
            rx="8"
            fill={i === 1 ? amber : 'none'}
            stroke={i === 1 ? amber : ink}
          />
        ))}
        {[72, 88, 104, 120].map((y, i) => (
          <g key={y}>
            <text x="60" y={y + 4} fontSize="9" fill={ink} fontFamily="serif">
              {['I', 'II', 'III', 'IV'][i]}
            </text>
            <rect
              x="76"
              y={y - 2}
              width={[90, 110, 70, 50][i]}
              height="6"
              rx="2"
              fill={ink}
              opacity=".35"
            />
          </g>
        ))}
        <rect x="96" y="132" width="48" height="10" rx="3" fill={amber} />
      </svg>
    )
  }
  const nodes = [
    [40, 40, olive],
    [40, 100, olive],
    [100, 30, amber],
    [100, 75, ink],
    [100, 120, ink],
    [160, 50, ink],
    [160, 105, ink],
    [210, 75, ink],
  ] as const
  const edges = [
    [0, 2],
    [1, 3],
    [0, 3],
    [2, 5],
    [3, 5],
    [3, 6],
    [4, 6],
    [5, 7],
    [6, 7],
  ] as const
  return (
    <svg viewBox="0 0 240 150" className={styles.plan} aria-hidden="true">
      <rect x="1" y="1" width="238" height="148" rx="8" fill={paper} stroke={ink} />
      {edges.map(([from, to]) => {
        const a = nodes[from]
        const b = nodes[to]
        if (!a || !b) return null
        return (
          <path
            key={`${from}-${to}`}
            d={`M${a[0] + 12} ${a[1]} C ${a[0] + 36} ${a[1]}, ${b[0] - 36} ${b[1]}, ${b[0] - 12} ${b[1]}`}
            fill="none"
            stroke={ink}
            opacity=".5"
          />
        )
      })}
      {nodes.map(([x, y, color], i) => (
        <rect
          key={i}
          x={x - 14}
          y={y - 8}
          width="28"
          height="16"
          rx="4"
          fill={color === ink ? paper : color}
          stroke={color}
          opacity={color === ink && i > 4 ? 0.6 : 1}
        />
      ))}
    </svg>
  )
}

export function Overview({ go }: { readonly go: (screen: string) => void }) {
  const [open, setOpen] = useState<DirectionId | null>(null)
  return (
    <div className={styles.overview}>
      <header className={styles.ovHead}>
        <p className={styles.ovBrand}>
          <BrandMark size={18} /> KeyPath · redesign da experiência
        </p>
        <h1 className={styles.ovTitle}>Três maneiras de usar o KeyPath</h1>
        <p className={styles.ovLead}>
          Não são três temas sobre o mesmo layout. Cada direção organiza, navega e conduz o estudo
          de um jeito. Todas usam o conteúdo, os teclados e os exercícios reais do app, com um aluno
          de exemplo no meio do percurso. Nada aqui toca nos seus dados.
        </p>
      </header>

      <section className={styles.directions} aria-label="Direções">
        {PROPOSALS.map((p) => (
          <article key={p.id} className={styles.direction} data-pick={p.id === RECOMMENDATION.pick}>
            <Plan id={p.id} />
            <p className={styles.dirLetter}>
              Direção {p.letter}
              {p.id === RECOMMENDATION.pick && <span className={styles.pickTag}>recomendada</span>}
            </p>
            <h2 className={styles.dirName}>{p.name}</h2>
            <p className={styles.dirTagline}>{p.tagline}</p>
            <div className={styles.dirActions}>
              <button type="button" className="button primary" onClick={() => go(p.start)}>
                Experimentar
                <Icon name="arrow" size={16} />
              </button>
              <button
                type="button"
                className="button ghost"
                aria-expanded={open === p.id}
                onClick={() => setOpen(open === p.id ? null : p.id)}
              >
                {open === p.id ? 'Fechar proposta' : 'Ler a proposta'}
              </button>
            </div>
          </article>
        ))}
      </section>

      {open && (
        <section className={styles.ovProposal}>
          <ProposalText id={open} onTour={go} />
        </section>
      )}

      <section className={styles.ovSection} aria-labelledby="recomendacao">
        <div className={styles.ovAside}>
          <h2 id="recomendacao">Recomendação</h2>
        </div>
        <div className={styles.recommendation}>
          <p className={styles.recTitle}>{RECOMMENDATION.title}</p>
          {RECOMMENDATION.body.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
      </section>

      <section className={styles.ovSection} aria-labelledby="auditoria">
        <div className={styles.ovAside}>
          <h2 id="auditoria">O que a auditoria encontrou</h2>
          <p>
            18 rotas, 6 itens na navegação principal e 5 áreas de nível sempre visíveis. Os
            problemas de fundo são de arquitetura; a estética só os disfarçava.
          </p>
        </div>
        <ol className={styles.audit}>
          {AUDIT.map((item) => (
            <li key={item.title}>
              <strong>{item.title}</strong>
              <p>{item.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className={styles.ovSection} aria-labelledby="moodboard">
        <div className={styles.ovAside}>
          <h2 id="moodboard">Sobre o moodboard</h2>
        </div>
        <ul className={styles.notes}>
          {MOODBOARD_NOTES.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </section>

      <section className={styles.ovSection} aria-labelledby="como">
        <div className={styles.ovAside}>
          <h2 id="como">Como experimentar</h2>
        </div>
        <ul className={styles.notes}>
          <li>
            A barra flutuante embaixo troca de direção. “Sobre” abre a proposta da direção atual;
            “Reiniciar” volta o aluno de exemplo ao começo.
          </li>
          <li>
            Concluir partes da aula muda o progresso de verdade (só na memória): o Hoje, o mapa e a
            Evolução reagem.
          </li>
          <li>
            Os teclados tocam e aceitam cliques; com um teclado MIDI ligado, as notas também
            aparecem.
          </li>
          <li>Funciona no celular: cada direção tem uma composição própria para tela estreita.</li>
        </ul>
      </section>
    </div>
  )
}
