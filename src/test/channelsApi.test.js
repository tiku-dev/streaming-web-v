import { afterEach, describe, expect, it, vi } from 'vitest'

import {
  ApiError,
  checkHealth,
  DEFAULT_API_BASE_URL,
  fetchChannels,
  normalizeBaseUrl,
  reportChannel,
} from '../api/channelsApi'

describe('channelsApi', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('normalizes API base URLs cleanly', () => {
    expect(normalizeBaseUrl('')).toBe(DEFAULT_API_BASE_URL)
    expect(normalizeBaseUrl('/api/')).toBe('/api')
    expect(normalizeBaseUrl('http://localhost:8000/')).toBe(
      'http://localhost:8000/api',
    )
    expect(normalizeBaseUrl('https://tv.example.com/api/')).toBe(
      'https://tv.example.com/api',
    )
  })

  it('builds channel query params and parses paginated response', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ count: 1, next: null, results: [{ id: 1 }] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    )

    const data = await fetchChannels('http://localhost:8000', {
      page: 2,
      pageSize: 20,
      category: 'sports',
      country: 'GB',
      search: 'premier',
    })

    expect(data.count).toBe(1)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    const calledUrl = fetchMock.mock.calls[0][0]
    expect(calledUrl).toContain('http://localhost:8000/api/channels/?')
    expect(calledUrl).toContain('page=2')
    expect(calledUrl).toContain('page_size=20')
    expect(calledUrl).toContain('category=sports')
    expect(calledUrl).toContain('country=GB')
    expect(calledUrl).toContain('search=premier')
  })

  it('posts broken stream reports and maps HTTP error details', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ id: 5, is_online: false, report_count: 1, message: 'Flagged offline' }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ detail: 'Throttled' }), { status: 429 }),
      )

    const ok = await reportChannel('/api', 5, { reason: 'offline', details: '404' })
    expect(ok.is_online).toBe(false)
    expect(fetchMock.mock.calls[0][1].method).toBe('POST')

    await expect(checkHealth('/api')).rejects.toThrow(ApiError)
  })
})
