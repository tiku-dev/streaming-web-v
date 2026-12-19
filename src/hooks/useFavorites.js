import { useCallback, useMemo, useState } from 'react'

import { fetchChannels } from '../api/channelsApi'

const FAVORITES_STORAGE_KEY = 'livetv_favorites_v1'

function readStoredFavorites() {
  try {
    const raw = window.localStorage.getItem(FAVORITES_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed)
      ? parsed.filter((item) => item && typeof item.id === 'number')
      : []
  } catch {
    return []
  }
}

function persistFavorites(list) {
  try {
    window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(list))
  } catch {
    // Ignore storage quota errors in restricted browser contexts.
  }
}

export function useFavorites() {
  const [favorites, setFavorites] = useState(readStoredFavorites)
  const [isRefreshing, setIsRefreshing] = useState(false)

  const favoriteIds = useMemo(
    () => new Set(favorites.map((ch) => ch.id)),
    [favorites],
  )

  const toggleFavorite = useCallback((channel) => {
    setFavorites((prev) => {
      const exists = prev.some((item) => item.id === channel.id)
      const next = exists
        ? prev.filter((item) => item.id !== channel.id)
        : [channel, ...prev]
      persistFavorites(next)
      return next
    })
  }, [])

  const markFavoriteOffline = useCallback((channelId) => {
    setFavorites((prev) => {
      if (!prev.some((item) => item.id === channelId)) {
        return prev
      }
      const next = prev.map((item) =>
        item.id === channelId ? { ...item, is_online: false } : item,
      )
      persistFavorites(next)
      return next
    })
  }, [])

  const refreshStatuses = useCallback(async (baseUrl) => {
    setIsRefreshing(true)
    try {
      const current = readStoredFavorites()
      if (current.length === 0) return
      const ids = current.map((ch) => ch.id)
      const data = await fetchChannels(baseUrl, {
        ids,
        pageSize: Math.min(Math.max(ids.length, 1), 100),
      })
      const byId = new Map((data?.results || []).map((ch) => [ch.id, ch]))
      setFavorites((prev) => {
        const merged = prev.map((ch) => byId.get(ch.id) || ch)
        persistFavorites(merged)
        return merged
      })
    } finally {
      setIsRefreshing(false)
    }
  }, [])

  return {
    favorites,
    favoriteIds,
    isRefreshing,
    toggleFavorite,
    markFavoriteOffline,
    refreshStatuses,
  }
}
