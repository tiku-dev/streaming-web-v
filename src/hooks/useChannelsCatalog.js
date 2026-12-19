import { useCallback, useEffect, useState } from 'react'

import {
  fetchCategories,
  fetchChannels,
  fetchCountries,
} from '../api/channelsApi'
import { useDebouncedValue } from './useDebouncedValue'

export function useChannelsCatalog(baseUrl) {
  const [categories, setCategories] = useState([])
  const [countries, setCountries] = useState([])
  const [selectedCategory, setSelectedCategory] = useState('')
  const [selectedCountry, setSelectedCountry] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const debouncedSearch = useDebouncedValue(searchInput, 350)

  const [channels, setChannels] = useState([])
  const [totalCount, setTotalCount] = useState(0)
  const [currentPage, setCurrentPage] = useState(1)
  const [hasMore, setHasMore] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [error, setError] = useState(null)
  const [reloadToken, setReloadToken] = useState(0)

  // Fetch categories & countries when backend URL or reloadToken changes.
  useEffect(() => {
    const controller = new AbortController()
    let active = true

    async function loadMetadata() {
      try {
        const [cats, countryList] = await Promise.all([
          fetchCategories(baseUrl, controller.signal),
          fetchCountries(baseUrl, controller.signal),
        ])
        if (!active) return
        setCategories(Array.isArray(cats) ? cats : [])
        setCountries(Array.isArray(countryList) ? countryList : [])
      } catch (err) {
        if (!active || err?.name === 'AbortError') return
        // Channel list error handling surfaces connection issues.
      }
    }

    loadMetadata()
    return () => {
      active = false
      controller.abort()
    }
  }, [baseUrl, reloadToken])

  // Fetch page 1 of channels whenever filters, search, or baseUrl change.
  useEffect(() => {
    const controller = new AbortController()
    let active = true

    async function loadFirstPage() {
      await Promise.resolve()
      if (!active) return
      setIsLoading(true)
      setError(null)

      try {
        const pageData = await fetchChannels(
          baseUrl,
          {
            page: 1,
            pageSize: 30,
            category: selectedCategory,
            country: selectedCountry,
            search: debouncedSearch,
          },
          controller.signal,
        )
        if (!active) return
        setChannels(Array.isArray(pageData?.results) ? pageData.results : [])
        setTotalCount(pageData?.count ?? 0)
        setCurrentPage(1)
        setHasMore(Boolean(pageData?.next))
        setIsLoading(false)
      } catch (err) {
        if (!active || err?.name === 'AbortError') return
        setError(err?.message || 'Unable to load channels.')
        setIsLoading(false)
      }
    }

    loadFirstPage()
    return () => {
      active = false
      controller.abort()
    }
  }, [baseUrl, selectedCategory, selectedCountry, debouncedSearch, reloadToken])

  const loadMore = useCallback(async () => {
    if (isLoading || isLoadingMore || !hasMore) return
    const nextPage = currentPage + 1
    setIsLoadingMore(true)

    try {
      const pageData = await fetchChannels(baseUrl, {
        page: nextPage,
        pageSize: 30,
        category: selectedCategory,
        country: selectedCountry,
        search: debouncedSearch,
      })
      setChannels((prev) => [
        ...prev,
        ...(Array.isArray(pageData?.results) ? pageData.results : []),
      ])
      setTotalCount(pageData?.count ?? 0)
      setCurrentPage(nextPage)
      setHasMore(Boolean(pageData?.next))
    } catch (err) {
      setError(err?.message || 'Failed to load additional channels.')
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
    selectedCategory,
    selectedCountry,
  ])

  const reload = useCallback(() => {
    setReloadToken((n) => n + 1)
  }, [])

  const clearFilters = useCallback(() => {
    setSelectedCategory('')
    setSelectedCountry('')
    setSearchInput('')
  }, [])

  const removeChannelIfOffline = useCallback((channelId) => {
    setChannels((prev) => prev.filter((ch) => ch.id !== channelId))
    setTotalCount((count) => Math.max(0, count - 1))
  }, [])

  return {
    categories,
    countries,
    selectedCategory,
    setSelectedCategory,
    selectedCountry,
    setSelectedCountry,
    searchInput,
    setSearchInput,
    debouncedSearch,
    channels,
    totalCount,
    hasMore,
    isLoading,
    isLoadingMore,
    error,
    loadMore,
    reload,
    clearFilters,
    removeChannelIfOffline,
  }
}
