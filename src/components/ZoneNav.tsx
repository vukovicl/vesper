import { ArrowRight } from 'lucide-react'
import { ZONES } from '../data/tables.ts'
import { useBookingStore } from '../store/useBookingStore.ts'
import {
  getSmartSuggestion,
  getZoneAvailableCounts,
} from '../utils/availability.ts'

export function ZoneNav() {
  const {
    date,
    activeZone,
    timeSlot,
    partySize,
    heroTransition,
    is3DActive,
    userReservations,
    isSeatView,
    setActiveZone,
    setTimeSlot,
  } = useBookingStore()

  // Keep bottom viewport completely unobstructed during Seat POV mode
  if (isSeatView) return null

  const hudReveal = is3DActive
    ? 1
    : Math.max(0, Math.min(1, (heroTransition - 0.76) / 0.2))
  const hudInteractive = hudReveal > 0.35

  const zoneCounts = getZoneAvailableCounts(
    date,
    timeSlot,
    partySize,
    userReservations,
  )
  const availableCount = zoneCounts[activeZone]
  const suggestion =
    availableCount === 0
      ? getSmartSuggestion(
          activeZone,
          date,
          timeSlot,
          partySize,
          userReservations,
        )
      : null

  return (
    <div
      aria-hidden={!hudInteractive}
      style={{
        opacity: hudReveal,
        transform: `translateY(${(1 - hudReveal) * 18}px)`,
      }}
      className="pointer-events-none absolute inset-x-0 bottom-0 z-30 flex flex-col items-center gap-2.5 px-4 pb-5 transition-opacity duration-200 sm:px-7 sm:pb-6"
    >
      {/* Smart 1-click empty-state suggestion pill */}
      {suggestion && (
        <div
          role="status"
          aria-live="polite"
          className={`animate-content-fade-slide flex flex-wrap items-center justify-center gap-2.5 rounded-full border border-[#C8A26A]/40 bg-[#181310]/90 px-4 py-1.5 shadow-[0_12px_36px_rgba(0,0,0,0.68)] backdrop-blur-md ${
            hudInteractive ? 'pointer-events-auto' : 'pointer-events-none'
          }`}
        >
          <span className="font-mono text-[10px] tracking-[0.14em] text-[#D8CEC2]">
            {suggestion.message}
          </span>
          <span className="h-3 w-px bg-[#C8A26A]/30" aria-hidden="true" />
          <button
            type="button"
            onClick={() => {
              if (suggestion.kind === 'zone') {
                setActiveZone(suggestion.targetZone)
              } else {
                setTimeSlot(suggestion.targetSlot)
              }
            }}
            className="flex min-h-7 cursor-pointer items-center gap-1.5 rounded-full bg-[#C8A26A]/20 px-3 font-mono text-[10px] font-medium tracking-[0.14em] text-[#FFF1D6] ring-1 ring-[#C8A26A]/55 transition-colors hover:bg-[#C8A26A] hover:text-[#0E0C0B]"
          >
            <span>{suggestion.cta}</span>
            <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </button>
        </div>
      )}

      <div
        className={`flex max-w-full flex-wrap items-center justify-center gap-2 rounded-full border border-[#C8A26A]/20 bg-[#14110F]/84 px-2.5 py-2 shadow-[0_14px_44px_rgba(0,0,0,0.65)] backdrop-blur-md sm:gap-3 sm:px-3.5 ${
          hudInteractive ? 'pointer-events-auto' : 'pointer-events-none'
        }`}
      >
        {/* Zone Pills with Live Per-Zone Available Count */}
        <nav
          aria-label="Dining zones"
          className="flex flex-wrap items-center justify-center gap-1"
        >
          {ZONES.map((zone) => {
            const isActive = activeZone === zone.id
            const count = zoneCounts[zone.id]
            const isEmpty = count === 0

            return (
              <button
                key={zone.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => setActiveZone(zone.id)}
                className={`flex min-h-8 cursor-pointer items-center gap-1.5 rounded-full px-3.5 font-sans text-[11px] font-medium tracking-[0.15em] transition-all duration-250 ease-out ${
                  isActive
                    ? 'bg-[#C8A26A] text-[#0E0C0B] shadow-[0_0_20px_rgba(200,162,106,0.35)]'
                    : isEmpty
                      ? 'text-[#C9BEB0]/45 hover:bg-[#2A2420]/60 hover:text-[#C9BEB0]/75'
                      : 'text-[#C9BEB0] hover:bg-[#2A2420] hover:text-[#F4EFEA]'
                }`}
              >
                <span>{zone.label}</span>
                <span
                  className={`font-mono text-[10px] tracking-normal ${
                    isActive
                      ? 'text-[#0E0C0B]/75'
                      : isEmpty
                        ? 'text-[#C9BEB0]/35'
                        : 'text-[#C8A26A]/85'
                  }`}
                >
                  {count}
                </span>
              </button>
            )
          })}
        </nav>

        <span
          className="hidden h-4 w-px bg-[#C8A26A]/25 md:inline-block"
          aria-hidden="true"
        />

        {/* Live Availability Counter */}
        <div
          aria-live="polite"
          className="flex items-center gap-2 px-2 font-mono text-[11px] tracking-[0.12em] text-[#F4EFEA]"
        >
          <span
            className={`h-2 w-2 rounded-full ${
              availableCount > 0
                ? 'bg-[#C8A26A] shadow-[0_0_8px_#FFAE52]'
                : 'bg-[#3B322E]'
            }`}
            aria-hidden="true"
          />
          <span>
            {availableCount}{' '}
            {availableCount === 1 ? 'TABLE AVAILABLE' : 'TABLES AVAILABLE'}
          </span>
        </div>
      </div>

      {/* Subtle Spatial Status Legend */}
      <div className="pointer-events-auto flex items-center gap-5 font-mono text-[10px] tracking-[0.14em] text-[#C9BEB0]/80">
        <span className="flex items-center gap-1.5">
          <span
            className="h-2 w-2 rounded-full bg-[#C8A26A]"
            aria-hidden="true"
          />
          AVAILABLE
        </span>
        <span className="flex items-center gap-1.5">
          <span
            className="h-2 w-2 rounded-full bg-[#FFF1D6]"
            aria-hidden="true"
          />
          SELECTED
        </span>
        <span className="flex items-center gap-1.5">
          <span
            className="h-2 w-2 rounded-full bg-[#3B322E]"
            aria-hidden="true"
          />
          OCCUPIED
        </span>
      </div>
    </div>
  )
}
