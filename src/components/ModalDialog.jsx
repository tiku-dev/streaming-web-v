import { useEffect, useId, useRef } from 'react'
import { X } from 'lucide-react'

/**
 * Accessible native <dialog> modal using showModal(), closedby="any",
 * and a coordinate-based outside-click fallback for Safari.
 */
export function ModalDialog({ open, onClose, title, children }) {
  const dialogRef = useRef(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (open && !dialog.open) {
      dialog.showModal()
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    const handleClose = () => {
      dialog.returnValue = ''
      onClose()
    }

    dialog.addEventListener('close', handleClose)

    // Fallback light-dismiss when HTMLDialogElement.prototype.closedBy is absent.
    let cleanupFallback = null
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      const isOutside = (event) => {
        const rect = dialog.getBoundingClientRect()
        return (
          event.clientX < rect.left ||
          event.clientX > rect.right ||
          event.clientY < rect.top ||
          event.clientY > rect.bottom
        )
      }

      let pressedOutside = false
      const onPointerDown = (event) => {
        pressedOutside = isOutside(event)
      }
      const onPointerUp = (event) => {
        if (pressedOutside && isOutside(event) && dialog.open) {
          dialog.close()
        }
        pressedOutside = false
      }

      dialog.addEventListener('pointerdown', onPointerDown)
      dialog.addEventListener('pointerup', onPointerUp)
      cleanupFallback = () => {
        dialog.removeEventListener('pointerdown', onPointerDown)
        dialog.removeEventListener('pointerup', onPointerUp)
      }
    }

    return () => {
      dialog.removeEventListener('close', handleClose)
      if (cleanupFallback) cleanupFallback()
    }
  }, [onClose])

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby={titleId}
      className="m-auto w-[min(92dvw,30rem)] max-h-[90dvh] rounded-2xl border border-border bg-surface p-0 text-text-primary shadow-2xl"
    >
      <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
        <h1 id={titleId} className="text-lg font-bold text-text-primary">
          {title}
        </h1>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label={`Close ${title}`}
          className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg text-text-secondary transition-colors hover:bg-surface-elevated hover:text-text-primary"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
      <div className="overflow-y-auto px-5 py-4">{children}</div>
    </dialog>
  )
}
