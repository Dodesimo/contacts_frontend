import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { computeGraphLayout } from '../utils/graphLayout'

const NODE_RADIUS = 10

function resolveId(ref) {
  if (!ref) return null
  return typeof ref === 'object' ? ref.id : ref
}

function buildNeighborMap(links) {
  const map = new Map()
  for (const link of links) {
    const source = resolveId(link.source)
    const target = resolveId(link.target)
    if (!source || !target) continue
    if (!map.has(source)) map.set(source, new Set())
    if (!map.has(target)) map.set(target, new Set())
    map.get(source).add(target)
    map.get(target).add(source)
  }
  return map
}

function truncate(text, max = 36) {
  if (!text) return ''
  return text.length > max ? `${text.slice(0, max)}…` : text
}

function buildNodeTooltip(node) {
  const work = node.work ?? {}
  const authors = (work.authorships ?? [])
    .slice(0, 5)
    .map((a) => a?.author?.display_name)
    .filter(Boolean)
    .join(', ')

  return [
    work.title || node.id,
    [work.publication_year, work.type, work.is_oa ? 'Open Access' : null]
      .filter(Boolean)
      .join(' · '),
    work.doi ? `DOI: ${work.doi}` : null,
    authors || null,
    node.abstractExcerpt || null,
    node.conceptTags?.length
      ? node.conceptTags.map((c) => c.name).join(' · ')
      : null,
    node.adjacencySummary || null,
  ]
    .filter(Boolean)
    .join('\n')
}

function buildLinkTooltip(link) {
  const continued = link.continued ? 'continued' : 'pruned'
  const score = link.relevancy_score != null ? link.relevancy_score.toFixed(3) : '—'
  return [
    link.subtype || 'edge',
    continued,
    `relevancy: ${score}`,
    link.context ? `context: ${link.context}` : null,
  ]
    .filter(Boolean)
    .join('\n')
}

function getNodePosition(nodeMap, id) {
  return nodeMap.get(id) ?? { x: 0, y: 0 }
}

function centerPan(viewportWidth, viewportHeight, layoutWidth, layoutHeight) {
  return {
    x: Math.max(24, (viewportWidth - layoutWidth) / 2),
    y: Math.max(24, (viewportHeight - layoutHeight) / 2),
  }
}

function panToNode(viewportWidth, viewportHeight, node) {
  return {
    x: viewportWidth / 2 - node.x,
    y: viewportHeight / 2 - node.y,
  }
}

