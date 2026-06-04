export function formatAuthorLine(authorships, maxAuthors = 2) {
  if (!Array.isArray(authorships) || authorships.length === 0) {
    return null
  }

  const names = authorships
    .map((a) => a?.author?.display_name)
    .filter(Boolean)

  if (names.length === 0) return null
  if (names.length === 1) return names[0]
  if (names.length <= maxAuthors) return names.join(', ')
  return `${names.slice(0, maxAuthors).join(', ')} et al.`
}

export function formatAuthorList(authorships) {
  if (!Array.isArray(authorships)) return []

  return authorships.map((a) => ({
    name: a?.author?.display_name ?? 'Unknown',
    orcid: a?.author?.orcid ?? null,
    institution:
      a?.institutions?.[0]?.display_name ??
      a?.raw_affiliation_strings?.[0] ??
      null,
  }))
}

export function formatConceptTags(concepts, limit = 3) {
  if (!Array.isArray(concepts)) return []

  return [...concepts]
    .sort((a, b) => (b.score ?? 0) - (a.score ?? 0))
    .slice(0, limit)
    .map((c) => ({
      name: c.display_name ?? c.id ?? 'Concept',
      score: c.score ?? null,
    }))
}

export function formatVenue(primaryLocation) {
  if (!primaryLocation) return null
  return (
    primaryLocation.source?.display_name ??
    primaryLocation.raw_source_name ??
    null
  )
}

export function formatVenueUrl(primaryLocation) {
  if (!primaryLocation) return null
  return primaryLocation.landing_page_url ?? primaryLocation.pdf_url ?? null
}

export function formatAbstractExcerpt(abstract, maxLen = 160) {
  if (!abstract || typeof abstract !== 'string') return null
  const trimmed = abstract.trim()
  if (trimmed.length <= maxLen) return trimmed
  return `${trimmed.slice(0, maxLen).trim()}…`
}

export function formatCitationCount(count) {
  if (count == null) return '0'
  return Number(count).toLocaleString()
}

export function computeNodeVal(citedByCount, degree) {
  const citations = Math.sqrt(Math.max(citedByCount ?? 1, 1))
  const connections = Math.sqrt(Math.max(degree ?? 1, 1))
  return Math.max(4, citations + connections * 0.5)
}

export function normalizeWorkId(id) {
  if (!id) return null
  const str = String(id)
  const match = str.match(/W\d+/i)
  return match ? match[0].toUpperCase() : str
}

export function adjacencySummary(adjacency) {
  if (!Array.isArray(adjacency) || adjacency.length === 0) {
    return 'No neighbors'
  }
  const continued = adjacency.filter((a) => a.continued).length
  const pruned = adjacency.length - continued
  return `${continued} continued · ${pruned} pruned`
}
