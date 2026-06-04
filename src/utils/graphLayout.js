import {
  forceCenter,
  forceCollide,
  forceLink,
  forceManyBody,
  forceSimulation,
} from 'd3-force'

const DEFAULTS = {
  padding: 100,
  labelHeight: 56,
}

function resolveId(ref) {
  if (!ref) return null
  return typeof ref === 'object' ? ref.id : ref
}

function computeLayers(nodes, links) {
  const nodeIds = nodes.map((n) => n.id)
  const nodeSet = new Set(nodeIds)
  const outEdges = new Map()
  const inDegree = new Map()

  for (const id of nodeIds) {
    outEdges.set(id, [])
    inDegree.set(id, 0)
  }

  for (const link of links) {
    const source = resolveId(link.source)
    const target = resolveId(link.target)
    if (!source || !target || !nodeSet.has(source) || !nodeSet.has(target)) {
      continue
    }
    outEdges.get(source).push(target)
    inDegree.set(target, (inDegree.get(target) ?? 0) + 1)
  }

  let roots = nodeIds.filter((id) => inDegree.get(id) === 0)
  if (roots.length === 0 && nodeIds.length > 0) {
    roots = [nodeIds[0]]
  }

  const layer = new Map()
  const queue = [...roots]
  for (const root of roots) {
    layer.set(root, 0)
  }

  while (queue.length > 0) {
    const id = queue.shift()
    const currentLayer = layer.get(id) ?? 0
    for (const target of outEdges.get(id) ?? []) {
      if (!layer.has(target)) {
        layer.set(target, currentLayer + 1)
        queue.push(target)
      }
    }
  }

  for (const id of nodeIds) {
    if (!layer.has(id)) {
      layer.set(id, 0)
    }
  }

  const layers = new Map()
  for (const id of nodeIds) {
    const l = layer.get(id)
    if (!layers.has(l)) layers.set(l, [])
    layers.get(l).push(id)
  }

  return layers
}

function hashId(id) {
  let hash = 0
  for (let i = 0; i < id.length; i += 1) {
    hash = (hash * 31 + id.charCodeAt(i)) | 0
  }
  return (hash % 1000) / 1000
}

function seedRadialPositions(nodes, links) {
  const layers = computeLayers(nodes, links)
  const positions = new Map()
  const radiusStep = 85

  for (const layerIndex of [...layers.keys()].sort((a, b) => a - b)) {
    const ids = layers.get(layerIndex)
    const count = ids.length

    ids.forEach((id, index) => {
      if (layerIndex === 0 && count === 1) {
        positions.set(id, { x: 0, y: 0 })
        return
      }

      const angle = (2 * Math.PI * index) / count - Math.PI / 2
      const jitter = (hashId(id) - 0.5) * 24
      const radius =
        layerIndex === 0
          ? 30 + jitter
          : layerIndex * radiusStep + jitter

      positions.set(id, {
        x: Math.cos(angle) * radius,
        y: Math.sin(angle) * radius,
      })
    })
  }

  return nodes.map((node) => {
    const pos = positions.get(node.id) ?? { x: 0, y: 0 }
    return { ...node, x: pos.x, y: pos.y }
  })
}

export function computeGraphLayout(nodes, links, options = {}) {
  const { padding, labelHeight } = { ...DEFAULTS, ...options }

  if (nodes.length === 0) {
    return { nodes: [], width: 400, height: 400 }
  }

  if (nodes.length === 1) {
    return {
      nodes: [{ ...nodes[0], x: padding + 120, y: padding + 80 }],
      width: 400,
      height: 300,
    }
  }

  const simNodes = seedRadialPositions(nodes, links)

  const simLinks = links
    .map((link) => ({
      source: resolveId(link.source),
      target: resolveId(link.target),
    }))
    .filter((link) => link.source && link.target)

  const linkDistance = Math.min(160, 70 + Math.sqrt(nodes.length) * 8)
  const chargeStrength = Math.min(-80, -500 / Math.sqrt(nodes.length))
  const collideRadius = 48 + Math.min(20, nodes.length * 0.05)
  const ticks = Math.min(600, 150 + nodes.length * 3)

  const simulation = forceSimulation(simNodes)
    .force(
      'link',
      forceLink(simLinks)
        .id((node) => node.id)
        .distance(linkDistance)
        .strength(0.85),
    )
    .force('charge', forceManyBody().strength(chargeStrength).distanceMax(900))
    .force('collide', forceCollide(collideRadius))
    .force('center', forceCenter(0, 0).strength(0.04))
    .stop()

  for (let i = 0; i < ticks; i += 1) {
    simulation.tick()
  }

  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity

  for (const node of simNodes) {
    minX = Math.min(minX, node.x)
    minY = Math.min(minY, node.y)
    maxX = Math.max(maxX, node.x)
    maxY = Math.max(maxY, node.y + labelHeight)
  }

  const offsetX = padding - minX
  const offsetY = padding - minY

  const layoutNodes = simNodes.map((node) => ({
    ...node,
    x: node.x + offsetX,
    y: node.y + offsetY,
  }))

  return {
    nodes: layoutNodes,
    width: maxX - minX + padding * 2,
    height: maxY - minY + padding * 2,
  }
}
