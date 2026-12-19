import { useId, useState } from 'react'
import { Network } from 'lucide-react'

import {
  checkHealth,
  DEFAULT_API_BASE_URL,
  normalizeBaseUrl,
} from '../api/channelsApi'
import { ModalDialog } from './ModalDialog'

export function ServerSettingsDialog({
  open,
  currentBaseUrl,
  onClose,
  onSaveBaseUrl,
}) {
  const inputId = useId()
  const hintId = useId()

  const [urlInput, setUrlInput] = useState(currentBaseUrl)
  const [isTesting, setIsTesting] = useState(false)
  const [testResult, setTestResult] = useState(null)

  const handleTest = async () => {
    setIsTesting(true)
    setTestResult(null)
    const normalized = normalizeBaseUrl(urlInput)
    try {
      const data = await checkHealth(normalized)
      setTestResult({
        ok: true,
        text: `Connected! ${data?.online_channels ?? 0} online channels available.`,
      })
    } catch (err) {
      setTestResult({
        ok: false,
        text: err?.message || 'Connection test failed.',
      })
    } finally {
      setIsTesting(false)
    }
  }

  const handleReset = () => {
    setUrlInput(DEFAULT_API_BASE_URL)
    onSaveBaseUrl(DEFAULT_API_BASE_URL)
    setTestResult({
      ok: true,
      text: `Reset to default (${DEFAULT_API_BASE_URL}).`,
    })
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    onSaveBaseUrl(normalizeBaseUrl(urlInput))
    onClose()
  }

  return (
    <ModalDialog open={open} onClose={onClose} title="Backend Server Settings">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor={inputId}
            className="mb-1.5 block text-sm font-medium text-text-primary"
          >
            API Base URL
          </label>
          <p id={hintId} className="mb-2 text-xs text-text-secondary">
            Default is <code>/api</code> (proxied to{' '}
            <code>http://127.0.0.1:8000</code> in Vite dev), or enter an
            external Django URL like <code>https://api.example.com/api</code>.
          </p>
          <input
            id={inputId}
            type="text"
            aria-describedby={hintId}
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="/api"
            autoFocus
            className="min-h-10 w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-text-primary"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleTest}
            disabled={isTesting}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border bg-surface-elevated px-3 py-1.5 text-xs font-semibold text-text-primary hover:border-text-secondary/40 disabled:opacity-60"
          >
            <Network className="h-4 w-4" aria-hidden="true" />
            {isTesting ? 'Testing...' : 'Test Connection'}
          </button>
          <button
            type="button"
            onClick={handleReset}
            disabled={isTesting}
            className="min-h-9 rounded-lg px-3 py-1.5 text-xs font-semibold text-text-secondary hover:bg-surface-elevated hover:text-text-primary"
          >
            Reset Default
          </button>
        </div>

        {testResult && (
          <p
            role="status"
            className={`text-xs font-medium ${
              testResult.ok ? 'text-green-400' : 'text-red-400'
            }`}
          >
            {testResult.text}
          </p>
        )}

        <div className="flex justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-9 rounded-lg border border-border px-4 py-1.5 text-sm font-semibold text-text-secondary hover:bg-surface-elevated hover:text-text-primary"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isTesting}
            className="min-h-9 rounded-lg bg-accent px-4 py-1.5 text-sm font-semibold text-white hover:bg-accent-hover"
          >
            Save
          </button>
        </div>
      </form>
    </ModalDialog>
  )
}
