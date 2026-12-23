import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Compass,
  Eye,
  Sparkles,
  X,
} from 'lucide-react'
import { TABLES, ZONE_DISPLAY_NAMES } from '../data/tables.ts'
import { useBookingStore } from '../store/useBookingStore.ts'
import { getNavigableAvailableTables } from '../utils/availability.ts'
import { SmoothHeight } from './SmoothHeight.tsx'

function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

export function TableActionPanel() {
  const {
    date,
    timeSlot,
    partySize,
    activeZone,
    userReservations,
    selectedTableId,
    isSeatView,
    isBookingDrawerOpen,
    isMyBookingsOpen,
    enterSeatView,
    exitSeatView,
    backToFloorPlan,
    openBookingDrawer,
    stepSelectedTable,
  } = useBookingStore()

  const selectedTable = selectedTableId
    ? TABLES.find((t) => t.id === selectedTableId) ?? null
    : null

  if (!selectedTable || isBookingDrawerOpen || isMyBookingsOpen) return null

  const zoneTitle = ZONE_DISPLAY_NAMES[selectedTable.zone]
  const navigableTables = getNavigableAvailableTables(
    date,
    timeSlot,
    partySize,
    activeZone,
    userReservations,
  )
  const canStep = navigableTables.length > 1
  const currentIdx = navigableTables.findIndex((t) => t.id === selectedTable.id)
  const positionLabel =
    currentIdx >= 0
      ? `${pad2(currentIdx + 1)} / ${pad2(navigableTables.length)}`
      : null

  // === SEAT POV FLOATING CONTROLS (Side Edge Arrows + Bottom Reserve / Step / Exit Bar) ===
  if (isSeatView) {
    return (
      <>
        {canStep && (
          <>
            <button
              type="button"
              onClick={() => stepSelectedTable(-1)}
              aria-label="Previous available table"
              className="pointer-events-auto absolute top-1/2 left-5 z-30 hidden h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-[#C8A26A]/35 bg-[#14110F]/78 text-[#F4EFEA] shadow-[0_12px_36px_rgba(0,0,0,0.65)] backdrop-blur-md transition-all hover:border-[#C8A26A] hover:bg-[#2A2420] sm:flex"
            >
              <ChevronLeft className="h-5 w-5 text-[#C8A26A]" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => stepSelectedTable(1)}
              aria-label="Next available table"
              className="pointer-events-auto absolute top-1/2 right-5 z-30 hidden h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-[#C8A26A]/35 bg-[#14110F]/78 text-[#F4EFEA] shadow-[0_12px_36px_rgba(0,0,0,0.65)] backdrop-blur-md transition-all hover:border-[#C8A26A] hover:bg-[#2A2420] sm:flex"
            >
              <ChevronRight className="h-5 w-5 text-[#C8A26A]" aria-hidden="true" />
            </button>
          </>
        )}

        <aside
          aria-label="Seat perspective view controls"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-30 flex flex-col items-center gap-2.5 px-3 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:px-4 sm:pb-7"
        >
          <div className="animate-panel-enter-up pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-2 rounded-2xl border border-[#C8A26A]/35 bg-[#14110F]/88 px-3.5 py-2 shadow-[0_16px_48px_rgba(0,0,0,0.72)] backdrop-blur-md sm:gap-2.5 sm:rounded-full sm:px-4">
            {canStep && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => stepSelectedTable(-1)}
                  aria-label="Previous available table"
                  className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-[#C8A26A]/25 text-[#C9BEB0] transition-colors hover:border-[#C8A26A] hover:bg-[#2A2420] hover:text-[#FFF1D6]"
                >
                  <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                {positionLabel && (
                  <span className="inline-flex min-w-[46px] items-center justify-center font-mono text-[10px] leading-none tracking-[0.12em] text-[#C8A26A]">
                    <span className="mr-[-0.12em]">{positionLabel}</span>
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => stepSelectedTable(1)}
                  aria-label="Next available table"
                  className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-[#C8A26A]/25 text-[#C9BEB0] transition-colors hover:border-[#C8A26A] hover:bg-[#2A2420] hover:text-[#FFF1D6]"
                >
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <span
                  className="ml-1 hidden h-3.5 w-px bg-[#C8A26A]/25 sm:inline-block"
                  aria-hidden="true"
                />
              </div>
            )}

            <div className="flex items-center gap-2.5 px-1">
              <Compass className="h-3.5 w-3.5 text-[#C8A26A]" aria-hidden="true" />
              <span
                key={`pov-id-${selectedTable.id}`}
                className="animate-content-fade-slide font-mono text-[11px] tracking-[0.14em] text-[#F4EFEA]"
              >
                {selectedTable.id} · {zoneTitle}
              </span>
              <span
                className="hidden h-3.5 w-px bg-[#C8A26A]/25 md:inline-block"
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
      </>
    )
  }

  // === TABLE FOCUS: Mobile Bottom Sheet (< 768px) & Desktop Floating Mini-Panel (>= 768px) ===
  return (
    <aside
      aria-label={`Selected table ${selectedTable.id}`}
      className="animate-panel-enter-right pointer-events-auto absolute z-30 border border-[#C8A26A]/30 bg-[#14110F]/92 shadow-[0_20px_60px_rgba(0,0,0,0.78)] backdrop-blur-xl max-md:inset-x-0 max-md:bottom-0 max-md:w-full max-md:rounded-t-2xl max-md:border-x-0 max-md:border-b-0 max-md:px-4 max-md:pt-3 max-md:pb-[calc(1rem+env(safe-area-inset-bottom))] md:right-7 md:bottom-24 md:w-[330px] md:rounded-2xl md:p-5"
    >
      {/* Subtle mobile bottom-sheet grabber pill */}
      <div
        aria-hidden="true"
        className="mx-auto mb-2.5 h-1 w-9 rounded-full bg-[#C8A26A]/30 md:hidden"
      />

      {/* Clean Left / Right Table Stepper Bar */}
      {canStep && (
        <div className="mb-3 flex items-center justify-between border-b border-[#C8A26A]/15 pb-2.5 md:mb-3.5 md:pb-3">
          <button
            type="button"
            onClick={() => stepSelectedTable(-1)}
            aria-label="Previous available table"
            className="flex min-h-7 cursor-pointer items-center gap-1 rounded-full border border-[#C8A26A]/25 bg-[#1d1714] px-2.5 font-mono text-[10px] tracking-[0.12em] text-[#C9BEB0] transition-all duration-250 ease-out hover:border-[#C8A26A] hover:bg-[#2A2420] hover:text-[#FFF1D6]"
          >
            <ChevronLeft className="h-3.5 w-3.5 text-[#C8A26A]" aria-hidden="true" />
            <span>PREV</span>
          </button>

          {positionLabel && (
            <span className="inline-flex items-center justify-center font-mono text-[10px] leading-none tracking-[0.16em] text-[#C8A26A]">
              <span className="mr-[-0.16em]">{positionLabel}</span>
            </span>
          )}

          <button
            type="button"
            onClick={() => stepSelectedTable(1)}
            aria-label="Next available table"
            className="flex min-h-7 cursor-pointer items-center gap-1 rounded-full border border-[#C8A26A]/25 bg-[#1d1714] px-2.5 font-mono text-[10px] tracking-[0.12em] text-[#C9BEB0] transition-all duration-250 ease-out hover:border-[#C8A26A] hover:bg-[#2A2420] hover:text-[#FFF1D6]"
          >
            <span>NEXT</span>
            <ChevronRight className="h-3.5 w-3.5 text-[#C8A26A]" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* SmoothHeight + Crossfading Table Details Block when stepping Left / Right */}
      <SmoothHeight durationMs={280} className="-mx-1" innerClassName="px-1">
        <div key={selectedTable.id} className="animate-content-fade-slide">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-mono text-[10px] tracking-[0.18em] text-[#C8A26A]">
                {zoneTitle}
              </p>
              <h2 className="mt-0.5 font-serif text-[26px] font-medium leading-tight tracking-[0.04em] text-[#F4EFEA]">
                {selectedTable.id}{' '}
                <span className="font-normal text-[#C9BEB0]">
                  · {selectedTable.label}
                </span>
              </h2>
            </div>

            <button
              type="button"
              onClick={backToFloorPlan}
              aria-label="Back to floor plan"
              className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#C8A26A]/20 text-[#C9BEB0] transition-all duration-250 ease-out hover:bg-[#2A2420] hover:text-[#F4EFEA]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Meta pills (optically centered, gracefully handles ALL guest filter) */}
          <div className="mt-3 flex flex-wrap items-center gap-2 font-mono text-[10px] text-[#C9BEB0]">
            {partySize === 'all' ? (
              <span className="badge-pill border border-[#C8A26A]/25 bg-[#2A2420]/70 text-[#FFF1D6]">
                <span className="badge-pill-text">
                  UP TO {selectedTable.capacity} GUESTS · {timeSlot}
                </span>
              </span>
            ) : (
              <>
                <span className="badge-pill border border-[#C8A26A]/25 bg-[#2A2420]/70 text-[#FFF1D6]">
                  <span className="badge-pill-text">
                    {partySize} GUESTS · {timeSlot}
                  </span>
                </span>
                <span className="badge-pill border border-[#C8A26A]/18">
                  <span className="badge-pill-text">
                    UP TO {selectedTable.capacity} SEATS
                  </span>
                </span>
              </>
            )}
          </div>

          <p className="mt-2.5 font-serif text-[14.5px] italic leading-relaxed text-[#D8CEC2] md:mt-3 md:text-[15px]">
            “{selectedTable.viewNote}”
          </p>

          <p className="mt-1 font-mono text-[9.5px] tracking-[0.1em] text-[#C8A26A]/85 md:mt-1.5 md:text-[10px]">
            {selectedTable.tastingTier.toUpperCase()}
          </p>
        </div>
      </SmoothHeight>

      {/* Actions: side-by-side compact row on mobile bottom sheet, stacked on desktop */}
      <div className="mt-3.5 grid grid-cols-2 gap-2 md:mt-4 md:flex md:flex-col">
        <button
          type="button"
          onClick={enterSeatView}
          className="flex min-h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[#C8A26A]/55 bg-[#2A2420]/75 px-3 font-mono text-[10px] tracking-[0.12em] text-[#FFF1D6] transition-all hover:border-[#C8A26A] hover:bg-[#382e28] md:gap-2 md:px-4 md:text-[11px] md:tracking-[0.15em]"
        >
          <Eye className="h-3.5 w-3.5 shrink-0 text-[#C8A26A]" aria-hidden="true" />
          <span className="md:hidden">SEAT VIEW</span>
          <span className="hidden md:inline">PREVIEW SEAT VIEW</span>
        </button>

        <button
          type="button"
          onClick={openBookingDrawer}
          className="flex min-h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#C8A26A] px-3 font-mono text-[10px] font-medium tracking-[0.13em] text-[#0E0C0B] shadow-[0_0_24px_rgba(200,162,106,0.28)] transition-colors hover:bg-[#d8b47c] md:gap-2 md:px-4 md:text-[11px] md:tracking-[0.16em]"
        >
          <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="md:hidden">RESERVE</span>
          <span className="hidden md:inline">RESERVE THIS TABLE</span>
        </button>

        <button
          type="button"
          onClick={backToFloorPlan}
          className="col-span-2 mt-0.5 hidden min-h-8 w-full cursor-pointer items-center justify-center gap-1.5 rounded-full px-3 font-mono text-[10px] tracking-[0.15em] text-[#C9BEB0] transition-colors hover:bg-[#2A2420]/60 hover:text-[#F4EFEA] md:flex"
        >
          <ArrowLeft className="h-3 w-3" aria-hidden="true" />
          <span>BACK TO FLOOR PLAN</span>
        </button>
      </div>
    </aside>
  )
}
