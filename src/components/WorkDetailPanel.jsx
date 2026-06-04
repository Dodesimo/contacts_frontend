import {
  formatAuthorList,
  formatCitationCount,
  formatConceptTags,
  formatVenue,
  formatVenueUrl,
  normalizeWorkId,
} from '../utils/workFormatters'

function EmptyValue() {
  return <span className="detail-empty">—</span>
}

function Section({ title, children }) {
  return (
    <section className="detail-section">
      <h3 className="detail-section__title">{title}</h3>
      {children}
    </section>
  )
}

function DetailRow({ label, children }) {
  return (
    <div className="detail-row">
      <span className="detail-row__label">{label}</span>
      <span className="detail-row__value">{children}</span>
    </div>
  )
}

function ConceptChips({ concepts }) {
  const tags = formatConceptTags(concepts, 20)
  if (tags.length === 0) return <EmptyValue />
  return (
    <div className="detail-chips">
      {tags.map((c) => (
        <span key={c.name} className="detail-chip">
          {c.name}
          {c.score != null && (
            <span className="detail-chip__score">{Math.round(c.score * 100)}%</span>
          )}
        </span>
      ))}
    </div>
  )
}

function AuthorsList({ authorships }) {
  const authors = formatAuthorList(authorships)
  if (authors.length === 0) return <EmptyValue />
  return (
    <ul className="detail-list">
      {authors.map((a, i) => (
        <li key={`${a.name}-${i}`}>
          <strong>{a.name}</strong>
          {a.orcid && (
            <>
              {' '}
              <a href={a.orcid} target="_blank" rel="noreferrer">
                ORCID
              </a>
            </>
          )}
          {a.institution && (
            <div className="detail-list__sub">{a.institution}</div>
          )}
        </li>
      ))}
    </ul>
  )
}

function WorkIdList({ ids, graphNodeIds, onSelectNode }) {
  if (!Array.isArray(ids) || ids.length === 0) return <EmptyValue />
  return (
    <ul className="detail-id-list">
      {ids.map((id) => {
        const normalized = normalizeWorkId(id)
        const inGraph = graphNodeIds?.has(normalized)
        return (
          <li key={id}>
            {inGraph ? (
              <button
                type="button"
                className="detail-link-btn"
                onClick={() => onSelectNode?.(normalized)}
              >
                {normalized}
              </button>
            ) : (
              <span>{normalized}</span>
            )}
          </li>
        )
      })}
    </ul>
  )
}

