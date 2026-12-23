import { ArrowLeft, Compass, Eye, Sparkles, X } from 'lucide-react'
import { useEffect } from 'react'
import { TABLES, ZONE_DISPLAY_NAMES } from '../data/tables.ts'
import { useBookingStore } from '../store/useBookingStore.ts'

export function TableActionPanel() {
  const {
    selectedTableId,
    isSeatView,
    isBookingDrawerOpen,
    isMyBookingsOpen,
    timeSlot,
    partySize,
    enterSeatView,
    exitSeatView,
    backToFloorPlan,
    openBookingDrawer,
  } = useBookingStore()

  const selectedTable = selectedTableId
    ? TABLES.find((t) => t.id === selectedTableId) ?? null
    : null

  // Allow Escape key to smoothly exit Seat POV or return to Floor Plan when no drawer is open
  useEffect(() => {
    if (!selectedTableId || isBookingDrawerOpen || isMyBookingsOpen) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      if (isSeatView) {
        exitSeatView()
      } else {
        backToFloorPlan()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [
    selectedTableId,
    isSeatView,
    isBookingDrawerOpen,
    isMyBookingsOpen,
    exitSeatView,
    backToFloorPlan,
  ])

  if (!selectedTable || isBookingDrawerOpen || isMyBookingsOpen) return null

  const zoneTitle = ZONE_DISPLAY_NAMES[selectedTable.zone]

  // === SEAT POV FLOATING BAR (Reserve + Exit Seat View) ===
  if (isSeatView) {
    return (
      <aside
        aria-label="Seat perspective view controls"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex flex-col items-center gap-2.5 px-4 pb-6 sm:pb-7"
      >
        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2.5 rounded-full border border-[#C8A26A]/35 bg-[#14110F]/86 px-4 py-2 shadow-[0_16px_48px_rgba(0,0,0,0.72)] backdrop-blur-md">
          <div className="flex items-center gap-2.5 px-1">
            <Compass className="h-3.5 w-3.5 text-[#C8A26A]" aria-hidden="true" />
            <span className="font-mono text-[11px] tracking-[0.14em] text-[#F4EFEA]">
              {selectedTable.id} · {zoneTitle}
            </span>
            <span
              className="hidden h-3.5 w-px bg-[#C8A26A]/25 sm:inline-block"
              aria-hidden="true"
            />
            <span className="hidden font-mono text-[10px] tracking-[0.12em] text-[#C9BEB0]/80 md:inline">
              DRAG TO LOOK AROUND
            </span>
          </div>

          <button
            type="button"
            onClick={openBookingDrawer}
            className="flex min-h-8 cursor-pointer items-center gap-1.5 rounded-full bg-[#C8A26A] px-4 font-mono text-[10px] font-medium tracking-[0.16em] text-[#0E0C0B] transition-colors hover:bg-[#d8b47c]"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>RESERVE THIS TABLE</span>
          </button>

          <button
            type="button"
            onClick={exitSeatView}
            className="flex min-h-8 cursor-pointer items-center gap-1.5 rounded-full border border-[#C8A26A]/40 bg-[#2A2420]/75 px-4 font-mono text-[10px] font-medium tracking-[0.16em] text-[#FFF1D6] transition-colors hover:border-[#C8A26A] hover:bg-[#382e28]"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            <span>EXIT SEAT VIEW</span>
          </button>
        </div>
      </aside>
    )
  }

  // === TABLE FOCUS FLOATING MINI-PANEL ===
  return (
    <aside
      aria-label={`Selected table ${selectedTable.id}`}
      className="pointer-events-auto fixed right-4 bottom-28 z-20 w-[calc(100%-2rem)] max-w-[330px] rounded-2xl border border-[#C8A26A]/30 bg-[#14110F]/88 p-5 shadow-[0_20px_60px_rgba(0,0,0,0.75)] backdrop-blur-md sm:right-7 sm:bottom-24"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] tracking-[0.18em] text-[#C8A26A]">
            {zoneTitle}
          </p>
          <h2 className="mt-0.5 font-serif text-[26px] font-medium leading-tight tracking-[0.04em] text-[#F4EFEA]">
            {selectedTable.id}{' '}
            <span className="font-normal text-[#C9BEB0]">· {selectedTable.label}</span>
          </h2>
        </div>

        <button
          type="button"
          onClick={backToFloorPlan}
          aria-label="Back to floor plan"
          className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#C8A26A]/20 text-[#C9BEB0] transition-colors hover:bg-[#2A2420] hover:text-[#F4EFEA]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Meta pills */}
      <div className="mt-3 flex flex-wrap items-center gap-2 font-mono text-[10px] tracking-[0.12em] text-[#C9BEB0]">
        <span className="rounded-full border border-[#C8A26A]/25 bg-[#2A2420]/70 px-2.5 py-1 text-[#FFF1D6]">
          {partySize} GUESTS · {timeSlot}
        </span>
        <span className="rounded-full border border-[#C8A26A]/18 px-2.5 py-1">
          UP TO {selectedTable.capacity} SEATS
        </span>
      </div>

      <p className="mt-3 font-serif text-[15px] italic leading-relaxed text-[#D8CEC2]">
        “{selectedTable.viewNote}”
      </p>

      <p className="mt-1.5 font-mono text-[10px] tracking-[0.1em] text-[#C8A26A]/85">
        {selectedTable.tastingTier.toUpperCase()}
      </p>

      {/* Actions */}
      <div className="mt-4 flex flex-col gap-2">
        <button
          type="button"
          onClick={enterSeatView}
          className="flex min-h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-[#C8A26A]/55 bg-[#2A2420]/75 px-4 font-mono text-[11px] tracking-[0.15em] text-[#FFF1D6] transition-all hover:border-[#C8A26A] hover:bg-[#382e28]"
        >
          <Eye className="h-3.5 w-3.5 text-[#C8A26A]" aria-hidden="true" />
          <span>PREVIEW SEAT VIEW</span>
        </button>

        <button
          type="button"
          onClick={openBookingDrawer}
          className="flex min-h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#C8A26A] px-4 font-mono text-[11px] font-medium tracking-[0.16em] text-[#0E0C0B] shadow-[0_0_24px_rgba(200,162,106,0.28)] transition-colors hover:bg-[#d8b47c]"
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          <span>RESERVE THIS TABLE</span>
        </button>

        <button
          type="button"
          onClick={backToFloorPlan}
          className="mt-0.5 flex min-h-8 w-full cursor-pointer items-center justify-center gap-1.5 rounded-full px-3 font-mono text-[10px] tracking-[0.15em] text-[#C9BEB0] transition-colors hover:bg-[#2A2420]/60 hover:text-[#F4EFEA]"
        >
          <ArrowLeft className="h-3 w-3" aria-hidden="true" />
          <span>BACK TO FLOOR PLAN</span>
        </button>
      </div>
    </aside>
  )
}
