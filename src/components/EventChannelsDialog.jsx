import { useState } from 'react'
import { Clock, Heart, Play, RefreshCw, Tv } from 'lucide-react'

import { ModalDialog } from './ModalDialog'

function ChannelLogoMini({ logoUrl, name }) {
  const [failedUrl, setFailedUrl] = useState(null)
  const initial = (name || 'TV').trim().charAt(0).toUpperCase() || 'T'
  const showImage = Boolean(logoUrl) && failedUrl !== logoUrl

  return (
    <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-surface-elevated">
      {showImage ? (
        <img
          src={logoUrl}
          alt=""
          onError={() => setFailedUrl(logoUrl)}
          className="h-full w-full object-contain p-1"
        />
      ) : (
        <span aria-hidden="true" className="text-sm font-bold text-text-secondary">
          {initial}
        </span>
      )}
    </div>
  )
}

export function EventChannelsDialog({
  open,
  eventSummary,
  eventDetail,
  isLoading,
  error,
  activeChannelId,
  favoriteIds,
  onRetry,
  onSelectChannel,
  onToggleFavorite,
  onClose,
}) {
  const eventInfo = eventDetail || eventSummary
  const isLive = eventInfo?.status === 'live'
  const channels = isLive ? eventDetail?.channels || [] : []

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title={eventInfo?.title || 'Select Channel'}
    >
      <div className="space-y-4">
        {eventInfo && (
          <div className="rounded-xl border border-border bg-bg/60 p-3">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span
                className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-bold uppercase ${
                  eventInfo.status === 'live'
                    ? 'bg-accent text-white'
                    : 'bg-surface-elevated text-text-secondary'
                }`}
              >
                {eventInfo.status === 'live' ? 'LIVE' : 'UPCOMING'}
              </span>
              {eventInfo.league && (
                <span className="font-semibold text-text-primary">
                  {eventInfo.league}
                </span>
              )}
              {eventInfo.status_detail && (
                <span className="text-text-secondary">
                  {eventInfo.status_detail}
                </span>
              )}
            </div>

            {Array.isArray(eventInfo.broadcast_names) &&
              eventInfo.broadcast_names.length > 0 && (
                <p className="mt-2 text-xs text-text-secondary">
                  Listed broadcasters:{' '}
                  <span className="text-text-primary">
                    {eventInfo.broadcast_names.join(', ')}
                  </span>
                </p>
              )}
          </div>
        )}

        {isLoading && (
          <div
            aria-busy="true"
            aria-label="Loading available channels"
            className="space-y-2.5"
          >
            {Array.from({ length: 3 }).map((_, idx) => (
              <div
                key={idx}
                className="h-16 animate-pulse rounded-xl border border-border bg-surface-elevated"
              />
            ))}
          </div>
        )}

        {!isLoading && error && (
          <div className="rounded-xl border border-border bg-bg/60 p-4 text-center">
            <p className="text-sm text-red-400">{error}</p>
            <button
              type="button"
              onClick={onRetry}
              className="mt-3 inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-accent px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-accent-hover"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Retry
            </button>
          </div>
        )}

        {!isLoading && !error && !isLive && (
          <div className="rounded-xl border border-border bg-bg/60 p-6 text-center">
            <Clock className="mx-auto h-8 w-8 text-text-secondary" aria-hidden="true" />
            <p className="mt-2 text-sm font-semibold text-text-primary">
              Broadcast has not started yet
            </p>
            <p className="mt-1 text-xs text-text-secondary">
              Streaming channels only appear once this match goes live.
            </p>
          </div>
        )}

        {!isLoading && !error && isLive && channels.length === 0 && (
          <div className="rounded-xl border border-border bg-bg/60 p-6 text-center">
            <Tv className="mx-auto h-8 w-8 text-text-secondary" aria-hidden="true" />
            <p className="mt-2 text-sm font-semibold text-text-primary">
              No verified live streams available for this match
            </p>
            <p className="mt-1 text-xs text-text-secondary">
              Unrelated channels are hidden. Configure an external event stream
              feed, import an event M3U, or attach exact broadcaster channels in
              Django Admin.
            </p>
          </div>
        )}

        {!isLoading && !error && isLive && channels.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
              Choose a stream to watch ({channels.length})
            </p>
            <ul className="space-y-2">
              {channels.map((ch) => {
                const canFavorite = ch.can_favorite !== false
                const isFav = canFavorite && favoriteIds.has(ch.id)
                const isPlaying = activeChannelId === ch.id
                return (
                  <li
                    key={ch.id}
                    className={`flex items-center gap-2 rounded-xl border p-2.5 transition-colors ${
                      isPlaying
                        ? 'border-accent bg-surface-elevated'
                        : 'border-border bg-bg/50 hover:border-text-secondary/40'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectChannel(ch, eventInfo, channels)}
                      className="flex min-w-0 flex-1 items-center gap-3 text-left"
                    >
                      <ChannelLogoMini logoUrl={ch.logo_url} name={ch.name} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-text-primary">
                          {ch.name}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                          <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                            {ch.match_source === 'event_stream'
                              ? 'Match Stream'
                              : 'Live Broadcaster'}
                          </span>
                          {ch.quality && (
                            <span className="rounded bg-surface-elevated px-1.5 py-0.5 text-[10px] font-medium text-text-secondary">
                              {ch.quality}
                            </span>
                          )}
                          {ch.country && (
                            <span className="rounded bg-surface-elevated px-1.5 py-0.5 text-[10px] font-medium text-text-secondary">
                              {ch.country}
                            </span>
                          )}
                        </div>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-accent px-2.5 py-1.5 text-xs font-semibold text-white">
                        <Play className="h-3.5 w-3.5" aria-hidden="true" />
                        Watch
                      </span>
                    </button>

                    {canFavorite && (
                      <button
                        type="button"
                        onClick={() => onToggleFavorite(ch)}
                        aria-pressed={isFav}
                        aria-label={
                          isFav
                            ? `Remove ${ch.name} from favorites`
                            : `Add ${ch.name} to favorites`
                        }
                        className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors ${
                          isFav
                            ? 'bg-accent/15 text-accent'
                            : 'text-text-secondary hover:bg-surface-elevated hover:text-text-primary'
                        }`}
                      >
                        <Heart
                          className={`h-4 w-4 ${isFav ? 'fill-current' : ''}`}
                          aria-hidden="true"
                        />
                      </button>
                    )}
                  </li>
                )
              })}
            </ul>
          </div>
        )}
      </div>
    </ModalDialog>
  )
}
