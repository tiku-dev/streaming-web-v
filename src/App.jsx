import { useRef, useState } from 'react'
import { RefreshCw } from 'lucide-react'

import {
  DEFAULT_API_BASE_URL,
  fetchSportEventDetail,
  normalizeBaseUrl,
  reportChannel,
} from './api/channelsApi'
import { CategoryBar } from './components/CategoryBar'
import { ChannelGrid } from './components/ChannelGrid'
import { EventChannelsDialog } from './components/EventChannelsDialog'
import { LivePlayer } from './components/LivePlayer'
import { Navbar } from './components/Navbar'
import { ReportStreamDialog } from './components/ReportStreamDialog'
import { ServerSettingsDialog } from './components/ServerSettingsDialog'
import { SportsSection } from './components/SportsSection'
import { useChannelsCatalog } from './hooks/useChannelsCatalog'
import { useFavorites } from './hooks/useFavorites'
import { useSportsEvents } from './hooks/useSportsEvents'

const SERVER_URL_STORAGE_KEY = 'livetv_api_base_url_v1'

function loadInitialBaseUrl() {
  try {
    const saved = window.localStorage.getItem(SERVER_URL_STORAGE_KEY)
    return saved ? normalizeBaseUrl(saved) : DEFAULT_API_BASE_URL
  } catch {
    return DEFAULT_API_BASE_URL
  }
}

