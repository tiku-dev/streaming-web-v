import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('hls.js', () => {
  class MockHls {
    static isSupported() {
      return false
    }
    static Events = {
      MANIFEST_PARSED: 'hlsManifestParsed',
      ERROR: 'hlsError',
    }
    static ErrorTypes = {
      NETWORK_ERROR: 'networkError',
      MEDIA_ERROR: 'mediaError',
    }
    on() {}
    loadSource() {}
    attachMedia() {}
    destroy() {}
  }
  return { default: MockHls }
})

import App from '../App'

const MOCK_CATEGORIES = [
  { id: 1, name: 'News', slug: 'news', online_channel_count: 1 },
  { id: 2, name: 'Sports', slug: 'sports', online_channel_count: 1 },
]

const MOCK_CHANNELS = [
  {
    id: 1,
    name: 'Global News Live',
    stream_url: 'https://example.com/news.m3u8',
    logo_url: '',
    category: { id: 1, name: 'News', slug: 'news' },
    country: 'US',
    language: 'English',
    is_online: true,
  },
  {
    id: 2,
    name: 'Premier Sports HD',
    stream_url: 'https://example.com/sports.m3u8',
    logo_url: '',
    category: { id: 2, name: 'Sports', slug: 'sports' },
    country: 'GB',
    language: 'English',
    is_online: true,
  },
  {
    id: 3,
    name: 'ESPN Deportes HD',
    stream_url: 'https://example.com/espn-deportes.m3u8',
    logo_url: '',
    category: { id: 2, name: 'Sports', slug: 'sports' },
    country: 'US',
    language: 'Spanish',
    is_online: true,
  },
]

const MOCK_SPORT_EVENTS = [
  {
    id: 101,
    title: 'Real Madrid vs Barcelona',
    sport: 'Soccer',
    league: 'La Liga',
    home_team: 'Real Madrid',
    away_team: 'Barcelona',
    home_logo: '',
    away_logo: '',
    home_score: '2',
    away_score: '1',
    status: 'live',
    status_detail: "68'",
    start_time: '2026-12-19T03:00:00Z',
    broadcast_names: ['ESPN Deportes', 'Real Madrid TV'],
    channel_count: 2,
    matched_channel_count: 1,
  },
  {
    id: 102,
    title: 'Los Angeles Lakers vs Boston Celtics',
    sport: 'Basketball',
    league: 'NBA',
    home_team: 'Los Angeles Lakers',
    away_team: 'Boston Celtics',
    home_logo: '',
    away_logo: '',
    home_score: '',
    away_score: '',
    status: 'upcoming',
    status_detail: 'Tonight',
    start_time: '2026-12-19T23:00:00Z',
    broadcast_names: ['TNT'],
    channel_count: 0,
    matched_channel_count: 0,
  },
]

