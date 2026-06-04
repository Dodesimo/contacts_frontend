import {
  adjacencySummary,
  computeNodeVal,
  formatAbstractExcerpt,
  formatAuthorLine,
  formatConceptTags,
  formatVenue,
} from './workFormatters'

export function transformGraphResponse(response) {
  const nodeIds = new Set(response.nodes.map((n) => n.id))

  const links = []
  const linkKeys = new Set()
  const degreeMap = new Map()

  for (const node of response.nodes) {
    degreeMap.set(node.id, 0)
  }

  for (const node of response.nodes) {
    for (const adj of node.adjacency ?? []) {
      const key = `${node.id}->${adj.work_id}`
      if (linkKeys.has(key) || !nodeIds.has(adj.work_id)) {
        continue
      }
      linkKeys.add(key)
      degreeMap.set(node.id, (degreeMap.get(node.id) ?? 0) + 1)
      degreeMap.set(adj.work_id, (degreeMap.get(adj.work_id) ?? 0) + 1)
      links.push({
        source: node.id,
        target: adj.work_id,
        continued: adj.continued,
        subtype: adj.expansion_subtype,
        relevancy_score: adj.relevancy_score,
        context: adj.context,
      })
    }
  }

  const nodes = response.nodes.map((n) => {
    const work = n.work ?? {}
    const degree = degreeMap.get(n.id) ?? 0
    const conceptTags = formatConceptTags(work.concepts)

    return {
      id: n.id,
      name: work.title || n.id,
      work,
      adjacency: n.adjacency ?? [],
      authorLine: formatAuthorLine(work.authorships),
      conceptTags,
      venue: formatVenue(work.primary_location),
      nodeVal: computeNodeVal(work.cited_by_count, degree),
      degree,
      abstractExcerpt: formatAbstractExcerpt(work.abstract),
      adjacencySummary: adjacencySummary(n.adjacency),
    }
  })

  return { nodes, links }
}
