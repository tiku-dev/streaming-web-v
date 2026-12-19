import { useId, useState } from 'react'

import { ModalDialog } from './ModalDialog'

export function ReportStreamDialog({ open, channel, onClose, onSubmit }) {
  const reasonId = useId()
  const detailsId = useId()

  const [reason, setReason] = useState('offline')
  const [details, setDetails] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState(null)

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!channel) return
    setIsSubmitting(true)
    setError(null)
    try {
      await onSubmit(channel.id, { reason, details: details.trim() })
      setReason('offline')
      setDetails('')
      onClose()
    } catch (err) {
      setError(err?.message || 'Could not submit report.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <ModalDialog open={open} onClose={onClose} title="Report Broken Stream">
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-sm text-text-secondary">
          Flag <strong className="text-text-primary">{channel?.name}</strong> if
          the broadcast is offline, geo-blocked, or failing to load.
        </p>

        <div>
          <label
            htmlFor={reasonId}
            className="mb-1.5 block text-sm font-medium text-text-primary"
          >
            Issue
          </label>
          <select
            id={reasonId}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            autoFocus
            className="min-h-10 w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-text-primary"
          >
            <option value="offline">Stream Offline</option>
            <option value="buffering">Infinite Buffering</option>
            <option value="wrong_channel">Wrong Channel</option>
            <option value="other">Other</option>
          </select>
        </div>

        <div>
          <label
            htmlFor={detailsId}
            className="mb-1.5 block text-sm font-medium text-text-primary"
          >
            Optional details
          </label>
          <textarea
            id={detailsId}
            rows={3}
            maxLength={255}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder="e.g., CORS error or stream freezes after loading"
            className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-text-primary placeholder:text-text-secondary"
          />
        </div>

        {error && (
          <p role="alert" className="text-sm text-red-400">
            {error}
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
            disabled={isSubmitting}
            className="min-h-9 rounded-lg bg-accent px-4 py-1.5 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-60"
          >
            {isSubmitting ? 'Submitting...' : 'Submit Report'}
          </button>
        </div>
      </form>
    </ModalDialog>
  )
}