function createFetchRouter() {
  return vi.fn(async (url, options = {}) => {
    const u = new URL(url, 'http://localhost:5173')
    if (u.pathname.endsWith('/health/')) {
      return new Response(
        JSON.stringify({ status: 'ok', online_channels: MOCK_CHANNELS.length }),
        { status: 200 },
      )
    }
    if (u.pathname.endsWith('/categories/')) {
      return new Response(JSON.stringify(MOCK_CATEGORIES), { status: 200 })
    }
    if (u.pathname.endsWith('/countries/')) {
      return new Response(JSON.stringify({ countries: ['GB', 'US'] }), {
        status: 200,
      })
    }
    if (u.pathname.endsWith('/sports/filters/')) {
      return new Response(
        JSON.stringify({
          sports: ['Basketball', 'Soccer'],
          leagues: ['La Liga', 'NBA'],
          window_hours: 24,
          last_synced_at: '2026-12-19T05:00:00Z',
          warning: '',
        }),
        { status: 200 },
      )
    }
    if (u.pathname.endsWith('/sports/sync/') && options.method === 'POST') {
      return new Response(
        JSON.stringify({
          synced: true,
          live_count: 1,
          upcoming_count: 1,
          last_synced_at: '2026-12-19T05:10:00Z',
          warning: '',
        }),
        { status: 200 },
      )
    }
    if (u.pathname === '/api/sports/101/') {
      return new Response(
        JSON.stringify({
          ...MOCK_SPORT_EVENTS[0],
          channels: [
            {
              ...MOCK_CHANNELS[2],
              match_source: 'linked',
              can_favorite: true,
              can_report: true,
            },
            {
              id: -501,
              name: 'La Liga Match Stream 1080p',
              stream_url: 'https://example.com/clasico-live.m3u8',
              logo_url: '',
              category: { id: 0, name: 'La Liga', slug: 'live-match' },
              country: '',
              language: 'Spanish',
              quality: '1080p',
              http_headers: {},
              is_online: true,
              match_source: 'event_stream',
              can_favorite: false,
              can_report: false,
            },
          ],
        }),
        { status: 200 },
      )
    }
    if (u.pathname === '/api/sports/102/') {
      return new Response(
        JSON.stringify({
          ...MOCK_SPORT_EVENTS[1],
          channels: [],
        }),
        { status: 200 },
      )
    }
    if (u.pathname.endsWith('/sports/')) {
      let items = [...MOCK_SPORT_EVENTS]
      const sport = u.searchParams.get('sport')
      const league = u.searchParams.get('league')
      const status = u.searchParams.get('status')
      const search = u.searchParams.get('search')
      if (sport) items = items.filter((ev) => ev.sport === sport)
      if (league) items = items.filter((ev) => ev.league === league)
      if (status) items = items.filter((ev) => ev.status === status)
      if (search) {
        const q = search.toLowerCase()
        items = items.filter((ev) => ev.title.toLowerCase().includes(q))
      }
      return new Response(
        JSON.stringify({ count: items.length, next: null, results: items }),
        { status: 200 },
      )
    }
    if (u.pathname.endsWith('/report/') && options.method === 'POST') {
      const id = Number(u.pathname.split('/').at(-3))
      return new Response(
        JSON.stringify({
          id,
          is_online: false,
          report_count: 1,
          message: 'Channel flagged offline for verification.',
        }),
        { status: 200 },
      )
    }
    if (u.pathname.endsWith('/channels/')) {
      let items = [...MOCK_CHANNELS]
      const cat = u.searchParams.get('category')
      const country = u.searchParams.get('country')
      const search = u.searchParams.get('search')
      if (cat) items = items.filter((c) => c.category?.slug === cat)
      if (country) items = items.filter((c) => c.country === country)
      if (search) {
        const q = search.toLowerCase()
        items = items.filter((c) => c.name.toLowerCase().includes(q))
      }
      return new Response(
        JSON.stringify({ count: items.length, next: null, results: items }),
        { status: 200 },
      )
    }
    return new Response(JSON.stringify({ detail: 'Not found' }), { status: 404 })
  })
}

