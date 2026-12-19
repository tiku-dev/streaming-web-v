import { useCallback, useEffect, useState } from 'react'

import {
  fetchSportEvents,
  fetchSportsFilters,
  triggerSportsSync,
} from '../api/channelsApi'
import { useDebouncedValue } from './useDebouncedValue'

export function useSportsEvents(baseUrl) {
  const [sports, setSports] = useState([])
  const [leagues, setLeagues] = useState([])
  const [selectedSport, setSelectedSport] = useState('')
  const [selectedLeague, setSelectedLeague] = useState('')
  const [selectedStatus, setSelectedStatus] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const debouncedSearch = useDebouncedValue(searchInput, 350)

  const [events, setEvents] = useState([])
  const [totalCount, setTotalCount] = useState(0)
  const [currentPage, setCurrentPage] = useState(1)
  const [hasMore, setHasMore] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [isRefreshingSync, setIsRefreshingSync] = useState(false)
  const [lastSyncedAt, setLastSyncedAt] = useState('')
  const [syncWarning, setSyncWarning] = useState('')
  const [error, setError] = useState(null)
  const [reloadToken, setReloadToken] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    async function loadFilters() {
      try {
        const data = await fetchSportsFilters(baseUrl, controller.signal, {
          windowHours: 24,
        })
        if (!active) return
        setSports(data.sports)
        setLeagues(data.leagues)
        if (data.lastSyncedAt) {
          setLastSyncedAt(data.lastSyncedAt)
        }
        setSyncWarning(data.warning || '')
      } catch (err) {
        if (!active || err?.name === 'AbortError') return
      }
    }

    loadFilters()
    return () => {
      active = false
      controller.abort()
    }
  }, [baseUrl, reloadToken])

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    async function loadFirstPage() {
      await Promise.resolve()
      if (!active) return
      setIsLoading(true)
      setError(null)

      try {
        const pageData = await fetchSportEvents(
          baseUrl,
          {
            page: 1,
            pageSize: 30,
            sport: selectedSport,
            league: selectedLeague,
            status: selectedStatus,
            search: debouncedSearch,
            windowHours: 24,
          },
          controller.signal,
        )
        if (!active) return
        setEvents(Array.isArray(pageData?.results) ? pageData.results : [])
        setTotalCount(pageData?.count ?? 0)
        setCurrentPage(1)
        setHasMore(Boolean(pageData?.next))
        setIsLoading(false)
      } catch (err) {
        if (!active || err?.name === 'AbortError') return
        setError(err?.message || 'Unable to load sports events.')
        setIsLoading(false)
      }
    }

    loadFirstPage()
    return () => {
      active = false
      controller.abort()
    }
  }, [
    baseUrl,
    selectedSport,
    selectedLeague,
    selectedStatus,
    debouncedSearch,
    reloadToken,
  ])

  const loadMore = useCallback(async () => {
    if (isLoading || isLoadingMore || !hasMore) return
    const nextPage = currentPage + 1
    setIsLoadingMore(true)

    try {
      const pageData = await fetchSportEvents(baseUrl, {
        page: nextPage,
        pageSize: 30,
        sport: selectedSport,
        league: selectedLeague,
        status: selectedStatus,
        search: debouncedSearch,
        windowHours: 24,
      })
      setEvents((prev) => [
        ...prev,
        ...(Array.isArray(pageData?.results) ? pageData.results : []),
      ])
      setTotalCount(pageData?.count ?? 0)
      setCurrentPage(nextPage)
      setHasMore(Boolean(pageData?.next))
    } catch (err) {
      setError(err?.message || 'Failed to load additional matches.')
    } finally {
      setIsLoadingMore(false)
    }
  }, [
    baseUrl,
    currentPage,
    debouncedSearch,
    hasMore,
    isLoading,
    isLoadingMore,
    selectedLeague,
    selectedSport,
    selectedStatus,
  ])

  const reload = useCallback(() => {
    setReloadToken((n) => n + 1)
  }, [])

  const syncAndReload = useCallback(async () => {
    if (isRefreshingSync) return
    setIsRefreshingSync(true)
    setSyncWarning('')
    try {
      const res = await triggerSportsSync(baseUrl, { windowHours: 24 })
      if (res?.last_synced_at) {
        setLastSyncedAt(res.last_synced_at)
      }
      if (res?.warning) {
        setSyncWarning(res.warning)
      }
    } catch (err) {
      setSyncWarning(
        err?.message || 'Unable to sync external sports schedules right now.',
      )
    } finally {
      setIsRefreshingSync(false)
      setReloadToken((n) => n + 1)
    }
  }, [baseUrl, isRefreshingSync])

  const clearFilters = useCallback(() => {
    setSelectedSport('')
    setSelectedLeague('')
    setSelectedStatus('')
    setSearchInput('')
  }, [])

  return {
    sports,
    leagues,
    selectedSport,
    setSelectedSport,
    selectedLeague,
    setSelectedLeague,
    selectedStatus,
    setSelectedStatus,
    searchInput,
    setSearchInput,
    events,
    totalCount,
    hasMore,
    isLoading,
    isLoadingMore,
    isRefreshingSync,
    lastSyncedAt,
    syncWarning,
    error,
    loadMore,
    reload,
    syncAndReload,
    clearFilters,
  }
}
