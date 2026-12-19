export const DEFAULT_API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || '/api'

export class ApiError extends Error {
  constructor(message, status = null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export function normalizeBaseUrl(rawUrl) {
  const trimmed = (rawUrl || '').trim().replace(/\/+$/, '')
  if (!trimmed) {
    return DEFAULT_API_BASE_URL
  }
  if (trimmed === '/api' || trimmed.endsWith('/api')) {
    return trimmed
  }
  return `${trimmed}/api`
}

async function requestJson(
  baseUrl,
  path,
  { method = 'GET', body, signal, timeoutMs = 15000 } = {},
) {
  const normalizedBase = normalizeBaseUrl(baseUrl)
  const url = `${normalizedBase}${path}`

  const controller = new AbortController()
  let timedOut = false
  const timeoutId = setTimeout(() => {
    timedOut = true
    controller.abort()
  }, timeoutMs)

  const onExternalAbort = () => controller.abort()
  if (signal) {
    if (signal.aborted) {
      clearTimeout(timeoutId)
      throw new DOMException('Aborted', 'AbortError')
    }
    signal.addEventListener('abort', onExternalAbort, { once: true })
  }

  try {
    const response = await fetch(url, {
      method,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    })

    const text = await response.text()
    let data = null
    if (text) {
      try {
        data = JSON.parse(text)
      } catch {
        data = null
      }
    }

    if (!response.ok) {
      const detail =
        data && typeof data.detail === 'string'
          ? data.detail
          : `Server returned an error (${response.status}).`
      throw new ApiError(detail, response.status)
    }

    return data
  } catch (err) {
    if (err instanceof ApiError) {
      throw err
    }
    if (err?.name === 'AbortError') {
      if (timedOut) {
        throw new ApiError(
          'Request timed out. Check your connection and server URL.',
        )
      }
      throw err
    }
    throw new ApiError(
      'Could not connect to the LiveTV backend. Verify the server is running.',
    )
  } finally {
    clearTimeout(timeoutId)
    if (signal) {
      signal.removeEventListener('abort', onExternalAbort)
    }
  }
}

export function checkHealth(baseUrl, signal) {
  return requestJson(baseUrl, '/health/', { signal, timeoutMs: 8000 })
}

export function fetchCategories(baseUrl, signal) {
  return requestJson(baseUrl, '/categories/', { signal })
}

export async function fetchCountries(baseUrl, signal) {
  const data = await requestJson(baseUrl, '/countries/', { signal })
  return Array.isArray(data?.countries) ? data.countries : []
}

export function fetchChannels(
  baseUrl,
  { page = 1, pageSize = 30, category, country, search, ids } = {},
  signal,
) {
  const params = new URLSearchParams({
    page: String(page),
    page_size: String(pageSize),
  })

  if (category) {
    params.set('category', category)
  }
  if (country) {
    params.set('country', country)
  }
  if (search && search.trim()) {
    params.set('search', search.trim())
  }
  if (Array.isArray(ids) && ids.length > 0) {
    params.set('ids', ids.join(','))
  }

  return requestJson(baseUrl, `/channels/?${params.toString()}`, { signal })
}

export function reportChannel(
  baseUrl,
  channelId,
  { reason = 'offline', details = '' } = {},
) {
  return requestJson(baseUrl, `/channels/${channelId}/report/`, {
    method: 'POST',
    body: { reason, details },
  })
}

export async function fetchSportsFilters(baseUrl, signal, { windowHours = 24 } = {}) {
  const params = new URLSearchParams({ window_hours: String(windowHours) })
  const data = await requestJson(baseUrl, `/sports/filters/?${params.toString()}`, {
    signal,
  })
  return {
    sports: Array.isArray(data?.sports) ? data.sports : [],
    leagues: Array.isArray(data?.leagues) ? data.leagues : [],
    windowHours: data?.window_hours ?? windowHours,
    lastSyncedAt: data?.last_synced_at || '',
    warning: data?.warning || '',
    onlineSportsChannels: data?.online_sports_channels ?? 0,
  }
}

export function fetchSportEvents(
  baseUrl,
  {
    page = 1,
    pageSize = 30,
    sport,
    league,
    status,
    search,
    windowHours = 24,
  } = {},
  signal,
) {
  const params = new URLSearchParams({
    page: String(page),
    page_size: String(pageSize),
    window_hours: String(windowHours),
  })
  if (sport) {
    params.set('sport', sport)
  }
  if (league) {
    params.set('league', league)
  }
  if (status) {
    params.set('status', status)
  }
  if (search && search.trim()) {
    params.set('search', search.trim())
  }
  return requestJson(baseUrl, `/sports/?${params.toString()}`, { signal })
}

export function triggerSportsSync(baseUrl, { windowHours = 24 } = {}, signal) {
  const params = new URLSearchParams({ window_hours: String(windowHours) })
  return requestJson(baseUrl, `/sports/sync/?${params.toString()}`, {
    method: 'POST',
    signal,
    timeoutMs: 25000,
  })
}

export function fetchSportEventDetail(baseUrl, eventId, signal) {
  return requestJson(baseUrl, `/sports/${eventId}/`, { signal })
}

