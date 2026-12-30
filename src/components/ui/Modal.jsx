import { useEffect, useId, useRef } from 'react'
import { X } from 'lucide-react'
import { cn } from '../../utils/cn'

/**
 * Accessible native <dialog> modal following Modern Web Guidance:
 * - Uses showModal() for focus containment, top layer, Escape, and inert backdrop.
 * - Uses closedby="any" with a pointer-outside fallback for browsers lacking closedBy.
 * - Omits manual role="dialog" / aria-modal since native modal provides them.
 */
export function Modal({ open, onClose, title, subtitle, children, size = 'md', footer }) {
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
      onClose?.()
    }

    dialog.addEventListener('close', handleClose)

    // Light-dismiss fallback for browsers without HTMLDialogElement.prototype.closedBy
    let cleanupFallback = null
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      let pressedOutside = false
      const isOutside = (e) => {
        const rect = dialog.getBoundingClientRect()
        return (
          e.clientX < rect.left ||
          e.clientX > rect.right ||
          e.clientY < rect.top ||
          e.clientY > rect.bottom
        )
      }
      const onDown = (e) => {
        pressedOutside = isOutside(e)
      }
      const onUp = (e) => {
        if (pressedOutside && isOutside(e) && dialog.open) dialog.close()
      }
      dialog.addEventListener('pointerdown', onDown)
      dialog.addEventListener('pointerup', onUp)
      cleanupFallback = () => {
        dialog.removeEventListener('pointerdown', onDown)
        dialog.removeEventListener('pointerup', onUp)
      }
    }

    return () => {
      dialog.removeEventListener('close', handleClose)
      cleanupFallback?.()
    }
  }, [onClose])

  const widthClass = {
    sm: 'max-w-md',
    md: 'max-w-xl',
    lg: 'max-w-2xl',
    xl: 'max-w-4xl',
  }[size]

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby={titleId}
      className={cn(
        'm-auto w-[calc(100%-2rem)] rounded-2xl border border-slate-700/70 bg-[#0b152a] p-0 text-slate-100 shadow-2xl shadow-black/70',
        widthClass
      )}
    >
      <div className="flex items-start justify-between gap-4 border-b border-slate-800 px-6 py-4">
        <div>
          <h2 id={titleId} className="font-display text-lg font-semibold text-slate-50">
            {title}
          </h2>
          {subtitle && <p className="mt-0.5 text-xs text-slate-400">{subtitle}</p>}
        </div>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label="Close dialog"
          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-slate-100 focus-visible:outline-2 focus-visible:outline-cyan-400"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="max-h-[70vh] overflow-y-auto px-6 py-5">{children}</div>
      {footer && (
        <div className="flex items-center justify-end gap-2 border-t border-slate-800 bg-slate-900/50 px-6 py-3.5">
          {footer}
        </div>
      )}
    </dialog>
  )
}
