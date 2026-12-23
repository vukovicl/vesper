import { Info, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useBookingStore } from '../store/useBookingStore.ts'

export function ToastBanner() {
  const { toast, dismissToast } = useBookingStore()
  const [renderedMessage, setRenderedMessage] = useState<string | null>(
    toast?.message ?? null,
  )
  const [isVisible, setIsVisible] = useState(Boolean(toast))

  useEffect(() => {
    let raf1 = 0
    let raf2 = 0
    let clearTimer: number | null = null

    if (toast) {
      raf1 = window.requestAnimationFrame(() => {
        setRenderedMessage(toast.message)
        raf2 = window.requestAnimationFrame(() => {
          setIsVisible(true)
        })
      })
    } else {
      raf1 = window.requestAnimationFrame(() => {
        setIsVisible(false)
      })
      clearTimer = window.setTimeout(() => {
        setRenderedMessage(null)
      }, 310)
    }

    return () => {
      window.cancelAnimationFrame(raf1)
      window.cancelAnimationFrame(raf2)
      if (clearTimer !== null) {
        window.clearTimeout(clearTimer)
      }
    }
  }, [toast])

  if (!renderedMessage) return null

  return (
    <div
      role="status"
      aria-live="polite"
      aria-hidden={!isVisible}
      className={`pointer-events-none absolute inset-x-0 top-20 z-40 flex justify-center px-4 transition-all duration-300 ease-out xl:top-20 ${
        isVisible ? 'translate-y-0 opacity-100' : '-translate-y-2 opacity-0'
      }`}
    >
      <div
        className={`flex max-w-lg items-center gap-3 rounded-full border border-[#C8A26A]/35 bg-[#161210]/92 px-4 py-2 text-left shadow-[0_14px_40px_rgba(0,0,0,0.72)] backdrop-blur-md ${
          isVisible ? 'pointer-events-auto' : 'pointer-events-none'
        }`}
      >
        <Info className="h-3.5 w-3.5 shrink-0 text-[#C8A26A]" aria-hidden="true" />
        <span className="font-sans text-xs tracking-[0.02em] text-[#F4EFEA]">
          {renderedMessage}
        </span>
        <button
          type="button"
          onClick={dismissToast}
          aria-label="Dismiss notification"
          className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#C9BEB0] transition-all duration-250 ease-out hover:bg-[#2A2420] hover:text-[#F4EFEA]"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}
