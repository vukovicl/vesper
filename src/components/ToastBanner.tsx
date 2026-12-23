import { Info, X } from 'lucide-react'
import { useBookingStore } from '../store/useBookingStore.ts'

export function ToastBanner() {
  const { toast, dismissToast } = useBookingStore()

  if (!toast) return null

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-20 z-30 flex justify-center px-4 xl:top-20"
    >
      <div className="pointer-events-auto flex max-w-lg items-center gap-3 rounded-full border border-[#C8A26A]/35 bg-[#161210]/92 px-4 py-2 text-left shadow-[0_14px_40px_rgba(0,0,0,0.72)] backdrop-blur-md">
        <Info className="h-3.5 w-3.5 shrink-0 text-[#C8A26A]" aria-hidden="true" />
        <span className="font-sans text-xs tracking-[0.02em] text-[#F4EFEA]">
          {toast.message}
        </span>
        <button
          type="button"
          onClick={dismissToast}
          aria-label="Dismiss notification"
          className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#C9BEB0] transition-colors hover:bg-[#2A2420] hover:text-[#F4EFEA]"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}
