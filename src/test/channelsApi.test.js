import { afterEach, describe, expect, it, vi } from 'vitest'

import {
  ApiError,
  checkHealth,
  DEFAULT_API_BASE_URL,
  fetchChannels,
  fetchSportEventDetail,
  fetchSportEvents,
  normalizeBaseUrl,
  reportChannel,
  triggerSportsSync,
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

  it('fetches sport events with filters and event detail', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ count: 1, next: null, results: [{ id: 10 }] }), {
          status: 200,
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ id: 10, channels: [{ id: 2 }, { id: 3 }] }), {
          status: 200,
        }),
      )

    const list = await fetchSportEvents('/api', {
      sport: 'Soccer',
      league: 'La Liga',
      status: 'live',
      search: 'Real Madrid',
      windowHours: 24,
    })
    expect(list.count).toBe(1)
    expect(fetchMock.mock.calls[0][0]).toContain('/api/sports/?')
    expect(fetchMock.mock.calls[0][0]).toContain('sport=Soccer')
    expect(fetchMock.mock.calls[0][0]).toContain('league=La+Liga')
    expect(fetchMock.mock.calls[0][0]).toContain('status=live')
    expect(fetchMock.mock.calls[0][0]).toContain('search=Real+Madrid')
    expect(fetchMock.mock.calls[0][0]).toContain('window_hours=24')

    const detail = await fetchSportEventDetail('/api', 10)
    expect(detail.channels).toHaveLength(2)
    expect(fetchMock.mock.calls[1][0]).toBe('/api/sports/10/')
  })

  it('triggers on-demand external sports sync via POST', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({ synced: true, live_count: 1, upcoming_count: 4 }),
        { status: 200 },
      ),
    )

    const result = await triggerSportsSync('/api', { windowHours: 24 })
    expect(result.synced).toBe(true)
    expect(fetchMock.mock.calls[0][0]).toBe('/api/sports/sync/?window_hours=24')
    expect(fetchMock.mock.calls[0][1].method).toBe('POST')
  })
})