describe('LiveTV App', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', createFetchRouter())
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('loads channels, filters by category and search, and persists favorites', async () => {
    const user = userEvent.setup()
    render(<App />)

    expect(await screen.findByText('Global News Live')).toBeInTheDocument()
    expect(screen.getByText('Premier Sports HD')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /Sports \(1\)/i }))
    await waitFor(() => {
      expect(screen.queryByText('Global News Live')).not.toBeInTheDocument()
    })
    expect(screen.getByText('Premier Sports HD')).toBeInTheDocument()

    await user.click(
      screen.getByRole('button', { name: /Add Premier Sports HD to favorites/i }),
    )

    await user.click(
      within(screen.getByRole('navigation', { name: 'Primary' })).getByRole(
        'button',
        { name: /^Favorites/i },
      ),
    )
    expect(screen.getByText('Premier Sports HD')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /^Browse$/i }))
    await user.click(screen.getByRole('button', { name: /All Channels/i }))

    const searchInput = screen.getByLabelText(/Search channels/i)
    await user.type(searchInput, 'Global')

    await waitFor(
      () => {
        expect(screen.getByText('Global News Live')).toBeInTheDocument()
        expect(screen.queryByText('Premier Sports HD')).not.toBeInTheDocument()
      },
      { timeout: 1500 },
    )
  }, 15000)

  it('opens player, submits broken stream report, and tests server settings', async () => {
    const user = userEvent.setup()
    render(<App />)

    const channelBtn = await screen.findByRole('button', {
      name: /^Global News Live/i,
    })
    await user.click(channelBtn)

    expect(
      screen.getByRole('region', { name: /Live player for Global News Live/i }),
    ).toBeInTheDocument()

    const reportBtns = screen.getAllByRole('button', { name: /Report Broken/i })
    await user.click(reportBtns[0])

    expect(screen.getByRole('heading', { name: 'Report Broken Stream' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Submit Report/i }))

    await waitFor(() => {
      expect(
        screen.getByText(/Channel flagged offline for verification\./i),
      ).toBeInTheDocument()
    })

    // Channel removed from browse list once marked offline
    expect(
      screen.queryByRole('button', { name: /Add Global News Live to favorites/i }),
    ).not.toBeInTheDocument()

    // Open Server Settings dialog and test connection
    await user.click(screen.getByRole('button', { name: /Backend server settings/i }))
    await user.click(screen.getByRole('button', { name: /Test Connection/i }))
    expect(
      await screen.findByText(/Connected! 3 online channels available\./i),
    ).toBeInTheDocument()
  })

  it('opens Sports tab, selects a match, and chooses among multiple channels', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(
      within(screen.getByRole('navigation', { name: 'Primary' })).getByRole(
        'button',
        { name: /^Sports$/i },
      ),
    )

    expect(await screen.findByText('Real Madrid')).toBeInTheDocument()
    expect(screen.getByText('Barcelona')).toBeInTheDocument()
    expect(screen.getByText('Los Angeles Lakers')).toBeInTheDocument()
    expect(screen.getByText('Next 24h')).toBeInTheDocument()
    expect(screen.getByText('Starts later • No stream yet')).toBeInTheDocument()
    expect(screen.getByText('2 live streams')).toBeInTheDocument()

    // Clicking an upcoming match shows no playable streaming channels before broadcast
    await user.click(
      screen.getByRole('button', { name: /Los Angeles Lakers.*Boston Celtics/i }),
    )
    expect(
      await screen.findByText(/Broadcast has not started yet/i),
    ).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Watch/i })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Close/i }))

    // Trigger live external sync via Refresh Live button
    await user.click(screen.getByRole('button', { name: /Refresh Live/i }))
    await waitFor(() => {
      expect(globalThis.fetch).toHaveBeenCalledWith(
        expect.stringContaining('/api/sports/sync/'),
        expect.objectContaining({ method: 'POST' }),
      )
    })

    // Filter by league chip then clear via All Leagues
    await user.click(screen.getByRole('button', { name: /^NBA$/i }))
    await waitFor(() => {
      expect(screen.queryByText('Real Madrid')).not.toBeInTheDocument()
    })
    expect(screen.getByText('Los Angeles Lakers')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /^All Leagues$/i }))
    expect(await screen.findByText('Real Madrid')).toBeInTheDocument()

    // Search for Real Madrid vs Barcelona
    const sportsSearch = screen.getByLabelText(/Search sports events/i)
    await user.type(sportsSearch, 'Real Madrid')
    await waitFor(
      () => {
        expect(screen.queryByText('Los Angeles Lakers')).not.toBeInTheDocument()
      },
      { timeout: 1500 },
    )

    // Click the live match card to reveal verified streams for this match
    await user.click(
      screen.getByRole('button', { name: /Real Madrid.*Barcelona/i }),
    )

    expect(
      await screen.findByText(/Choose a stream to watch \(2\)/i),
    ).toBeInTheDocument()
    expect(screen.getByText('ESPN Deportes HD')).toBeInTheDocument()
    expect(screen.getByText('La Liga Match Stream 1080p')).toBeInTheDocument()
    expect(screen.getByText('Live Broadcaster')).toBeInTheDocument()
    expect(screen.getByText('Match Stream')).toBeInTheDocument()

    // Watch first stream (broadcaster channel)
    await user.click(
      screen.getByRole('button', { name: /ESPN Deportes HD.*Watch/i }),
    )
    expect(
      screen.getByRole('region', { name: /Live player for ESPN Deportes HD/i }),
    ).toBeInTheDocument()

    // Switch to the second match-specific stream via player Switch Channel button
    await user.click(
      screen.getAllByRole('button', { name: /Switch Channel \(2\)/i })[0],
    )
    await user.click(
      screen.getByRole('button', { name: /La Liga Match Stream 1080p.*Watch/i }),
    )
    expect(
      screen.getByRole('region', {
        name: /Live player for La Liga Match Stream 1080p/i,
      }),
    ).toBeInTheDocument()
  }, 15000)
})
