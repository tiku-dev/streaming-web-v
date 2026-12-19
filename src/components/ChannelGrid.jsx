import { RefreshCw, Server, Tv, WifiOff } from 'lucide-react'

import { ChannelCard } from './ChannelCard'

export function ChannelGrid({
  channels,
  selectedChannelId,
  favoriteIds,
  isLoading,
  isLoadingMore,
  hasMore,
  error,
  emptyTitle,
  emptySubtitle,
  emptyActionLabel,
  onEmptyAction,
  onSelectChannel,
  onToggleFavorite,
  onLoadMore,
  onRetry,
  onOpenServerSettings,
}) {
  if (isLoading && channels.length === 0) {
    return (
      <div
        aria-busy="true"
        aria-label="Loading channels"
        className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
      >
        {Array.from({ length: 8 }).map((_, idx) => (
          <div
            key={idx}
            className="h-20 animate-pulse rounded-2xl border border-border bg-surface"
          />
        ))}
      </div>
    )
  }

  if (error && channels.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-surface px-6 py-12 text-center">
        <WifiOff className="h-10 w-10 text-accent" aria-hidden="true" />
        <h2 className="mt-4 text-base font-semibold text-text-primary">
          Unable to load channels
        </h2>
        <p className="mt-1.5 max-w-md text-sm text-text-secondary">{error}</p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex min-h-9 items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-hover"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Retry
            </button>
          )}
          {onOpenServerSettings && (
            <button
              type="button"
              onClick={onOpenServerSettings}
              className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-border bg-surface-elevated px-4 py-2 text-sm font-semibold text-text-primary hover:border-text-secondary/40"
            >
              <Server className="h-4 w-4" aria-hidden="true" />
              Server Settings
            </button>
          )}
        </div>
      </div>
    )
  }

  if (channels.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-surface px-6 py-12 text-center">
        <Tv className="h-10 w-10 text-text-secondary" aria-hidden="true" />
        <h2 className="mt-4 text-base font-semibold text-text-primary">
          {emptyTitle}
        </h2>
        <p className="mt-1.5 max-w-md text-sm text-text-secondary">
          {emptySubtitle}
        </p>
        {emptyActionLabel && onEmptyAction && (
          <button
            type="button"
            onClick={onEmptyAction}
            className="mt-5 inline-flex min-h-9 items-center rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-hover"
          >
            {emptyActionLabel}
          </button>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {channels.map((channel) => (
          <li key={channel.id}>
            <ChannelCard
              channel={channel}
              isSelected={selectedChannelId === channel.id}
              isFavorite={favoriteIds.has(channel.id)}
              onSelect={onSelectChannel}
              onToggleFavorite={onToggleFavorite}
            />
          </li>
        ))}
      </ul>

      {hasMore && onLoadMore && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={onLoadMore}
            disabled={isLoadingMore}
            className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-border bg-surface px-5 py-2 text-sm font-semibold text-text-primary transition-colors hover:border-text-secondary/40 hover:bg-surface-elevated disabled:opacity-60"
          >
            {isLoadingMore ? 'Loading more...' : 'Load More Channels'}
          </button>
        </div>
      )}
    </div>
  )
}