export default function GraphView({
  graphData,
  selectedNode,
  hoveredNode,
  centerNodeId,
  centerToken,
  onNodeClick,
  onNodeHover,
  onBackgroundClick,
}) {
  const viewportRef = useRef(null)
  const panStartRef = useRef(null)
  const panMovedRef = useRef(false)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const [isPanning, setIsPanning] = useState(false)

  const neighborMap = useMemo(
    () => buildNeighborMap(graphData?.links ?? []),
    [graphData?.links],
  )

  const layout = useMemo(() => {
    if (!graphData?.nodes?.length) return null
    return computeGraphLayout(graphData.nodes, graphData.links)
  }, [graphData])

  const nodeMap = useMemo(() => {
    const map = new Map()
    for (const node of layout?.nodes ?? []) {
      map.set(node.id, node)
    }
    return map
  }, [layout?.nodes])

  useLayoutEffect(() => {
    const viewport = viewportRef.current
    if (!viewport || !layout) return
    setPan(
      centerPan(
        viewport.clientWidth,
        viewport.clientHeight,
        layout.width,
        layout.height,
      ),
    )
  }, [layout])

  useLayoutEffect(() => {
    if (!centerNodeId || centerToken == null || !layout || !viewportRef.current) {
      return
    }
    const node = layout.nodes.find((n) => n.id === centerNodeId)
    if (!node) return
    const viewport = viewportRef.current
    setPan(
      panToNode(viewport.clientWidth, viewport.clientHeight, node),
    )
  }, [centerNodeId, centerToken, layout])

  const handlePointerDown = useCallback((event) => {
    if (event.button !== 0) return
    if (event.target.closest('.graph-node')) return

    panMovedRef.current = false
    panStartRef.current = {
      originX: event.clientX - pan.x,
      originY: event.clientY - pan.y,
    }
    setIsPanning(true)
    viewportRef.current?.setPointerCapture(event.pointerId)
  }, [pan.x, pan.y])

  const handlePointerMove = useCallback((event) => {
    if (!panStartRef.current) return

    panMovedRef.current = true
    setPan({
      x: event.clientX - panStartRef.current.originX,
      y: event.clientY - panStartRef.current.originY,
    })
  }, [])

  const handlePointerUp = useCallback(
    (event) => {
      if (!panStartRef.current) return

      viewportRef.current?.releasePointerCapture(event.pointerId)
      panStartRef.current = null
      setIsPanning(false)

      if (!panMovedRef.current) {
        onBackgroundClick?.()
      }
    },
    [onBackgroundClick],
  )

  const activeId = hoveredNode?.id ?? selectedNode?.id ?? null
  const activeNeighbors = activeId ? neighborMap.get(activeId) : null

  const highlightNodes = useMemo(() => {
    if (!activeId) return null
    const set = new Set([activeId])
    activeNeighbors?.forEach((id) => set.add(id))
    return set
  }, [activeId, activeNeighbors])

  if (!graphData?.nodes?.length || !layout) {
    return (
      <div className="graph-view graph-view--empty">
        <p>No graph data</p>
      </div>
    )
  }

  function nodeClass(node) {
    const classes = ['graph-node']
    if (node.id === selectedNode?.id) classes.push('graph-node--selected')
    else if (node.id === hoveredNode?.id) classes.push('graph-node--hovered')
    else if (activeId && activeNeighbors?.has(node.id)) classes.push('graph-node--neighbor')
    else if (highlightNodes && !highlightNodes.has(node.id)) classes.push('graph-node--dimmed')
    return classes.join(' ')
  }

  function linkClass(link) {
    const classes = ['graph-edge']
    if (link.continued) classes.push('graph-edge--continued')
    else classes.push('graph-edge--pruned')

    if (highlightNodes) {
      const source = resolveId(link.source)
      const target = resolveId(link.target)
      const connected =
        highlightNodes.has(source) && highlightNodes.has(target)
      if (!connected) classes.push('graph-edge--dimmed')
    }
    return classes.join(' ')
  }

  function linkOpacity(link) {
    if (!highlightNodes) return 1
    const source = resolveId(link.source)
    const target = resolveId(link.target)
    return highlightNodes.has(source) && highlightNodes.has(target) ? 1 : 0.15
  }

  return (
    <div
      ref={viewportRef}
      className={`graph-viewport${isPanning ? ' graph-viewport--panning' : ''}`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      <div
        className="graph-canvas"
        style={{ transform: `translate(${pan.x}px, ${pan.y}px)` }}
      >
        <svg
          className="graph-svg"
          width={layout.width}
          height={layout.height}
          viewBox={`0 0 ${layout.width} ${layout.height}`}
        >
          <defs>
            <marker
              id="arrow-continued"
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#0a0a0a" />
            </marker>
            <marker
              id="arrow-pruned"
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="5"
              markerHeight="5"
              orient="auto-start-reverse"
            >
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#737373" />
            </marker>
          </defs>

          <rect
            className="graph-svg__bg"
            x={0}
            y={0}
            width={layout.width}
            height={layout.height}
            fill="transparent"
          />

          <g className="graph-edges">
            {graphData.links.map((link) => {
              const source = resolveId(link.source)
              const target = resolveId(link.target)
              const from = getNodePosition(nodeMap, source)
              const to = getNodePosition(nodeMap, target)
              const dx = to.x - from.x
              const dy = to.y - from.y
              const length = Math.hypot(dx, dy) || 1
              const ux = dx / length
              const uy = dy / length
              const x1 = from.x + ux * NODE_RADIUS
              const y1 = from.y + uy * NODE_RADIUS
              const x2 = to.x - ux * (NODE_RADIUS + 4)
              const y2 = to.y - uy * (NODE_RADIUS + 4)
              const key = `${source}->${target}-${link.subtype}`

              return (
                <g key={key} opacity={linkOpacity(link)}>
                  <title>{buildLinkTooltip(link)}</title>
                  <line
                    className={linkClass(link)}
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    markerEnd={
                      link.continued ? 'url(#arrow-continued)' : 'url(#arrow-pruned)'
                    }
                  />
                </g>
              )
            })}
          </g>

          <g className="graph-nodes">
            {layout.nodes.map((node) => {
              const work = node.work ?? {}
              const year = work.publication_year ?? '—'
              const citations = work.cited_by_count ?? 0

              return (
                <g
                  key={node.id}
                  className={nodeClass(node)}
                  transform={`translate(${node.x}, ${node.y})`}
                  onClick={(e) => {
                    e.stopPropagation()
                    onNodeClick?.(node)
                  }}
                  onMouseEnter={() => onNodeHover?.(node)}
                  onMouseLeave={() => onNodeHover?.(null)}
                >
                  <title>{buildNodeTooltip(node)}</title>
                  <circle className="graph-node__circle" r={NODE_RADIUS} />
                  <text className="graph-node__title" y={NODE_RADIUS + 16}>
                    {truncate(node.name, 42)}
                  </text>
                  <text className="graph-node__meta" y={NODE_RADIUS + 32}>
                    {year} · {Number(citations).toLocaleString()} cites
                  </text>
                  {node.authorLine && (
                    <text className="graph-node__meta" y={NODE_RADIUS + 46}>
                      {truncate(node.authorLine, 38)}
                    </text>
                  )}
                </g>
              )
            })}
          </g>
        </svg>
      </div>
    </div>
  )
}
