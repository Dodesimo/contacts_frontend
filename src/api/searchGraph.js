const DEFAULT_BASE_URL = 'https://contacts-devamms-projects-36f66b7f.vercel.app'

export function getApiBaseUrl() {
  return (import.meta.env.VITE_API_BASE_URL || DEFAULT_BASE_URL).replace(/\/$/, '')
}

export async function searchGraph(params) {
  const res = await fetch(`${getApiBaseUrl()}/search-graph`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  })

  if (!res.ok) {
    let message = `Request failed (${res.status})`
    try {
      const body = await res.json()
      if (body.detail) {
        message =
          typeof body.detail === 'string'
            ? body.detail
            : JSON.stringify(body.detail)
      }
    } catch {
      // ignore parse errors
    }
    throw new Error(message)
  }

  return res.json()
}
