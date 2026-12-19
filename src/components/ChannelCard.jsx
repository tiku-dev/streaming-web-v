import { useState } from 'react'
import { Heart } from 'lucide-react'

function ChannelLogo({ logoUrl, name }) {
  const [failedUrl, setFailedUrl] = useState(null)
  const initial = (name || 'TV').trim().charAt(0).toUpperCase() || 'T'
  const showImage = Boolean(logoUrl) && failedUrl !== logoUrl

  return (
    <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-surface-elevated">
      {showImage ? (
        <img
          src={logoUrl}
          alt=""
          loading="lazy"
          onError={() => setFailedUrl(logoUrl)}
          className="h-full w-full object-contain p-1"
        />
      ) : (
        <span
          aria-hidden="true"
          className="text-base font-bold text-text-secondary"
        >
          {initial}
        </span>
      )}
    </div>
  )
}

export function ChannelCard({
  channel,
  isSelected,
  isFavorite,
  onSelect,
  onToggleFavorite,
}) {
  return (
    <div
      className={`group flex items-center gap-2 rounded-2xl border p-2.5 transition-colors ${
        isSelected
          ? 'border-accent bg-surface-elevated'
          : 'border-border bg-surface hover:border-text-secondary/40 hover:bg-surface-elevated/70'
      }`}
    >
      <button
        type="button"
        onClick={() => onSelect(channel)}
        className="flex min-w-0 flex-1 items-center gap-3 rounded-xl p-0.5 text-left"
      >
        <ChannelLogo logoUrl={channel.logo_url} name={channel.name} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-text-primary">
            {channel.name}
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold tracking-wide ${
                channel.is_online
                  ? 'bg-accent/15 text-red-400'
                  : 'bg-white/10 text-text-secondary'
              }`}
            >
              <span
                aria-hidden="true"
                className={`h-1.5 w-1.5 rounded-full ${
                  channel.is_online ? 'bg-accent' : 'bg-text-secondary'
                }`}
              />
              {channel.is_online ? 'LIVE' : 'OFFLINE'}
            </span>
            {channel.category?.name && (
              <span className="rounded bg-surface-elevated px-1.5 py-0.5 text-[11px] font-medium text-text-secondary">
                {channel.category.name}
              </span>
            )}
            {channel.country && (
              <span className="rounded bg-surface-elevated px-1.5 py-0.5 text-[11px] font-medium text-text-secondary">
                {channel.country}
              </span>
            )}
          </div>
        </div>
      </button>

      <button
        type="button"
        onClick={() => onToggleFavorite(channel)}
        aria-pressed={isFavorite}
        aria-label={
          isFavorite
            ? `Remove ${channel.name} from favorites`
            : `Add ${channel.name} to favorites`
        }
        className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors ${
          isFavorite
            ? 'bg-accent/15 text-accent hover:bg-accent/25'
            : 'text-text-secondary hover:bg-surface-elevated hover:text-text-primary'
        }`}
      >
        <Heart
          className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`}
          aria-hidden="true"
        />
      </button>
    </div>
  )
}
