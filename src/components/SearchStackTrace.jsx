import { useMemo, useState } from 'react'
import { buildSearchStackTrace, truncate } from '../utils/searchStackTrace'

function WorkButton({ workId, title, onSelectNode, active }) {
  return (
    <button
      type="button"
      className={`stack-trace__work${active ? ' stack-trace__work--active' : ''}`}
      onClick={() => onSelectNode?.(workId)}
      title={title}
    >
      {truncate(title, 40)}
    </button>
  )
}

function NeighborList({ neighbors, onSelectNode, selectedNodeId }) {
  const [open, setOpen] = useState(false)
  const continued = neighbors.filter((n) => n.continued)
  const pruned = neighbors.filter((n) => !n.continued)

  if (neighbors.length === 0) {
    return <p className="stack-trace__muted">No neighbors</p>
  }

  return (
    <div className="stack-trace__neighbors">
      <button
        type="button"
        className="stack-trace__toggle"
        onClick={() => setOpen((value) => !value)}
      >
        {open ? 'Hide' : 'Show'} {neighbors.length} neighbors
        {' · '}
        {continued.length} continued
      </button>
      {open && (
        <ul className="stack-trace__neighbor-list">
          {continued.length > 0 && (
            <li className="stack-trace__neighbor-group">
              <span className="stack-trace__neighbor-label">Continued</span>
              <ul>
                {continued.map((n) => (
                  <li key={`${n.workId}-c`}>
                    <WorkButton
                      workId={n.workId}
                      title={n.title}
                      onSelectNode={onSelectNode}
                      active={selectedNodeId === n.workId}
                    />
                    <span className="stack-trace__tag">{n.subtype}</span>
                    {n.score != null && (
                      <span className="stack-trace__score">{n.score.toFixed(3)}</span>
                    )}
                  </li>
                ))}
              </ul>
            </li>
          )}
          {pruned.length > 0 && (
            <li className="stack-trace__neighbor-group">
              <span className="stack-trace__neighbor-label">Pruned</span>
              <ul>
                {pruned.map((n) => (
                  <li key={`${n.workId}-p`}>
                    <WorkButton
                      workId={n.workId}
                      title={n.title}
                      onSelectNode={onSelectNode}
                      active={selectedNodeId === n.workId}
                    />
                    <span className="stack-trace__tag stack-trace__tag--muted">
                      {n.subtype}
                    </span>
                  </li>
                ))}
              </ul>
            </li>
          )}
        </ul>
      )}
    </div>
  )
}

function StackStep({ step, onSelectNode, selectedNodeId }) {
  switch (step.type) {
    case 'search':
      return (
        <div className="stack-trace__step stack-trace__step--search">
          <div className="stack-trace__step-head">
            <span className="stack-trace__fn">search</span>
            <span className="stack-trace__args">(&quot;{step.term}&quot;)</span>
          </div>
          <p className="stack-trace__summary">{step.count} seed works</p>
          <ul className="stack-trace__work-list">
            {step.works.map((work) => (
              <li key={work.workId}>
                <WorkButton
                  workId={work.workId}
                  title={work.title}
                  onSelectNode={onSelectNode}
                  active={selectedNodeId === work.workId}
                />
              </li>
            ))}
          </ul>
        </div>
      )

    case 'layer':
      return (
        <div className="stack-trace__step stack-trace__step--layer">
          <span className="stack-trace__layer-label">{step.label}</span>
        </div>
      )

    case 'expand':
      return (
        <div className="stack-trace__step stack-trace__step--expand">
          <div className="stack-trace__step-head">
            <span className="stack-trace__fn">expand</span>
            <WorkButton
              workId={step.seedId}
              title={step.seedTitle}
              onSelectNode={onSelectNode}
              active={selectedNodeId === step.seedId}
            />
          </div>
          <p className="stack-trace__summary">
            {step.neighborCount} neighbors · {step.continuedCount} continued
          </p>
          <NeighborList
            neighbors={step.neighbors}
            onSelectNode={onSelectNode}
            selectedNodeId={selectedNodeId}
          />
        </div>
      )

    case 'bm25':
      return (
        <div className="stack-trace__step stack-trace__step--bm25">
          <div className="stack-trace__step-head">
            <span className="stack-trace__fn">bm25_rank</span>
            <span className="stack-trace__args">()</span>
          </div>
          <p className="stack-trace__summary">
            {step.selectedCount} works selected for next layer
          </p>
          {step.works.length > 0 && (
            <ul className="stack-trace__work-list">
              {step.works.map((work) => (
                <li key={work.workId}>
                  <WorkButton
                    workId={work.workId}
                    title={work.title}
                    onSelectNode={onSelectNode}
                    active={selectedNodeId === work.workId}
                  />
                  {work.score != null && (
                    <span className="stack-trace__score">{work.score.toFixed(3)}</span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )

    case 'errors':
      return (
        <div className="stack-trace__step stack-trace__step--errors">
          <span className="stack-trace__fn">errors</span>
          <ul className="stack-trace__error-list">
            {step.errors.map((err) => (
              <li key={err}>{err}</li>
            ))}
          </ul>
        </div>
      )

    default:
      return null
  }
}

export default function SearchStackTrace({
  graphData,
  meta,
  selectedNodeId,
  onSelectNode,
}) {
  const trace = useMemo(
    () => buildSearchStackTrace(graphData?.nodes ?? [], meta),
    [graphData?.nodes, meta],
  )

  if (!graphData?.nodes?.length) {
    return (
      <aside className="app-stack app-stack--empty">
        <p>Search trace appears here after a query</p>
      </aside>
    )
  }

  return (
    <aside className="app-stack">
      <header className="stack-trace__header">
        <h2 className="stack-trace__title">Search trace</h2>
        <p className="stack-trace__meta">
          {trace.maxLayer} layer{trace.maxLayer === 1 ? '' : 's'} ·{' '}
          {graphData.nodes.length} nodes
        </p>
      </header>
      <div className="stack-trace">
        {trace.steps.map((step, index) => (
          <StackStep
            key={`${step.type}-${step.layer ?? 0}-${step.seedId ?? index}`}
            step={step}
            onSelectNode={onSelectNode}
            selectedNodeId={selectedNodeId}
          />
        ))}
      </div>
    </aside>
  )
}
