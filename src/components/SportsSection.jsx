import { useId, useState } from 'react'
import { RefreshCw, Search, Trophy, Tv, WifiOff, X } from 'lucide-react'

function TeamBadge({ logoUrl, name }) {
  const [failedUrl, setFailedUrl] = useState(null)
  const initials = (name || 'T')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')
  const showImage = Boolean(logoUrl) && failedUrl !== logoUrl

  return (
    <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-surface-elevated">
      {showImage ? (
        <img
          src={logoUrl}
          alt=""
          loading="lazy"
          onError={() => setFailedUrl(logoUrl)}
          className="h-full w-full object-contain p-1"
        />
      ) : (
        <span aria-hidden="true" className="text-[11px] font-bold text-text-secondary">
          {initials || 'SP'}
        </span>
      )}
    </div>
  )
}

function formatStartTime(isoString) {
  if (!isoString) return ''
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export function SportsSection({
  sports,
  selectedSport,
  onSelectSport,
  selectedStatus,
  onSelectStatus,
  searchInput,
  onSearchChange,
  events,
  totalCount,
  isLoading,
  isLoadingMore,
  hasMore,
  error,
  onSelectEvent,
  onLoadMore,
  onReload,
  onClearFilters,
}) {
  const searchId = useId()
  const hasFilters = Boolean(selectedSport || selectedStatus || searchInput)

  return (
    <section aria-labelledby="sports-heading" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1
            id="sports-heading"
            className="text-xl font-bold tracking-tight text-text-primary sm:text-2xl"
          >
            Live Sports Events
          </h1>
          <p className="text-sm text-text-secondary">
            {isLoading
              ? 'Loading live and upcoming fixtures...'
              : `${totalCount} ${totalCount === 1 ? 'match' : 'matches'} — select a game to choose a broadcast channel`}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {hasFilters && (
            <button
              type="button"
              onClick={onClearFilters}
              className="min-h-9 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-text-secondary hover:bg-surface-elevated hover:text-text-primary"
            >
              Clear Filters
            </button>
          )}
          <button
            type="button"
            onClick={onReload}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-text-primary hover:bg-surface-elevated"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Refresh
          </button>
        </div>
      </div>

      {/* Match search & status filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-60 flex-1 sm:max-w-sm">
          <label htmlFor={searchId} className="sr-only">
            Search sports events
          </label>
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-text-secondary"
            aria-hidden="true"
          />
          <input
            id={searchId}
            type="search"
            value={searchInput}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search matches (e.g. Real Madrid vs Barcelona)..."
            className="min-h-9 w-full rounded-lg border border-border bg-surface py-1.5 pr-8 pl-9 text-sm text-text-primary placeholder:text-text-secondary"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear sports search"
              className="absolute top-1/2 right-1.5 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-text-secondary hover:bg-surface-elevated hover:text-text-primary"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        <div
          role="group"
          aria-label="Match status"
          className="flex flex-wrap items-center gap-1.5"
        >
          {[
            { value: '', label: 'Live & Upcoming' },
            { value: 'live', label: 'Live Now' },
            { value: 'upcoming', label: 'Upcoming' },
          ].map((opt) => (
            <button
              key={opt.label}
              type="button"
              onClick={() => onSelectStatus(opt.value)}
              aria-pressed={selectedStatus === opt.value}
              className={`min-h-9 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                selectedStatus === opt.value
                  ? 'border-accent bg-accent text-white'
                  : 'border-border bg-surface text-text-secondary hover:border-text-secondary/40 hover:text-text-primary'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Sport chips */}
      {sports.length > 0 && (
        <div
          role="region"
          aria-label="Sport filters"
          className="flex flex-wrap items-center gap-2"
        >
          <button
            type="button"
            onClick={() => onSelectSport('')}
            aria-pressed={selectedSport === ''}
            className={`min-h-8 rounded-full border px-3.5 py-1 text-xs font-semibold transition-colors ${
              selectedSport === ''
                ? 'border-accent bg-accent text-white'
                : 'border-border bg-surface text-text-secondary hover:border-text-secondary/40 hover:text-text-primary'
            }`}
          >
            All Sports
          </button>
          {sports.map((sportName) => (
            <button
              key={sportName}
              type="button"
              onClick={() => onSelectSport(sportName)}
              aria-pressed={selectedSport === sportName}
              className={`min-h-8 rounded-full border px-3.5 py-1 text-xs font-semibold transition-colors ${
                selectedSport === sportName
                  ? 'border-accent bg-accent text-white'
                  : 'border-border bg-surface text-text-secondary hover:border-text-secondary/40 hover:text-text-primary'
              }`}
            >
              {sportName}
            </button>
          ))}
        </div>
      )}

      {/* Event list states */}
      {isLoading && events.length === 0 ? (
        <div
          aria-busy="true"
          aria-label="Loading sports events"
          className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3"
        >
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-36 animate-pulse rounded-2xl border border-border bg-surface"
            />
          ))}
        </div>
      ) : error && events.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-surface px-6 py-12 text-center">
          <WifiOff className="h-10 w-10 text-accent" aria-hidden="true" />
          <h2 className="mt-4 text-base font-semibold text-text-primary">
            Unable to load sports events
          </h2>
          <p className="mt-1.5 max-w-md text-sm text-text-secondary">{error}</p>
          <button
            type="button"
            onClick={onReload}
            className="mt-5 inline-flex min-h-9 items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-hover"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Retry
          </button>
        </div>
      ) : events.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-surface px-6 py-12 text-center">
          <Trophy className="h-10 w-10 text-text-secondary" aria-hidden="true" />
          <h2 className="mt-4 text-base font-semibold text-text-primary">
            No live or upcoming sports events found
          </h2>
          <p className="mt-1.5 max-w-md text-sm text-text-secondary">
            Try clearing your filters or run sync_sports_events on the Django
            backend to pull current fixtures.
          </p>
          {hasFilters ? (
            <button
              type="button"
              onClick={onClearFilters}
              className="mt-5 inline-flex min-h-9 items-center rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-hover"
            >
              Clear Filters
            </button>
          ) : (
            <button
              type="button"
              onClick={onReload}
              className="mt-5 inline-flex min-h-9 items-center rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-hover"
            >
              Refresh
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => {
              const isLive = event.status === 'live'
              const timeLabel =
                event.status_detail || formatStartTime(event.start_time)
              return (
                <li key={event.id}>
                  <button
                    type="button"
                    onClick={() => onSelectEvent(event)}
                    className="flex h-full w-full flex-col justify-between gap-3 rounded-2xl border border-border bg-surface p-4 text-left transition-colors hover:border-text-secondary/40 hover:bg-surface-elevated/80"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2">
                          <span
                            className={`inline-flex shrink-0 items-center gap-1 rounded px-2 py-0.5 text-[10px] font-extrabold tracking-wide uppercase ${
                              isLive
                                ? 'bg-accent text-white'
                                : 'bg-surface-elevated text-text-secondary'
                            }`}
                          >
                            {isLive && (
                              <span
                                aria-hidden="true"
                                className="h-1.5 w-1.5 animate-pulse rounded-full bg-white"
                              />
                            )}
                            {isLive ? 'LIVE' : 'UPCOMING'}
                          </span>
                          <span className="truncate text-xs font-medium text-text-secondary">
                            {event.league}
                          </span>
                        </div>
                        {timeLabel && (
                          <span className="shrink-0 text-xs font-semibold text-text-primary">
                            {timeLabel}
                          </span>
                        )}
                      </div>

                      {event.home_team && event.away_team ? (
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex min-w-0 items-center gap-2.5">
                              <TeamBadge
                                logoUrl={event.home_logo}
                                name={event.home_team}
                              />
                              <span className="truncate text-sm font-semibold text-text-primary">
                                {event.home_team}
                              </span>
                            </div>
                            {isLive && event.home_score !== '' && (
                              <span className="text-sm font-bold text-text-primary">
                                {event.home_score}
                              </span>
                            )}
                          </div>

                          <div className="flex items-center justify-between gap-2">
                            <div className="flex min-w-0 items-center gap-2.5">
                              <TeamBadge
                                logoUrl={event.away_logo}
                                name={event.away_team}
                              />
                              <span className="truncate text-sm font-semibold text-text-primary">
                                {event.away_team}
                              </span>
                            </div>
                            {isLive && event.away_score !== '' && (
                              <span className="text-sm font-bold text-text-primary">
                                {event.away_score}
                              </span>
                            )}
                          </div>
                        </div>
                      ) : (
                        <p className="text-base font-semibold text-text-primary">
                          {event.title}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-2.5">
                      <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                        {Array.isArray(event.broadcast_names) &&
                          event.broadcast_names.slice(0, 2).map((net) => (
                            <span
                              key={net}
                              className="rounded bg-surface-elevated px-2 py-0.5 text-[11px] font-medium text-text-secondary"
                            >
                              {net}
                            </span>
                          ))}
                      </div>

                      <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-red-400">
                        <Tv className="h-3.5 w-3.5" aria-hidden="true" />
                        {event.channel_count}{' '}
                        {event.channel_count === 1 ? 'channel' : 'channels'}
                      </span>
                    </div>
                  </button>
                </li>
              )
            })}
          </ul>

          {hasMore && (
            <div className="flex justify-center">
              <button
                type="button"
                onClick={onLoadMore}
                disabled={isLoadingMore}
                className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-border bg-surface px-5 py-2 text-sm font-semibold text-text-primary transition-colors hover:border-text-secondary/40 hover:bg-surface-elevated disabled:opacity-60"
              >
                {isLoadingMore ? 'Loading more...' : 'Load More Matches'}
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  )
}