function AdjacencyTable({ adjacency, nodeMap, graphNodeIds, onSelectNode }) {
  if (!Array.isArray(adjacency) || adjacency.length === 0) {
    return <EmptyValue />
  }

  return (
    <div className="detail-table-wrap">
      <table className="detail-table">
        <thead>
          <tr>
            <th>Work</th>
            <th>Subtype</th>
            <th>Continued</th>
            <th>Context</th>
            <th>Score</th>
          </tr>
        </thead>
        <tbody>
          {adjacency.map((adj) => {
            const target = nodeMap?.get(adj.work_id)
            const title = target?.work?.title ?? adj.work_id
            const inGraph = graphNodeIds?.has(adj.work_id)
            return (
              <tr key={`${adj.work_id}-${adj.expansion_subtype}`}>
                <td>
                  {inGraph ? (
                    <button
                      type="button"
                      className="detail-link-btn"
                      onClick={() => onSelectNode?.(adj.work_id)}
                    >
                      {title.length > 40 ? `${title.slice(0, 40)}…` : title}
                    </button>
                  ) : (
                    title
                  )}
                </td>
                <td>{adj.expansion_subtype ?? '—'}</td>
                <td>{adj.continued ? 'yes' : 'no'}</td>
                <td>{adj.context ?? '—'}</td>
                <td>
                  {adj.relevancy_score != null
                    ? adj.relevancy_score.toFixed(3)
                    : '—'}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

export default function WorkDetailPanel({
  node,
  graphData,
  onSelectNode,
  onClose,
}) {
  if (!node) {
    return (
      <div className="detail-panel detail-panel--empty">
        <p>Click a node to view work details</p>
      </div>
    )
  }

  const work = node.work ?? {}
  const venue = formatVenue(work.primary_location)
  const venueUrl = formatVenueUrl(work.primary_location)
  const graphNodeIds = new Set(graphData?.nodes?.map((n) => n.id) ?? [])
  const nodeMap = new Map(graphData?.nodes?.map((n) => [n.id, n]) ?? [])

  return (
    <div className="detail-panel">
      <header className="detail-panel__header">
        <div>
          <h2 className="detail-panel__title">{work.title || node.id}</h2>
          <p className="detail-panel__meta">
            {[work.publication_year, work.type, work.language]
              .filter(Boolean)
              .join(' · ')}
            {work.is_oa != null && (
              <> · {work.is_oa ? 'Open Access' : 'Closed access'}</>
            )}
          </p>
        </div>
        {onClose && (
          <button type="button" className="detail-panel__close" onClick={onClose}>
            ×
          </button>
        )}
      </header>

      <div className="detail-panel__body">
        <Section title="Identifiers">
          <DetailRow label="OpenAlex ID">{work.openalex_id ?? node.id}</DetailRow>
          <DetailRow label="ID">{work.id ?? <EmptyValue />}</DetailRow>
          <DetailRow label="DOI">
            {work.doi ? (
              <a
                href={
                  work.doi.startsWith('http')
                    ? work.doi
                    : `https://doi.org/${work.doi}`
                }
                target="_blank"
                rel="noreferrer"
              >
                {work.doi}
              </a>
            ) : (
              <EmptyValue />
            )}
          </DetailRow>
        </Section>

        <Section title="Metrics">
          <DetailRow label="Cited by">
            {formatCitationCount(work.cited_by_count)}
          </DetailRow>
          <DetailRow label="References">
            {formatCitationCount(work.referenced_works_count)}
          </DetailRow>
        </Section>

        <Section title="Authors">
          <AuthorsList authorships={work.authorships} />
        </Section>

        <Section title="Venue">
          {venue ? (
            <>
              <p>{venue}</p>
              {venueUrl && (
                <a href={venueUrl} target="_blank" rel="noreferrer">
                  View source
                </a>
              )}
              {!venueUrl && work.primary_location && (
                <pre className="detail-pre">
                  {JSON.stringify(work.primary_location, null, 2)}
                </pre>
              )}
            </>
          ) : work.primary_location ? (
            <pre className="detail-pre">
              {JSON.stringify(work.primary_location, null, 2)}
            </pre>
          ) : (
            <EmptyValue />
          )}
        </Section>

        <Section title="Abstract">
          {work.abstract ? (
            <p className="detail-abstract">{work.abstract}</p>
          ) : (
            <EmptyValue />
          )}
        </Section>

        <Section title="Concepts">
          <ConceptChips concepts={work.concepts} />
        </Section>

        <Section title="References">
          <DetailRow label="Count">
            {formatCitationCount(work.referenced_works_count)}
          </DetailRow>
          {work.referenced_works_truncated && (
            <p className="detail-note">List truncated at 400 entries</p>
          )}
          <WorkIdList
            ids={work.referenced_works}
            graphNodeIds={graphNodeIds}
            onSelectNode={onSelectNode}
          />
        </Section>

        <Section title="Related works">
          <WorkIdList
            ids={work.related_works}
            graphNodeIds={graphNodeIds}
            onSelectNode={onSelectNode}
          />
        </Section>

        <Section title="Summary">
          {work.summary ?? <EmptyValue />}
        </Section>

        <Section title="Key findings">
          {work.key_findings ?? <EmptyValue />}
        </Section>

        <Section title="Adjacency">
          <AdjacencyTable
            adjacency={node.adjacency}
            nodeMap={nodeMap}
            graphNodeIds={graphNodeIds}
            onSelectNode={onSelectNode}
          />
        </Section>
      </div>
    </div>
  )
}
