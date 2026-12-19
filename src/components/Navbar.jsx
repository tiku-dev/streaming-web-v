import { useId } from 'react'
import { Heart, Radio, Search, Server, Trophy, Tv, X } from 'lucide-react'

export function Navbar({
  activeView,
  onSelectView,
  favoritesCount,
  searchInput,
  onSearchChange,
  countries,
  selectedCountry,
  onSelectCountry,
  onOpenServerSettings,
}) {
  const searchId = useId()
  const countryId = useId()

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-bg/95 backdrop-blur-md">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-accent focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to content
      </a>

      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1 rounded-md bg-accent px-2 py-0.5 text-[11px] font-extrabold tracking-wider text-white">
            <Radio className="h-3 w-3" aria-hidden="true" />
            LIVE
          </span>
          <span className="text-lg font-bold tracking-tight text-text-primary">
            LiveTV
          </span>
        </div>

        <nav aria-label="Primary" className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onSelectView('browse')}
            aria-current={activeView === 'browse' ? 'page' : undefined}
            className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
              activeView === 'browse'
                ? 'bg-accent text-white'
                : 'text-text-secondary hover:bg-surface-elevated hover:text-text-primary'
            }`}
          >
            <Tv className="h-4 w-4" aria-hidden="true" />
            Browse
          </button>

          <button
            type="button"
            onClick={() => onSelectView('sports')}
            aria-current={activeView === 'sports' ? 'page' : undefined}
            className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
              activeView === 'sports'
                ? 'bg-accent text-white'
                : 'text-text-secondary hover:bg-surface-elevated hover:text-text-primary'
            }`}
          >
            <Trophy className="h-4 w-4" aria-hidden="true" />
            Sports
          </button>

          <button
            type="button"
            onClick={() => onSelectView('favorites')}
            aria-current={activeView === 'favorites' ? 'page' : undefined}
            className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
              activeView === 'favorites'
                ? 'bg-accent text-white'
                : 'text-text-secondary hover:bg-surface-elevated hover:text-text-primary'
            }`}
          >
            <Heart className="h-4 w-4" aria-hidden="true" />
            Favorites
            {favoritesCount > 0 && (
              <span className="rounded-full bg-black/30 px-1.5 py-0.5 text-xs font-semibold">
                {favoritesCount}
              </span>
            )}
          </button>
        </nav>

        <div className="flex min-w-0 flex-1 flex-wrap items-center justify-end gap-2 sm:flex-nowrap">
          {activeView === 'browse' && (
            <>
              <div className="relative min-w-44 flex-1 sm:max-w-xs">
                <label htmlFor={searchId} className="sr-only">
                  Search channels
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
                  placeholder="Search channels, genre, country..."
                  className="min-h-9 w-full rounded-lg border border-border bg-surface py-1.5 pr-8 pl-9 text-sm text-text-primary placeholder:text-text-secondary"
                />
                {searchInput && (
                  <button
                    type="button"
                    onClick={() => onSearchChange('')}
                    aria-label="Clear search"
                    className="absolute top-1/2 right-1.5 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-text-secondary hover:bg-surface-elevated hover:text-text-primary"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              {countries.length > 0 && (
                <div>
                  <label htmlFor={countryId} className="sr-only">
                    Filter by country
                  </label>
                  <select
                    id={countryId}
                    value={selectedCountry}
                    onChange={(e) => onSelectCountry(e.target.value)}
                    className="min-h-9 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-sm text-text-primary"
                  >
                    <option value="">All Countries</option>
                    {countries.map((code) => (
                      <option key={code} value={code}>
                        {code}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </>
          )}

          <button
            type="button"
            onClick={onOpenServerSettings}
            aria-label="Backend server settings"
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-sm font-medium text-text-secondary transition-colors hover:border-text-secondary/40 hover:bg-surface-elevated hover:text-text-primary"
          >
            <Server className="h-4 w-4" aria-hidden="true" />
            <span className="hidden md:inline">Server</span>
          </button>
        </div>
      </div>
    </header>
  )
}
