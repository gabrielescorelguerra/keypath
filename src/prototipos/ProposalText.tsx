import { PROPOSALS, type DirectionId } from './proposals.ts'
import styles from './proto.module.css'

/** Conceito, arquitetura, navegação, fluxos e prós/contras de uma direção. */
export function ProposalText({
  id,
  onTour,
}: {
  readonly id: DirectionId
  readonly onTour: (screen: string) => void
}) {
  const p = PROPOSALS.find((proposal) => proposal.id === id)
  if (!p) return null
  return (
    <article className={styles.proposal}>
      <p className={styles.proposalLetter}>Direção {p.letter}</p>
      <h2 className={styles.proposalName}>{p.name}</h2>
      <p className={styles.proposalConcept}>{p.concept}</p>

      <div className={styles.tour}>
        {p.tour.map((stop) => (
          <button key={stop.screen} type="button" onClick={() => onTour(stop.screen)}>
            {stop.label}
          </button>
        ))}
      </div>

      <h3>Arquitetura da informação</h3>
      <ul>
        {p.architecture.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>

      <h3>Navegação</h3>
      <p>{p.navigation}</p>

      <h3>Fluxos principais</h3>
      <ol>
        {p.flows.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ol>

      <div className={styles.split}>
        <div>
          <h3>Sempre visível</h3>
          <ul>
            {p.visible.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
        <div>
          <h3>Sob demanda</h3>
          <ul>
            {p.onDemand.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
      </div>

      <div className={styles.split}>
        <div>
          <h3>Vantagens</h3>
          <ul className={styles.pros}>
            {p.pros.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
        <div>
          <h3>Desvantagens</h3>
          <ul className={styles.cons}>
            {p.cons.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
      </div>
    </article>
  )
}
