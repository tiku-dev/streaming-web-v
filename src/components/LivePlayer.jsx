import { useEffect, useId, useRef, useState } from 'react'
import {
  Check,
  Copy,
  Flag,
  Heart,
  Maximize,
  Minimize,
  Pause,
  Play,
  RefreshCw,
  SignalZero,
  Tv,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'

/**
 * Theater live HLS player using hls.js with native Safari fallback,
 * screen wake-lock while playing, fullscreen toggle, and error recovery.
 */
export function LivePlayer({
  channel,
  eventTitle = '',
  eventChannelsCount = 0,
  isFavorite,
  hasReported,
  onToggleFavorite,
  onOpenReport,
  onSwitchEventChannel,
  onClose,
}) {
  const containerRef = useRef(null)
  const videoRef = useRef(null)
  const usingNativeFallbackRef = useRef(false)
  const volumeId = useId()

  const [isPlaying, setIsPlaying] = useState(false)
  const [isBuffering, setIsBuffering] = useState(true)
  const [volume, setVolume] = useState(100)
  const [isMuted, setIsMuted] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [errorMessage, setErrorMessage] = useState(null)
  const [copiedUrl, setCopiedUrl] = useState(false)
  const [retryToken, setRetryToken] = useState(0)

  useEffect(() => {
    const video = videoRef.current
    if (!video || !channel?.stream_url) return undefined

    let hls = null
    let cancelled = false
    let recoveryAttempts = 0
    usingNativeFallbackRef.current = false

    const startPlayback = async () => {
      const { default: Hls } = await import('hls.js')
      if (cancelled) return

      if (Hls.isSupported()) {
        hls = new Hls({
          enableWorker: true,
          lowLatencyMode: true,
          backBufferLength: 30,
        })

        hls.on(Hls.Events.MANIFEST_PARSED, () => {
          if (cancelled) return
          setIsBuffering(false)
          setErrorMessage(null)
          video.play().catch(() => {
            if (!cancelled) setIsBuffering(false)
          })
        })

        hls.on(Hls.Events.ERROR, (_event, data) => {
          if (cancelled || !data?.fatal) return

          if (recoveryAttempts < 1) {
            recoveryAttempts += 1
            if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
              hls.startLoad()
              return
            }
            if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
              hls.recoverMediaError()
              return
            }
          }

          hls.destroy()
          setIsBuffering(false)
          setErrorMessage(
            'Stream unreachable in browser — it may be offline, geo-blocked, or missing CORS headers.',
          )
        })

        hls.loadSource(channel.stream_url)
        hls.attachMedia(video)
        return
      }

      if (video.canPlayType('application/vnd.apple.mpegurl')) {
        usingNativeFallbackRef.current = true
        video.src = channel.stream_url
        video.play().catch(() => {
          if (!cancelled) setIsBuffering(false)
        })
        return
      }

      if (!cancelled) {
        setIsBuffering(false)
        setErrorMessage(
          'This browser does not support HLS playback for this stream.',
        )
      }
    }

    startPlayback()

    return () => {
      cancelled = true
      if (hls) {
        hls.destroy()
      }
      video.removeAttribute('src')
      video.load()
    }
  }, [channel.stream_url, retryToken])

  // Keep screen awake while actively playing when Screen Wake Lock API is available.
  useEffect(() => {
    if (!isPlaying || !('wakeLock' in navigator)) return undefined

    let sentinel = null
    let disposed = false

    const acquire = async () => {
      try {
        sentinel = await navigator.wakeLock.request('screen')
      } catch {
        // Ignore permission or battery-saver wake-lock rejections.
      }
    }

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible' && !disposed) {
        acquire()
      }
    }

    acquire()
    document.addEventListener('visibilitychange', onVisibilityChange)

    return () => {
      disposed = true
      document.removeEventListener('visibilitychange', onVisibilityChange)
      sentinel?.release().catch(() => {})
    }
  }, [isPlaying])

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(document.fullscreenElement === containerRef.current)
    }
    document.addEventListener('fullscreenchange', onFullscreenChange)
    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange)
    }
  }, [])

  const handlePlayPause = () => {
    const video = videoRef.current
    if (!video) return
    if (video.paused) {
      video.play().catch(() => {})
    } else {
      video.pause()
    }
  }

  const handleToggleMute = () => {
    const video = videoRef.current
    if (!video) return
    const nextMuted = !isMuted
    video.muted = nextMuted
    setIsMuted(nextMuted)
  }

  const handleVolumeChange = (event) => {
    const next = Number(event.target.value)
    const video = videoRef.current
    setVolume(next)
    if (video) {
      video.volume = next / 100
      if (next > 0 && video.muted) {
        video.muted = false
        setIsMuted(false)
      }
    }
  }

  const handleFullscreenToggle = async () => {
    const el = containerRef.current
    if (!el) return
    try {
      if (document.fullscreenElement === el) {
        await document.exitFullscreen()
      } else {
        await el.requestFullscreen()
      }
    } catch {
      // Ignore fullscreen denial in headless or restricted contexts.
    }
  }

  const handleRetry = () => {
    setErrorMessage(null)
    setIsBuffering(true)
    setRetryToken((n) => n + 1)
  }

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard?.writeText(channel.stream_url)
      setCopiedUrl(true)
      setTimeout(() => setCopiedUrl(false), 2000)
    } catch {
      // Clipboard API unavailable.
    }
  }

  return (
    <section
      aria-label={`Live player for ${channel.name}`}
      className="overflow-hidden rounded-2xl border border-border bg-surface shadow-xl"
    >
      <div
        ref={containerRef}
        className="relative aspect-video w-full bg-black text-white"
      >
        <video
          ref={videoRef}
          playsInline
          onPlay={() => {
            setIsPlaying(true)
            setIsBuffering(false)
          }}
          onPause={() => setIsPlaying(false)}
          onWaiting={() => setIsBuffering(true)}
          onPlaying={() => {
            setIsBuffering(false)
            setErrorMessage(null)
          }}
          onError={() => {
            if (usingNativeFallbackRef.current) {
              setIsBuffering(false)
              setErrorMessage(
                'Stream offline or blocked by browser playback policies.',
              )
            }
          }}
          className="block h-full w-full object-contain"
        />

        {/* Top theater overlay */}
        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between gap-2 bg-gradient-to-b from-black/80 via-black/40 to-transparent p-3 sm:p-4">
          <div className="pointer-events-auto flex min-w-0 items-center gap-2.5">
            <span className="inline-flex shrink-0 items-center gap-1 rounded bg-accent px-2 py-0.5 text-[11px] font-bold tracking-wider text-white">
              LIVE
            </span>
            <h2 className="truncate text-sm font-semibold text-white sm:text-base">
              {channel.name}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close player"
            className="pointer-events-auto inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-black/50 text-white/90 transition-colors hover:bg-black/80 hover:text-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Buffering indicator */}
        {isBuffering && !errorMessage && (
          <div
            role="status"
            aria-label="Buffering stream"
            className="pointer-events-none absolute inset-0 flex items-center justify-center"
          >
            <div className="h-11 w-11 animate-spin rounded-full border-4 border-white/20 border-t-accent" />
          </div>
        )}

        {/* Error fallback overlay */}
        {errorMessage && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-bg/92 p-6 text-center">
            <SignalZero className="h-10 w-10 text-accent" aria-hidden="true" />
            <p className="mt-3 max-w-md text-sm font-medium text-text-primary sm:text-base">
              {errorMessage}
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2.5">
              {eventChannelsCount > 1 && onSwitchEventChannel && (
                <button
                  type="button"
                  onClick={onSwitchEventChannel}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-accent px-3.5 py-2 text-xs font-semibold text-white hover:bg-accent-hover sm:text-sm"
                >
                  <Tv className="h-4 w-4" aria-hidden="true" />
                  Switch Channel ({eventChannelsCount})
                </button>
              )}
              <button
                type="button"
                onClick={handleRetry}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border bg-surface px-3.5 py-2 text-xs font-semibold text-text-primary hover:bg-surface-elevated sm:text-sm"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Retry Stream
              </button>
              <button
                type="button"
                onClick={handleCopyUrl}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border bg-surface px-3.5 py-2 text-xs font-semibold text-text-primary hover:bg-surface-elevated sm:text-sm"
              >
                {copiedUrl ? (
                  <Check className="h-4 w-4 text-green-400" aria-hidden="true" />
                ) : (
                  <Copy className="h-4 w-4" aria-hidden="true" />
                )}
                {copiedUrl ? 'Copied URL' : 'Copy Stream URL'}
              </button>
              {channel.can_report !== false && (
                <button
                  type="button"
                  onClick={onOpenReport}
                  disabled={hasReported}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border bg-surface px-3.5 py-2 text-xs font-semibold text-text-primary hover:bg-surface-elevated disabled:opacity-50 sm:text-sm"
                >
                  <Flag className="h-4 w-4" aria-hidden="true" />
                  {hasReported ? 'Reported' : 'Report Broken'}
                </button>
              )}
            </div>
          </div>
        )}

        {/* Bottom controls */}
        <div className="absolute inset-x-0 bottom-0 flex items-center gap-2 bg-gradient-to-t from-black/85 via-black/45 to-transparent px-3 py-2.5 sm:px-4">
          <button
            type="button"
            onClick={handlePlayPause}
            aria-label={isPlaying ? 'Pause stream' : 'Play stream'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-white transition-colors hover:bg-white/15"
          >
            {isPlaying ? (
              <Pause className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Play className="h-5 w-5" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={handleToggleMute}
            aria-label={isMuted || volume === 0 ? 'Unmute audio' : 'Mute audio'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-white transition-colors hover:bg-white/15"
          >
            {isMuted || volume === 0 ? (
              <VolumeX className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Volume2 className="h-5 w-5" aria-hidden="true" />
            )}
          </button>

          <div className="flex items-center">
            <label htmlFor={volumeId} className="sr-only">
              Volume
            </label>
            <input
              id={volumeId}
              type="range"
              min={0}
              max={100}
              value={isMuted ? 0 : volume}
              onChange={handleVolumeChange}
              className="h-1.5 w-20 cursor-pointer accent-accent sm:w-28"
            />
          </div>

          <div className="flex-1" />

          <button
            type="button"
            onClick={handleFullscreenToggle}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-white transition-colors hover:bg-white/15"
          >
            {isFullscreen ? (
              <Minimize className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Maximize className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Metadata & quick action footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3 sm:px-5">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <span className="truncate text-sm font-semibold text-text-primary">
            {channel.name}
          </span>
          {eventTitle && (
            <span className="rounded-md bg-accent/15 px-2 py-0.5 text-xs font-semibold text-red-400">
              {eventTitle}
            </span>
          )}
          {channel.category?.name && (
            <span className="rounded-md bg-surface-elevated px-2 py-0.5 text-xs font-medium text-text-secondary">
              {channel.category.name}
            </span>
          )}
          {channel.country && (
            <span className="rounded-md bg-surface-elevated px-2 py-0.5 text-xs font-medium text-text-secondary">
              {channel.country}
            </span>
          )}
          {channel.language && (
            <span className="rounded-md bg-surface-elevated px-2 py-0.5 text-xs font-medium text-text-secondary">
              {channel.language}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {eventChannelsCount > 1 && onSwitchEventChannel && (
            <button
              type="button"
              onClick={onSwitchEventChannel}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-white hover:bg-accent-hover sm:text-sm"
            >
              <Tv className="h-4 w-4" aria-hidden="true" />
              Switch Channel ({eventChannelsCount})
            </button>
          )}
          {channel.can_favorite !== false && (
            <button
              type="button"
              onClick={() => onToggleFavorite(channel)}
              aria-pressed={isFavorite}
              className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors sm:text-sm ${
                isFavorite
                  ? 'border-accent/40 bg-accent/15 text-red-400'
                  : 'border-border bg-surface-elevated text-text-primary hover:border-text-secondary/40'
              }`}
            >
              <Heart
                className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`}
                aria-hidden="true"
              />
              {isFavorite ? 'Favorited' : 'Favorite'}
            </button>
          )}

          <button
            type="button"
            onClick={handleRetry}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border bg-surface-elevated px-3 py-1.5 text-xs font-semibold text-text-primary hover:border-text-secondary/40 sm:text-sm"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Reload
          </button>

          {channel.can_report !== false && (
            <button
              type="button"
              onClick={onOpenReport}
              disabled={hasReported}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border bg-surface-elevated px-3 py-1.5 text-xs font-semibold text-text-primary hover:border-text-secondary/40 disabled:opacity-50 sm:text-sm"
            >
              <Flag className="h-4 w-4" aria-hidden="true" />
              {hasReported ? 'Reported' : 'Report Broken'}
            </button>
          )}
        </div>
      </div>
    </section>
  )
}
