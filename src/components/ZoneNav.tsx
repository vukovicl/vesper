import { isTableBookable, TABLES, ZONES } from '../data/tables.ts'
import { useBookingStore } from '../store/useBookingStore.ts'

export function ZoneNav() {
  const { activeZone, timeSlot, partySize, isSeatView, setActiveZone } =
    useBookingStore()

  // Keep bottom viewport completely unobstructed during Seat POV mode
  if (isSeatView) return null

  const matchingTables = TABLES.filter(
    (table) => activeZone === 'all' || table.zone === activeZone,
  )
  const availableCount = matchingTables.filter((table) =>
    isTableBookable(table, timeSlot, partySize),
  ).length

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex flex-col items-center gap-2.5 px-4 pb-5 sm:px-7 sm:pb-6">
      <div className="pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-2 rounded-full border border-[#C8A26A]/20 bg-[#14110F]/82 px-2.5 py-2 shadow-[0_14px_44px_rgba(0,0,0,0.65)] backdrop-blur-md sm:gap-3 sm:px-3.5">
        {/* Zone Pills */}
        <nav aria-label="Dining zones" className="flex flex-wrap items-center justify-center gap-1">
          {ZONES.map((zone) => {
            const isActive = activeZone === zone.id
            return (
              <button
                key={zone.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => setActiveZone(zone.id)}
                className={`min-h-8 cursor-pointer rounded-full px-3.5 font-sans text-[11px] font-medium tracking-[0.15em] transition-all ${
                  isActive
                    ? 'bg-[#C8A26A] text-[#0E0C0B] shadow-[0_0_20px_rgba(200,162,106,0.35)]'
                    : 'text-[#C9BEB0] hover:bg-[#2A2420] hover:text-[#F4EFEA]'
                }`}
              >
                {zone.label}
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