export default function App() {
  const [baseUrl, setBaseUrl] = useState(loadInitialBaseUrl)
  const [activeView, setActiveView] = useState('browse')
  const [activeChannel, setActiveChannel] = useState(null)
  const [activeEventContext, setActiveEventContext] = useState(null)
  const [reportedIds, setReportedIds] = useState(() => new Set())
  const [statusMessage, setStatusMessage] = useState('')
  const [isReportOpen, setIsReportOpen] = useState(false)
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)

  const [eventDialogOpen, setEventDialogOpen] = useState(false)
  const [selectedEventSummary, setSelectedEventSummary] = useState(null)
  const [selectedEventDetail, setSelectedEventDetail] = useState(null)
  const [isEventDetailLoading, setIsEventDetailLoading] = useState(false)
  const [eventDetailError, setEventDetailError] = useState(null)
  const eventAbortRef = useRef(null)

  const catalog = useChannelsCatalog(baseUrl)
  const sportsCatalog = useSportsEvents(baseUrl)
  const {
    favorites,
    favoriteIds,
    isRefreshing: isRefreshingFavorites,
    toggleFavorite,
    markFavoriteOffline,
    refreshStatuses,
  } = useFavorites()

  const handleSaveBaseUrl = (nextUrl) => {
    const normalized = normalizeBaseUrl(nextUrl)
    try {
      if (normalized === DEFAULT_API_BASE_URL) {
        window.localStorage.removeItem(SERVER_URL_STORAGE_KEY)
      } else {
        window.localStorage.setItem(SERVER_URL_STORAGE_KEY, normalized)
      }
    } catch {
      // Ignore storage errors.
    }
    setBaseUrl(normalized)
    setStatusMessage(`Backend URL updated to ${normalized}.`)
  }

  const handleSelectChannel = (channel) => {
    setActiveChannel(channel)
    setActiveEventContext(null)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const openEventChannelPicker = async (event) => {
    eventAbortRef.current?.abort()
    const controller = new AbortController()
    eventAbortRef.current = controller

    setSelectedEventSummary(event)
    setSelectedEventDetail(null)
    setEventDetailError(null)
    setIsEventDetailLoading(true)
    setEventDialogOpen(true)

    try {
      const detail = await fetchSportEventDetail(
        baseUrl,
        event.id,
        controller.signal,
      )
      if (!controller.signal.aborted) {
        setSelectedEventDetail(detail)
        setIsEventDetailLoading(false)
      }
    } catch (err) {
      if (!controller.signal.aborted && err?.name !== 'AbortError') {
        setEventDetailError(err?.message || 'Could not load event channels.')
        setIsEventDetailLoading(false)
      }
    }
  }

  const handleSelectEventChannel = (channel, eventInfo, channels) => {
    setActiveChannel(channel)
    setActiveEventContext({ event: eventInfo, channels })
    setEventDialogOpen(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleSwitchEventChannel = () => {
    if (!activeEventContext?.event) return
    setSelectedEventSummary(activeEventContext.event)
    setSelectedEventDetail({
      ...activeEventContext.event,
      channels: activeEventContext.channels,
    })
    setEventDetailError(null)
    setIsEventDetailLoading(false)
    setEventDialogOpen(true)
  }

  const handleSubmitReport = async (channelId, payload) => {
    const result = await reportChannel(baseUrl, channelId, payload)
    setReportedIds((prev) => new Set(prev).add(channelId))

    if (!result.is_online) {
      catalog.removeChannelIfOffline(channelId)
      markFavoriteOffline(channelId)
      setActiveEventContext((prev) => {
        if (!prev) return null
        return {
          ...prev,
          channels: prev.channels.filter((ch) => ch.id !== channelId),
        }
      })
    }

    setStatusMessage(
      result.message || 'Channel reported. Thank you for helping keep streams clean.',
    )
    return result
  }

  const handleRefreshFavorites = async () => {
    try {
      await refreshStatuses(baseUrl)
      setStatusMessage('Favorite channel statuses refreshed.')
    } catch {
      setStatusMessage('Could not refresh favorite channel statuses.')
    }
  }

  const hasActiveFilters = Boolean(
    catalog.selectedCategory || catalog.selectedCountry || catalog.searchInput,
  )

  return (
    <div className="min-h-dvh bg-bg text-text-primary">
      <Navbar
        activeView={activeView}
        onSelectView={setActiveView}
        favoritesCount={favorites.length}
        searchInput={catalog.searchInput}
        onSearchChange={catalog.setSearchInput}
        countries={catalog.countries}
        selectedCountry={catalog.selectedCountry}
        onSelectCountry={catalog.setSelectedCountry}
        onOpenServerSettings={() => setIsSettingsOpen(true)}
      />

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6"
      >
        {/* Single polite live region for status announcements */}
        <div aria-live="polite">
          {statusMessage && (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-text-primary">
              <span>{statusMessage}</span>
              <button
                type="button"
                onClick={() => setStatusMessage('')}
                className="text-xs font-semibold text-text-secondary hover:text-text-primary"
              >
                Dismiss
              </button>
            </div>
          )}
        </div>

        {activeChannel && (
          <LivePlayer
            key={activeChannel.id}
            channel={activeChannel}
            eventTitle={activeEventContext?.event?.title || ''}
            eventChannelsCount={activeEventContext?.channels?.length || 0}
            isFavorite={favoriteIds.has(activeChannel.id)}
            hasReported={reportedIds.has(activeChannel.id)}
            onToggleFavorite={toggleFavorite}
            onOpenReport={() => setIsReportOpen(true)}
            onSwitchEventChannel={handleSwitchEventChannel}
            onClose={() => {
              setActiveChannel(null)
              setActiveEventContext(null)
            }}
          />
        )}

        {activeView === 'browse' && (
          <section aria-labelledby="browse-heading" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1
                  id="browse-heading"
                  className="text-xl font-bold tracking-tight text-text-primary sm:text-2xl"
                >
                  Live Channels
                </h1>
                <p className="text-sm text-text-secondary">
                  {catalog.isLoading
                    ? 'Loading online channels...'
                    : `${catalog.totalCount} online ${
                        catalog.totalCount === 1 ? 'channel' : 'channels'
                      }`}
                </p>
              </div>

              <div className="flex items-center gap-2">
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={catalog.clearFilters}
                    className="min-h-9 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-text-secondary hover:bg-surface-elevated hover:text-text-primary"
                  >
                    Clear Filters
                  </button>
                )}
                <button
                  type="button"
                  onClick={catalog.reload}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-text-primary hover:bg-surface-elevated"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  Refresh
                </button>
              </div>
            </div>

            <CategoryBar
              categories={catalog.categories}
              selectedCategory={catalog.selectedCategory}
              onSelectCategory={catalog.setSelectedCategory}
            />

            <ChannelGrid
              channels={catalog.channels}
              selectedChannelId={activeChannel?.id ?? null}
              favoriteIds={favoriteIds}
              isLoading={catalog.isLoading}
              isLoadingMore={catalog.isLoadingMore}
              hasMore={catalog.hasMore}
              error={catalog.error}
              emptyTitle="No online channels found"
              emptySubtitle="Try clearing your filters or run sync_streams on the Django backend."
              emptyActionLabel={hasActiveFilters ? 'Clear Filters' : 'Refresh'}
              onEmptyAction={
                hasActiveFilters ? catalog.clearFilters : catalog.reload
              }
              onSelectChannel={handleSelectChannel}
              onToggleFavorite={toggleFavorite}
              onLoadMore={catalog.loadMore}
              onRetry={catalog.reload}
              onOpenServerSettings={() => setIsSettingsOpen(true)}
            />
          </section>
        )}

        {activeView === 'sports' && (
          <SportsSection
            sports={sportsCatalog.sports}
            leagues={sportsCatalog.leagues}
            selectedSport={sportsCatalog.selectedSport}
            onSelectSport={sportsCatalog.setSelectedSport}
            selectedLeague={sportsCatalog.selectedLeague}
            onSelectLeague={sportsCatalog.setSelectedLeague}
            selectedStatus={sportsCatalog.selectedStatus}
            onSelectStatus={sportsCatalog.setSelectedStatus}
            searchInput={sportsCatalog.searchInput}
            onSearchChange={sportsCatalog.setSearchInput}
            events={sportsCatalog.events}
            totalCount={sportsCatalog.totalCount}
            isLoading={sportsCatalog.isLoading}
            isLoadingMore={sportsCatalog.isLoadingMore}
            isRefreshingSync={sportsCatalog.isRefreshingSync}
            lastSyncedAt={sportsCatalog.lastSyncedAt}
            syncWarning={sportsCatalog.syncWarning}
            hasMore={sportsCatalog.hasMore}
            error={sportsCatalog.error}
            onSelectEvent={openEventChannelPicker}
            onLoadMore={sportsCatalog.loadMore}
            onReload={sportsCatalog.reload}
            onSyncRefresh={sportsCatalog.syncAndReload}
            onClearFilters={sportsCatalog.clearFilters}
          />
        )}

        {activeView === 'favorites' && (
          <section aria-labelledby="favorites-heading" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1
                  id="favorites-heading"
                  className="text-xl font-bold tracking-tight text-text-primary sm:text-2xl"
                >
                  Favorites
                </h1>
                <p className="text-sm text-text-secondary">
                  Saved locally in your browser
                </p>
              </div>

              {favorites.length > 0 && (
                <button
                  type="button"
                  onClick={handleRefreshFavorites}
                  disabled={isRefreshingFavorites}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-text-primary hover:bg-surface-elevated disabled:opacity-60"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${
                      isRefreshingFavorites ? 'animate-spin' : ''
                    }`}
                    aria-hidden="true"
                  />
                  Refresh Statuses
                </button>
              )}
            </div>

            <ChannelGrid
              channels={favorites}
              selectedChannelId={activeChannel?.id ?? null}
              favoriteIds={favoriteIds}
              isLoading={false}
              isLoadingMore={false}
              hasMore={false}
              error={null}
              emptyTitle="No favorite channels yet"
              emptySubtitle="Click the heart icon on any live channel to pin it here."
              emptyActionLabel="Browse Channels"
              onEmptyAction={() => setActiveView('browse')}
              onSelectChannel={handleSelectChannel}
              onToggleFavorite={toggleFavorite}
            />
          </section>
        )}
      </main>

      <EventChannelsDialog
        open={eventDialogOpen}
        eventSummary={selectedEventSummary}
        eventDetail={selectedEventDetail}
        isLoading={isEventDetailLoading}
        error={eventDetailError}
        activeChannelId={activeChannel?.id ?? null}
        favoriteIds={favoriteIds}
        onRetry={() =>
          selectedEventSummary && openEventChannelPicker(selectedEventSummary)
        }
        onSelectChannel={handleSelectEventChannel}
        onToggleFavorite={toggleFavorite}
        onClose={() => {
          eventAbortRef.current?.abort()
          setEventDialogOpen(false)
        }}
      />

      <ReportStreamDialog
        open={isReportOpen}
        channel={activeChannel}
        onClose={() => setIsReportOpen(false)}
        onSubmit={handleSubmitReport}
      />

      <ServerSettingsDialog
        key={`${baseUrl}-${isSettingsOpen}`}
        open={isSettingsOpen}
        currentBaseUrl={baseUrl}
        onClose={() => setIsSettingsOpen(false)}
        onSaveBaseUrl={handleSaveBaseUrl}
      />
    </div>
  )
}
