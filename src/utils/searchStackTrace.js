function truncate(text, max = 48) {
  if (!text) return ''
  return text.length > max ? `${text.slice(0, max)}…` : text
}

function buildContinuedTree(nodes) {
  const nodeById = new Map(nodes.map((n) => [n.id, n]))
  const continuedParents = new Map()
  const continuedChildren = new Map()

  for (const node of nodes) {
    for (const adj of node.adjacency ?? []) {
      if (!adj.continued || !nodeById.has(adj.work_id)) continue
      if (continuedParents.has(adj.work_id)) continue

      continuedParents.set(adj.work_id, node.id)
      if (!continuedChildren.has(node.id)) {
        continuedChildren.set(node.id, [])
      }
      continuedChildren.get(node.id).push(adj.work_id)
    }
  }

  const depth = new Map()
  const roots = nodes.filter((n) => !continuedParents.has(n.id)).map((n) => n.id)

  for (const root of roots) {
    depth.set(root, 0)
  }

  const queue = [...roots]
  while (queue.length > 0) {
    const id = queue.shift()
    for (const child of continuedChildren.get(id) ?? []) {
      if (!depth.has(child)) {
        depth.set(child, depth.get(id) + 1)
        queue.push(child)
      }
    }
  }

  for (const node of nodes) {
    if (!depth.has(node.id)) {
      depth.set(node.id, 0)
    }
  }

  return { nodeById, depth, continuedChildren, roots }
}

export function buildSearchStackTrace(nodes, meta) {
  if (!nodes?.length) {
    return { steps: [], maxLayer: 0 }
  }

  const { nodeById, depth, roots } = buildContinuedTree(nodes)
  const maxDepth = Math.max(0, ...depth.values())
  const steps = []

  const rootWorks = roots
    .map((id) => ({
      workId: id,
      title: nodeById.get(id)?.name ?? id,
    }))
    .sort((a, b) => a.title.localeCompare(b.title))

  steps.push({
    type: 'search',
    layer: 0,
    term: meta?.term ?? '',
    count: rootWorks.length,
    works: rootWorks,
  })

  for (let layerDepth = 0; layerDepth < maxDepth; layerDepth += 1) {
    const seeds = nodes
      .filter((n) => depth.get(n.id) === layerDepth && (n.adjacency?.length ?? 0) > 0)
      .sort((a, b) => (a.name || a.id).localeCompare(b.name || b.id))

    if (seeds.length === 0) continue

    steps.push({
      type: 'layer',
      layer: layerDepth + 1,
      label: `Layer ${layerDepth + 1}`,
    })

    const continuedIds = new Set()

    for (const seed of seeds) {
      const neighbors = (seed.adjacency ?? []).map((adj) => ({
        workId: adj.work_id,
        title: nodeById.get(adj.work_id)?.name ?? adj.work_id,
        continued: adj.continued,
        subtype: adj.expansion_subtype ?? 'related',
        score: adj.relevancy_score,
      }))

      for (const neighbor of neighbors) {
        if (neighbor.continued) {
          continuedIds.add(neighbor.workId)
        }
      }

      steps.push({
        type: 'expand',
        layer: layerDepth + 1,
        seedId: seed.id,
        seedTitle: seed.name || seed.id,
        neighborCount: neighbors.length,
        continuedCount: neighbors.filter((n) => n.continued).length,
        neighbors,
      })
    }

    const continuedWorks = [...continuedIds]
      .map((id) => ({
        workId: id,
        title: nodeById.get(id)?.name ?? id,
        score: nodes
          .flatMap((n) => n.adjacency ?? [])
          .find((a) => a.work_id === id && a.continued)?.relevancy_score,
      }))
      .sort((a, b) => (b.score ?? 0) - (a.score ?? 0))

    steps.push({
      type: 'bm25',
      layer: layerDepth + 1,
      selectedCount: continuedWorks.length,
      works: continuedWorks,
    })
  }

  if (meta?.errors?.length) {
    steps.push({
      type: 'errors',
      errors: meta.errors,
    })
  }

  return {
    steps,
    maxLayer: meta?.layers_completed ?? maxDepth + 1,
  }
}

export { truncate }
